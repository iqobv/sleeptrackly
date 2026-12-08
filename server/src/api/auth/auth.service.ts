import { StatisticsPublisherService } from '@api/statistics/services/statistics-publisher.service';
import { StatisticsType } from '@api/statistics/types/statistics-type.types';
import { UserAvatarService } from '@api/user-avatar/user-avatar.service';
import { UserProviderService } from '@api/user-provider/user-provider.service';
import { CreateUserDto } from '@api/user/dto/create-user.dto';
import {
	BaseUserDto,
	UserDto,
	UserWithPasswordDto,
} from '@api/user/dto/user-response.dto';
import { UserService } from '@api/user/services/user.service';
import { Platform, Prisma } from '@generated/prisma/client';
import { EnvService } from '@infra/env/env.service';
import { MailService } from '@infra/mail/mail.service';
import { PrismaService } from '@infra/prisma/prisma.service';
import { RedisService } from '@infra/redis/redis.service';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { REDIS_KEYS } from '@libs/constants/redis-keys.constants';
import { SUCCESS_MESSAGES } from '@libs/constants/success-messages.constants';
import { ClientInfoDto } from '@libs/dto/client-info.dto';
import { MessageResponseDto } from '@libs/dto/message-response.dto';
import { JwtPayload, JwtSignPayload } from '@libs/types/jwt-payload.types';
import { comparePassword } from '@libs/utils/password.util';
import { createRefreshToken, splitToken } from '@libs/utils/refresh-token.util';
import {
	generateJti,
	generateRawToken,
	hashToken,
} from '@libs/utils/token.util';
import {
	ForbiddenException,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { plainToInstance } from 'class-transformer';
import { LoginDto } from './dto/requests/login.dto';
import { OAuthDto } from './dto/requests/o-auth.dto';
import { LoginServiceResponseDto } from './dto/responses/login-response.dto';
import { TokensDto } from './dto/responses/tokens.dto';
import { EmailConfirmationService } from './email-confirmation/email-confirmation.service';
import { SessionService } from './session/session.service';
import { TwoFactorService } from './two-factor/services/two-factor.service';
import { LoginResult } from './types/login-result.types';

@Injectable()
export class AuthService {
	private readonly JWT_ACCESS_SECRET: string;

	constructor(
		private readonly userService: UserService,
		private readonly userProviderService: UserProviderService,
		private readonly userAvatarService: UserAvatarService,
		private readonly emailConfirmationService: EmailConfirmationService,
		private readonly sessionService: SessionService,
		private readonly jwtService: JwtService,
		private readonly prismaService: PrismaService,
		private readonly mailService: MailService,
		private readonly envService: EnvService,
		private readonly statisticsPublisherService: StatisticsPublisherService,
		private readonly twoFactorService: TwoFactorService,
		private readonly redisService: RedisService,
	) {
		this.JWT_ACCESS_SECRET = envService.get('JWT_ACCESS_SECRET');
	}

	public async validateUser(
		email: string,
		password: string,
	): Promise<UserWithPasswordDto | null> {
		const user = await this.userService.findByEmail(email, true);
		if (!user) return null;

		const isMatch =
			!!password &&
			!!user.password &&
			(await comparePassword(password, user?.password));

		if (!isMatch) return null;

		return user;
	}

	public async login(
		dto: LoginDto,
		clientInfo: ClientInfoDto,
	): Promise<LoginResult> {
		const { email, password } = dto;

		const user = await this.userService.findByEmail(email, true);

		if (!user || !user.password)
			throw new UnauthorizedException(ERROR_MESSAGES.AUTH.INVALID_CREDENTIALS);

		const isMatch = await comparePassword(password, user.password);

		if (!isMatch)
			throw new UnauthorizedException(ERROR_MESSAGES.AUTH.INVALID_CREDENTIALS);

		if (!user.emailVerified)
			throw new UnauthorizedException(ERROR_MESSAGES.AUTH.EMAIL_NOT_VERIFIED);

		this.validateAccountStatus(user);

		if (user.isTwoFactorEnabled) {
			const { token, ttlSeconds } =
				await this.twoFactorService.createMfaSession(user.id);

			return {
				requires2fa: true,
				mfaToken: token,
				mfaTtlSeconds: ttlSeconds,
			};
		}

		const finalUser = plainToInstance(UserDto, user);
		const tokens = await this.generateAndSaveTokens(user, clientInfo);

		return { requires2fa: false, user: finalUser, ...tokens };
	}

	public async loginWithTwoFactor(
		rawMfaToken: string,
		code: string,
		clientInfo: ClientInfoDto,
		isRecovery: boolean = false,
	): Promise<LoginServiceResponseDto> {
		const userId = await this.twoFactorService.verifyMfaSession(
			rawMfaToken,
			code,
			isRecovery,
		);

		const user = await this.userService.findById(userId);
		this.validateAccountStatus(user);

		const finalUser = plainToInstance(UserDto, user);
		const tokens = await this.generateAndSaveTokens(user, clientInfo);

		return { user: finalUser, ...tokens };
	}

	public async register(dto: CreateUserDto): Promise<MessageResponseDto> {
		const { user, token } = await this.prismaService.$transaction(
			async (tx) => {
				const user = await this.userService.create(dto, tx);

				const tokenData =
					await this.emailConfirmationService.generateVerificationToken(
						user.id,
						tx,
					);

				return { user, token: tokenData };
			},
		);

		await this.mailService.sendVerificationEmail(user.email, token);

		return plainToInstance(MessageResponseDto, {
			...SUCCESS_MESSAGES.AUTH.REGISTRATION_SUCCESS,
			meta: { email: user.email },
		});
	}

	public async logout(
		rawRefreshToken: string,
		userId?: string,
		rawSudoToken?: string,
		rawAccessToken?: string,
	): Promise<void> {
		const { rawToken, sessionId } = splitToken(rawRefreshToken);
		const hashedToken = hashToken(rawToken);

		const session = await this.sessionService.findSessionByIdAndToken(
			sessionId,
			hashedToken,
		);

		if (userId && session.userId !== userId)
			throw new ForbiddenException(ERROR_MESSAGES.TOKEN.MISMATCH);

		await this.sessionService.deleteSession(session.userId, session.id);
		await this.twoFactorService.revokeSudoSession(rawSudoToken);
		await this.addAccessTokenToBlacklist(rawAccessToken);
		await this.addSessionToBlacklist(session.id);
	}

	public async deleteAccount(
		id: string,
		rawRefreshToken: string,
		rawAccessToken?: string,
	): Promise<void> {
		const { rawToken, sessionId } = splitToken(rawRefreshToken);

		const hashedToken = hashToken(rawToken);

		const session = await this.sessionService.findSessionByIdAndToken(
			sessionId,
			hashedToken,
		);

		if (!session || session.expiresAt < new Date()) {
			if (session)
				await this.sessionService.deleteSession(session.userId, session.id);

			throw new UnauthorizedException(
				ERROR_MESSAGES.AUTH.INVALID_REFRESH_TOKEN,
			);
		}

		const user = await this.userService.findById(session.userId);

		if (!user || !user.emailVerified)
			throw new UnauthorizedException(ERROR_MESSAGES.AUTH.UNAUTHORIZED);

		await this.addSessionToBlacklist(rawRefreshToken);
		await this.addAccessTokenToBlacklist(rawAccessToken);

		await this.userService.remove(id);
	}

	public async validateOAuthLogin(
		dto: OAuthDto,
		clientInfo: ClientInfoDto,
		platform?: Platform,
	): Promise<TokensDto> {
		const {
			provider,
			providerId,
			avatarUrl,
			email,
			username: oAuthUsername,
			timezone,
		} = dto;

		return await this.prismaService.$transaction(async (tx) => {
			const providerUser = await this.userProviderService.findProvider(
				provider,
				providerId,
				tx,
			);

			if (providerUser) {
				this.validateAccountStatus(providerUser.user);
				return await this.generateAndSaveTokens(
					providerUser.user,
					clientInfo,
					tx,
				);
			}

			const username =
				oAuthUsername === 'NO_USERNAME'
					? await this.userService.generateUsername()
					: oAuthUsername;

			let user = await this.userService.findByEmail(email);
			if (!user) {
				user = await this.userService.create(
					{
						email,
						username,
						emailVerified: true,
						timezone,
					},
					tx,
				);
				if (avatarUrl && user)
					await this.userAvatarService.uploadProviderAvatar(
						avatarUrl,
						user.id,
						tx,
					);
			} else {
				this.validateAccountStatus(user);
			}

			await this.userProviderService.createProvider(
				{
					provider,
					providerId,
					userId: user.id,
				},
				tx,
			);

			await this.statisticsPublisherService.dispatchStatisticsProcessing({
				type: StatisticsType.USER_REGISTERED,
				data: { userId: user.id, entityId: user.id, platform },
			});

			return await this.generateAndSaveTokens(user, clientInfo, tx);
		});
	}

	public async refreshTokens(
		rawRefreshToken: string,
		clientInfo: ClientInfoDto,
		rawAccessToken?: string,
	): Promise<TokensDto> {
		const { rawToken, sessionId } = splitToken(rawRefreshToken);

		const hashedToken = hashToken(rawToken);

		const session = await this.sessionService.findSessionByIdAndToken(
			sessionId,
			hashedToken,
		);

		if (!session || session.expiresAt < new Date()) {
			if (session)
				await this.sessionService.deleteSession(session.userId, session.id);

			throw new UnauthorizedException(
				ERROR_MESSAGES.AUTH.INVALID_REFRESH_TOKEN,
			);
		}

		const user = await this.userService.findById(session.userId);

		if (!user || !user.emailVerified)
			throw new UnauthorizedException(ERROR_MESSAGES.AUTH.UNAUTHORIZED);

		const newRawRefreshToken = generateRawToken();
		const newRefreshTokenHash = hashToken(newRawRefreshToken);

		const now = new Date();
		const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

		const updatedSession = await this.sessionService.rotateSession(session.id, {
			userId: user.id,
			hashToken: newRefreshTokenHash,
			previousToken: session.hashToken,
			rotatedAt: new Date(),
			clientInfo,
			expiresAt,
		});

		const payload: JwtSignPayload = {
			jti: generateJti(),
			id: user.id,
			email: user.email,
			role: user.role,
			sessionId: updatedSession.id,
			createdAt: new Date(user.createdAt).toISOString(),
		};

		const accessToken = this.jwtService.sign(payload, {
			secret: this.JWT_ACCESS_SECRET,
			expiresIn: '15m',
		});

		const refreshToken = createRefreshToken(
			updatedSession.id,
			newRawRefreshToken,
		);

		await this.addAccessTokenToBlacklist(rawAccessToken);

		return { accessToken, refreshToken };
	}

	private validateAccountStatus(user: BaseUserDto): void {
		if (!user.deletedAt) return;

		const fourteenDaysInMs = 14 * 24 * 60 * 60 * 1000;
		const deletionTime = user.deletedAt.getTime();
		const isRecoverable = Date.now() - deletionTime < fourteenDaysInMs;

		if (isRecoverable)
			throw new ForbiddenException(ERROR_MESSAGES.AUTH.ACCOUNT_SUSPENDED);

		throw new ForbiddenException(ERROR_MESSAGES.AUTH.ACCOUNT_DELETED);
	}

	public async generateAndSaveTokens(
		user: BaseUserDto,
		clientInfo: ClientInfoDto,
		tx?: Prisma.TransactionClient,
	): Promise<TokensDto> {
		if (!user.emailVerified)
			await this.userService.update(user.id, { emailVerified: true }, true, tx);

		const rawRefreshToken = generateRawToken();
		const refreshTokenHash = hashToken(rawRefreshToken);

		const now = new Date();
		const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

		const session = await this.sessionService.createSession(
			{
				userId: user.id,
				hashToken: refreshTokenHash,
				clientInfo,
				expiresAt,
			},
			tx,
		);

		const payload: JwtSignPayload = {
			jti: generateJti(),
			id: user.id,
			email: user.email,
			role: user.role,
			sessionId: session.id,
			createdAt: new Date(user.createdAt).toISOString(),
		};

		const accessToken = this.jwtService.sign(payload, {
			secret: this.JWT_ACCESS_SECRET,
			expiresIn: '15m',
		});

		const refreshToken = createRefreshToken(session.id, rawRefreshToken);

		return { accessToken, refreshToken };
	}

	private async addAccessTokenToBlacklist(rawToken?: string): Promise<void> {
		if (!rawToken) return;

		const decoded = this.jwtService.decode(rawToken) as JwtPayload | null;

		if (!decoded || !decoded.jti) return;

		await this.redisService.set(
			REDIS_KEYS.JWT_BLACKLIST(decoded.jti),
			'1',
			15 * 60,
		);
	}

	private async addSessionToBlacklist(sessionId?: string): Promise<void> {
		if (!sessionId) return;

		await this.redisService.set(
			REDIS_KEYS.SESSION_BLACKLIST(sessionId),
			'1',
			20 * 60,
		);
	}
}
