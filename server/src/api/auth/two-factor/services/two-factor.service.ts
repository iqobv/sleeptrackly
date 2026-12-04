import { SessionService } from '@api/auth/session/session.service';
import { Prisma } from '@generated/prisma/client';
import { EnvService } from '@infra/env/env.service';
import { PrismaService } from '@infra/prisma/prisma.service';
import { RedisService } from '@infra/redis/redis.service';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { REDIS_KEYS } from '@libs/constants/redis-keys.constants';
import { generateRawToken, hashToken } from '@libs/utils/token.util';
import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException,
	UnauthorizedException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import crypto from 'crypto';
import { Secret, TOTP } from 'otpauth';
import { EnableTwoFactorResponseDto } from '../dto/responses/enable-two-factor-response.dto';
import { GenerateTwoFactorResponseDto } from '../dto/responses/generate-two-factor-response.dto';
import { RegenerateRecoveryCodesResponseDto } from '../dto/responses/regenerate-recovery-codes-response.dto';
import { MfaSessionData } from '../interfaces/mfa-session-data.interface';
import {
	TwoFactorUser,
	twoFactorUserSelect,
} from '../prisma/two-factor-user.select.prisma';
import { TwoFactorEncryptionService } from './two-factor-encryption.service';

@Injectable()
export class TwoFactorService {
	private readonly issuer: string;

	constructor(
		private readonly prismaService: PrismaService,
		private readonly redisService: RedisService,
		private readonly encryptionService: TwoFactorEncryptionService,
		private readonly sessionService: SessionService,
		private readonly envService: EnvService,
	) {
		this.issuer = envService.get('TWO_FACTOR_ISSUER');
	}

	public async enable(
		userId: string,
		code: string,
		refreshToken: string,
	): Promise<EnableTwoFactorResponseDto> {
		const user = await this.getUser(userId);

		if (user.isTwoFactorEnabled)
			throw new ConflictException(ERROR_MESSAGES.TWO_FACTOR.ALREADY_ENABLED);

		const encryptedSecret = await this.redisService.get(
			REDIS_KEYS.TWO_FACTOR_SETUP(userId),
		);

		if (!encryptedSecret)
			throw new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.SECRET_MISMATCH);

		const decryptedSecret = this.encryptionService.decrypt(encryptedSecret);

		if (!this.verifyTotp(user.email, decryptedSecret, code))
			throw new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE);

		const recoveryCodes = await this.prismaService.$transaction(async (tx) => {
			await tx.user.update({
				where: { id: userId },
				data: { isTwoFactorEnabled: true, twoFactorSecret: encryptedSecret },
			});

			await this.sessionService.deleteAllOtherSessions(
				userId,
				refreshToken,
				tx,
			);

			return await this.saveRecoveryCodes(userId, tx);
		});

		await this.redisService.del(REDIS_KEYS.TWO_FACTOR_SETUP(userId));

		return plainToInstance(EnableTwoFactorResponseDto, { recoveryCodes });
	}

	public async validateCode(userId: string, code: string): Promise<boolean> {
		const user = await this.getUser(userId);

		if (!user.isTwoFactorEnabled || !user.twoFactorSecret)
			throw new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED);

		const usedKey = REDIS_KEYS.TWO_FACTOR_USED(userId, code);
		const isAlreadyUsed = await this.redisService.get(usedKey);
		if (isAlreadyUsed) return false;

		const decryptedSecret = this.encryptionService.decrypt(
			user.twoFactorSecret,
		);

		if (!this.verifyTotp(user.email, decryptedSecret, code))
			throw new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE);

		await this.redisService.set(usedKey, '1', 60);

		return true;
	}

	public async disable(
		userId: string,
		refreshToken: string,
		sudoToken?: string,
	): Promise<void> {
		const user = await this.getUser(userId);

		if (!user.isTwoFactorEnabled)
			throw new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED);

		await this.prismaService.$transaction(async (tx) => {
			await tx.user.update({
				where: { id: user.id },
				data: {
					isTwoFactorEnabled: false,
					twoFactorSecret: null,
				},
			});

			await tx.userRecoveryCode.deleteMany({
				where: { userId: user.id },
			});

			await this.sessionService.deleteAllOtherSessions(
				user.id,
				refreshToken,
				tx,
			);
		});

		await this.revokeSudoSession(sudoToken);
	}

	public async validateRecoveryCode(
		userId: string,
		recoveryCode: string,
	): Promise<boolean> {
		const user = await this.getUser(userId);

		if (!user.isTwoFactorEnabled)
			throw new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED);

		const codeHash = hashToken(this.normalizeCode(recoveryCode));

		const result = await this.prismaService.userRecoveryCode.updateMany({
			where: {
				userId,
				code: codeHash,
				usedAt: null,
			},
			data: {
				usedAt: new Date(),
			},
		});

		return result.count > 0;
	}

	public async generateSecret(
		userId: string,
	): Promise<GenerateTwoFactorResponseDto> {
		const user = await this.getUser(userId);

		if (user.isTwoFactorEnabled)
			throw new ConflictException(ERROR_MESSAGES.TWO_FACTOR.ALREADY_ENABLED);

		const secret = new Secret({ size: 20 });
		const totp = this.createTotp(user.email, secret);

		const secretBase32 = secret.base32;

		const encryptedSecret = this.encryptionService.encrypt(secretBase32);
		await this.redisService.set(
			REDIS_KEYS.TWO_FACTOR_SETUP(user.id),
			encryptedSecret,
			900,
		);

		return plainToInstance(GenerateTwoFactorResponseDto, {
			otpUrl: totp.toString(),
			secret: secretBase32,
		});
	}

	public async regenerateRecoveryCodes(
		userId: string,
	): Promise<RegenerateRecoveryCodesResponseDto> {
		const user = await this.getUser(userId);

		if (!user.isTwoFactorEnabled)
			throw new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED);

		const recoveryCodes = await this.saveRecoveryCodes(user.id);

		return plainToInstance(RegenerateRecoveryCodesResponseDto, {
			recoveryCodes,
		});
	}

	public async getRemainingRecoveryCodesCount(userId: string): Promise<number> {
		return await this.prismaService.userRecoveryCode.count({
			where: {
				userId,
				usedAt: null,
			},
		});
	}

	public async createSudoSession(
		userId: string,
		code: string,
	): Promise<{ token: string; ttlSeconds: number }> {
		const isValid = await this.validateCode(userId, code);

		if (!isValid)
			throw new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE);

		const token = generateRawToken();
		const hashedToken = hashToken(token);
		const ttlSeconds = 15 * 60;

		await this.redisService.set(
			REDIS_KEYS.SUDO_TOKEN(hashedToken),
			userId,
			ttlSeconds,
		);

		return { token, ttlSeconds };
	}

	public async revokeSudoSession(rawSudoToken?: string): Promise<void> {
		if (!rawSudoToken) return;

		await this.redisService.del(REDIS_KEYS.SUDO_TOKEN(hashToken(rawSudoToken)));
	}

	public async createMfaSession(
		userId: string,
	): Promise<{ token: string; ttlSeconds: number }> {
		const token = generateRawToken();
		const hashedToken = hashToken(token);
		const ttlSeconds = 5 * 60; // 5 хвилин

		const payload: MfaSessionData = { userId, attempts: 0 };

		await this.redisService.set(
			REDIS_KEYS.MFA_TOKEN(hashedToken),
			JSON.stringify(payload),
			ttlSeconds,
		);

		return { token, ttlSeconds };
	}

	public async verifyMfaSession(
		rawMfaToken: string,
		code: string,
		isRecovery: boolean = false,
	): Promise<string> {
		const key = REDIS_KEYS.MFA_TOKEN(hashToken(rawMfaToken));
		const raw = await this.redisService.get(key);

		if (!raw) {
			throw new UnauthorizedException(ERROR_MESSAGES.TWO_FACTOR.MFA_EXPIRED);
		}

		const session = JSON.parse(raw) as MfaSessionData;

		const isValid = isRecovery
			? await this.validateRecoveryCode(session.userId, code)
			: await this.validateCode(session.userId, code);

		if (!isValid) {
			session.attempts += 1;

			if (session.attempts >= 5) {
				await this.redisService.del(key);
				throw new UnauthorizedException(ERROR_MESSAGES.TWO_FACTOR.MFA_EXPIRED);
			}

			await this.redisService.set(key, JSON.stringify(session), 5 * 60);
			throw new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE);
		}

		await this.redisService.del(key);

		return session.userId;
	}

	private createTotp(email: string, secret: Secret): TOTP {
		return new TOTP({
			issuer: this.issuer,
			label: email,
			algorithm: 'SHA1',
			digits: 6,
			period: 30,
			secret,
		});
	}

	private verifyTotp(
		email: string,
		decryptedSecret: string,
		code: string,
	): boolean {
		const totp = this.createTotp(email, Secret.fromBase32(decryptedSecret));
		const delta = totp.validate({ token: code, window: 1 });
		return delta !== null;
	}

	private async saveRecoveryCodes(
		userId: string,
		tx?: Prisma.TransactionClient,
	): Promise<string[]> {
		const execute = async (tx: Prisma.TransactionClient) => {
			await tx.userRecoveryCode.deleteMany({ where: { userId } });

			const recoveryCodes = this.generateRecoveryCodes();

			const hashedCodes = recoveryCodes.map((code) =>
				hashToken(this.normalizeCode(code)),
			);

			await tx.userRecoveryCode.createMany({
				data: hashedCodes.map((code) => ({
					userId,
					code,
				})),
			});

			return recoveryCodes;
		};

		return tx
			? await execute(tx)
			: await this.prismaService.$transaction(execute);
	}

	private async getUser(
		userId: string,
		tx?: Prisma.TransactionClient,
	): Promise<TwoFactorUser> {
		const prisma = tx ?? this.prismaService;

		const user = await prisma.user.findFirst({
			where: { id: userId, deletedAt: null },
			select: twoFactorUserSelect,
		});

		if (!user) throw new NotFoundException(ERROR_MESSAGES.USER.NOT_FOUND);

		return user;
	}

	private normalizeCode(code: string): string {
		return code.replace(/[\s-]/g, '').toUpperCase();
	}

	private generateRecoveryCodes(count: number = 10): string[] {
		const codes: string[] = [];

		const charset = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

		for (let i = 0; i < count; i++) {
			const bytes = crypto.randomBytes(8);

			let code = '';

			for (let j = 0; j < 8; j++) {
				code += charset[bytes[j] % charset.length];

				if (j === 3) code += '-';
			}

			codes.push(code);
		}

		return codes;
	}
}
