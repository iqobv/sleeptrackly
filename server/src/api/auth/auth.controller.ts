import { FullUserDto } from '@api/user/dto/full-user.dto';
import { UserDto } from '@api/user/dto/user-response.dto';
import { COOKIE_KEYS } from '@libs/constants/cookie-key.constants';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { SUCCESS_MESSAGES } from '@libs/constants/success-messages.constants';
import {
	ApiErrorResponse,
	ApiSuccessResponse,
} from '@libs/decorators/api-response.decorator';
import { Auth } from '@libs/decorators/auth.decorator';
import { Authorized } from '@libs/decorators/authorized.decorator';
import { ClientInfo } from '@libs/decorators/client-info.decorator';
import { Cookie } from '@libs/decorators/cookie.decorator';
import { OptionalAuth } from '@libs/decorators/optional-auth.decorator';
import { Sudo } from '@libs/decorators/sudo.decorator';
import { ClientInfoDto } from '@libs/dto/client-info.dto';
import { MessageResponse } from '@libs/types/messages/message-detail.types';
import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Post,
	Res,
	UnauthorizedException,
} from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, ApiTags, refs } from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { plainToInstance } from 'class-transformer';
import type { Response } from 'express';
import { UserService } from '../user/services/user.service';
import { AuthService } from './auth.service';
import { CookieService } from './cookie/cookie.service';
import { LoginDto } from './dto/requests/login.dto';
import { RegisterDto } from './dto/requests/register.dto';
import { TwoFactorLoginResponseDto } from './dto/responses/login-response.dto';
import { RecoveryCodeDto } from './two-factor/dto/requests/recovety-code.dto';
import { TwoFactorCodeDto } from './two-factor/dto/requests/two-factor-code.dto';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly userService: UserService,
		private readonly cookieService: CookieService,
	) {}

	/** Login with email and password */
	@Throttle({
		short: { limit: 2, ttl: 1000 },
		medium: { limit: 3, ttl: 10000 },
		long: { limit: 5, ttl: 60000 },
	})
	@HttpCode(HttpStatus.OK)
	@ApiExtraModels(UserDto, TwoFactorLoginResponseDto)
	@ApiOkResponse({
		schema: {
			oneOf: refs(UserDto, TwoFactorLoginResponseDto),
		},
	})
	@Post('login')
	public async login(
		@Body() dto: LoginDto,
		@ClientInfo() clientInfo: ClientInfoDto,
		@Res({ passthrough: true }) res: Response,
	): Promise<UserDto | TwoFactorLoginResponseDto> {
		const result = await this.authService.login(dto, clientInfo);

		if (result.requires2fa) {
			this.cookieService.setCookie(
				res,
				COOKIE_KEYS.MFA_TOKEN,
				result.mfaToken,
				result.mfaTtlSeconds * 1000,
			);

			return plainToInstance(TwoFactorLoginResponseDto, { requires2fa: true });
		}

		this.cookieService.setAuthCookies(
			res,
			result.accessToken,
			result.refreshToken,
		);

		return plainToInstance(UserDto, result.user);
	}

	/** Complete login with 2FA TOTP code */
	@Throttle({ default: { limit: 5, ttl: 5 * 60 * 1000 } })
	@ApiOkResponse({ type: UserDto })
	@HttpCode(HttpStatus.OK)
	@Post('2fa/login')
	public async loginWithTwoFactor(
		@Cookie(COOKIE_KEYS.MFA_TOKEN) mfaToken: string | undefined,
		@Body() dto: TwoFactorCodeDto,
		@ClientInfo() clientInfo: ClientInfoDto,
		@Res({ passthrough: true }) res: Response,
	): Promise<UserDto> {
		if (!mfaToken) {
			throw new UnauthorizedException(ERROR_MESSAGES.TWO_FACTOR.MFA_EXPIRED);
		}

		try {
			const { user, accessToken, refreshToken } =
				await this.authService.loginWithTwoFactor(
					mfaToken,
					dto.code,
					clientInfo,
				);

			this.cookieService.clearCookie(res, COOKIE_KEYS.MFA_TOKEN);
			this.cookieService.setAuthCookies(res, accessToken, refreshToken);

			return user;
		} catch (error) {
			if (error instanceof UnauthorizedException)
				this.cookieService.clearCookie(res, COOKIE_KEYS.MFA_TOKEN);

			throw error;
		}
	}

	/** Complete login with 2FA recovery code */
	@Throttle({ default: { limit: 5, ttl: 5 * 60 * 1000 } })
	@ApiOkResponse({ type: UserDto })
	@HttpCode(HttpStatus.OK)
	@Post('2fa/login/recovery')
	public async loginWithRecoveryCode(
		@Cookie(COOKIE_KEYS.MFA_TOKEN) mfaToken: string | undefined,
		@Body() dto: RecoveryCodeDto,
		@ClientInfo() clientInfo: ClientInfoDto,
		@Res({ passthrough: true }) res: Response,
	): Promise<UserDto> {
		if (!mfaToken) {
			throw new UnauthorizedException(ERROR_MESSAGES.TWO_FACTOR.MFA_EXPIRED);
		}

		try {
			const { user, accessToken, refreshToken } =
				await this.authService.loginWithTwoFactor(
					mfaToken,
					dto.code,
					clientInfo,
					true,
				);

			this.cookieService.clearCookie(res, COOKIE_KEYS.MFA_TOKEN);
			this.cookieService.setAuthCookies(res, accessToken, refreshToken);

			return user;
		} catch (error) {
			if (error instanceof UnauthorizedException)
				this.cookieService.clearCookie(res, COOKIE_KEYS.MFA_TOKEN);

			throw error;
		}
	}

	/** Register a new user */
	@Throttle({
		short: { limit: 2, ttl: 1000 },
		medium: { limit: 3, ttl: 10000 },
		long: { limit: 5, ttl: 60000 },
	})
	@ApiSuccessResponse(HttpStatus.CREATED, {
		...SUCCESS_MESSAGES.AUTH.REGISTRATION_SUCCESS,
		meta: { email: 'user@example.com' },
	})
	@ApiErrorResponse(HttpStatus.CONFLICT, ERROR_MESSAGES.USER.ALREADY_EXISTS)
	@HttpCode(HttpStatus.CREATED)
	@Post('register')
	public async register(@Body() dto: RegisterDto): Promise<MessageResponse> {
		return await this.authService.register(dto);
	}

	/** Logout */
	@OptionalAuth()
	@SkipThrottle()
	@ApiSuccessResponse(HttpStatus.OK, SUCCESS_MESSAGES.AUTH.LOGOUT_SUCCESS)
	@ApiErrorResponse(
		HttpStatus.UNAUTHORIZED,
		ERROR_MESSAGES.AUTH.REFRESH_TOKEN_MISSING,
	)
	@HttpCode(HttpStatus.OK)
	@Post('logout')
	public async logout(
		@Authorized('id') userId: string,
		@Res({ passthrough: true }) res: Response,
		@Cookie(COOKIE_KEYS.REFRESH_TOKEN) rawRefreshToken?: string,
		@Cookie(COOKIE_KEYS.SUDO_TOKEN) sudoToken?: string,
		@Cookie(COOKIE_KEYS.ACCESS_TOKEN) rawAccessToken?: string,
	): Promise<MessageResponse> {
		if (!rawRefreshToken)
			throw new UnauthorizedException(
				ERROR_MESSAGES.AUTH.REFRESH_TOKEN_MISSING,
			);

		await this.authService.logout(
			rawRefreshToken,
			userId,
			sudoToken,
			rawAccessToken,
		);

		this.cookieService.clearCookie(res, COOKIE_KEYS.SUDO_TOKEN);
		this.cookieService.clearAuthCookies(res);

		return SUCCESS_MESSAGES.AUTH.LOGOUT_SUCCESS;
	}

	/** Refresh access and refresh tokens */
	@OptionalAuth()
	@ApiSuccessResponse(HttpStatus.OK, SUCCESS_MESSAGES.AUTH.TOKENS_REFRESHED)
	@ApiErrorResponse(HttpStatus.UNAUTHORIZED, [
		ERROR_MESSAGES.AUTH.REFRESH_TOKEN_MISSING,
		ERROR_MESSAGES.SESSION.EXPIRED,
	])
	@HttpCode(HttpStatus.OK)
	@Post('refresh')
	public async refreshTokens(
		@Cookie(COOKIE_KEYS.REFRESH_TOKEN) rawRefreshToken: string,
		@ClientInfo() clientInfo: ClientInfoDto,
		@Res({ passthrough: true }) res: Response,
		@Cookie(COOKIE_KEYS.ACCESS_TOKEN) rawAccessToken?: string,
	): Promise<MessageResponse> {
		try {
			if (!rawRefreshToken)
				throw new UnauthorizedException(
					ERROR_MESSAGES.AUTH.REFRESH_TOKEN_MISSING,
				);

			const { accessToken, refreshToken } =
				await this.authService.refreshTokens(
					rawRefreshToken,
					clientInfo,
					rawAccessToken,
				);

			this.cookieService.setAuthCookies(res, accessToken, refreshToken);
		} catch (error) {
			this.cookieService.clearAuthCookies(res);
			throw error;
		}

		return SUCCESS_MESSAGES.AUTH.TOKENS_REFRESHED;
	}

	/** Get profile */
	@Auth()
	@SkipThrottle()
	@ApiOkResponse({ type: FullUserDto })
	@ApiErrorResponse(HttpStatus.NOT_FOUND, ERROR_MESSAGES.USER.NOT_FOUND)
	@Get('me')
	public async getProfile(
		@Authorized('id') userId: string,
	): Promise<FullUserDto> {
		return await this.userService.findById(userId);
	}

	/** Delete account */
	@Sudo()
	@Auth()
	@Throttle({ long: { limit: 5, ttl: 60000 } })
	@ApiErrorResponse(HttpStatus.NOT_FOUND, ERROR_MESSAGES.USER.NOT_FOUND)
	@ApiSuccessResponse(HttpStatus.OK, SUCCESS_MESSAGES.AUTH.USER_DELETED)
	@Delete('delete')
	public async deleteAccount(
		@Authorized('id') userId: string,
		@Res({ passthrough: true }) res: Response,
		@Cookie(COOKIE_KEYS.REFRESH_TOKEN) rawRefreshToken: string,
		@Cookie(COOKIE_KEYS.ACCESS_TOKEN) rawAccessToken: string,
	): Promise<MessageResponse> {
		await this.authService.deleteAccount(
			userId,
			rawRefreshToken,
			rawAccessToken,
		);

		this.cookieService.clearAuthCookies(res);

		return SUCCESS_MESSAGES.AUTH.USER_DELETED;
	}
}
