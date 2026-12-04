import { CookieService } from '@api/auth/cookie/cookie.service';
import { COOKIE_KEYS } from '@libs/constants/cookie-key.constants';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { SUCCESS_MESSAGES } from '@libs/constants/success-messages.constants';
import {
	ApiErrorResponse,
	ApiSuccessResponse,
} from '@libs/decorators/api-response.decorator';
import { Auth } from '@libs/decorators/auth.decorator';
import { Authorized } from '@libs/decorators/authorized.decorator';
import { Cookie } from '@libs/decorators/cookie.decorator';
import { Sudo } from '@libs/decorators/sudo.decorator';
import { MessageResponse } from '@libs/types/messages/message-detail.types';
import {
	BadRequestException,
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Post,
	Res,
} from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { plainToInstance } from 'class-transformer';
import type { Response } from 'express';
import { TwoFactorCodeDto } from '../dto/requests/two-factor-code.dto';
import { EnableTwoFactorResponseDto } from '../dto/responses/enable-two-factor-response.dto';
import { GenerateTwoFactorResponseDto } from '../dto/responses/generate-two-factor-response.dto';
import { RecoveryCodeCountResponseDto } from '../dto/responses/recovery-code-count-response.dto';
import { RegenerateRecoveryCodesResponseDto } from '../dto/responses/regenerate-recovery-codes-response.dto';
import { TwoFactorService } from '../services/two-factor.service';

const UserNotFoundError = () =>
	ApiErrorResponse(HttpStatus.NOT_FOUND, ERROR_MESSAGES.USER.NOT_FOUND);

@ApiTags('Two-Factor Authentication')
@Auth()
@Controller('2fa')
export class TwoFactorController {
	constructor(
		private readonly twoFactorService: TwoFactorService,
		private readonly cookieService: CookieService,
	) {}

	/** Generates a new secret for the user to set up two-factor authentication. */
	@Post('generate')
	@HttpCode(HttpStatus.OK)
	@ApiOkResponse({ type: GenerateTwoFactorResponseDto })
	@UserNotFoundError()
	@ApiErrorResponse(
		HttpStatus.CONFLICT,
		ERROR_MESSAGES.TWO_FACTOR.ALREADY_ENABLED,
	)
	public async generateSecret(
		@Authorized('id') userId: string,
	): Promise<GenerateTwoFactorResponseDto> {
		return await this.twoFactorService.generateSecret(userId);
	}

	/** Enables two-factor authentication for the user. */
	@Post('enable')
	@HttpCode(HttpStatus.OK)
	@Throttle({ default: { limit: 5, ttl: 5 * 60 * 1000 } })
	@ApiOkResponse({ type: EnableTwoFactorResponseDto })
	@UserNotFoundError()
	@ApiErrorResponse(
		HttpStatus.CONFLICT,
		ERROR_MESSAGES.TWO_FACTOR.ALREADY_ENABLED,
	)
	@ApiErrorResponse(HttpStatus.BAD_REQUEST, [
		ERROR_MESSAGES.TWO_FACTOR.SECRET_MISMATCH,
		ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE,
		ERROR_MESSAGES.AUTH.REFRESH_TOKEN_MISSING,
	])
	public async enableTwoFactor(
		@Authorized('id') userId: string,
		@Body() dto: TwoFactorCodeDto,
		@Cookie(COOKIE_KEYS.REFRESH_TOKEN) refreshToken: string,
	): Promise<EnableTwoFactorResponseDto> {
		if (!refreshToken)
			throw new BadRequestException(ERROR_MESSAGES.AUTH.REFRESH_TOKEN_MISSING);

		return await this.twoFactorService.enable(userId, dto.code, refreshToken);
	}

	/** Verifies a TOTP code and grants a temporary sudo session. */
	@Post('sudo/verify')
	@HttpCode(HttpStatus.OK)
	@Throttle({ default: { limit: 5, ttl: 5 * 60 * 1000 } })
	@ApiSuccessResponse(HttpStatus.OK, SUCCESS_MESSAGES.TWO_FACTOR.VERIFIED)
	@UserNotFoundError()
	@ApiErrorResponse(HttpStatus.BAD_REQUEST, [
		ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED,
		ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE,
	])
	public async verifySudo(
		@Authorized('id') userId: string,
		@Body() dto: TwoFactorCodeDto,
		@Res({ passthrough: true }) res: Response,
	): Promise<MessageResponse> {
		const { token, ttlSeconds } = await this.twoFactorService.createSudoSession(
			userId,
			dto.code,
		);

		this.cookieService.setCookie(
			res,
			COOKIE_KEYS.SUDO_TOKEN,
			token,
			ttlSeconds * 1000,
		);

		return SUCCESS_MESSAGES.TWO_FACTOR.VERIFIED;
	}

	/** Disables two-factor authentication for the user. */
	@Sudo()
	@Post('disable')
	@HttpCode(HttpStatus.OK)
	@ApiSuccessResponse(HttpStatus.OK, SUCCESS_MESSAGES.TWO_FACTOR.DISABLED)
	@UserNotFoundError()
	@ApiErrorResponse(
		HttpStatus.FORBIDDEN,
		ERROR_MESSAGES.TWO_FACTOR.SUDO_REQUIRED,
	)
	@ApiErrorResponse(HttpStatus.BAD_REQUEST, [
		ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED,
		ERROR_MESSAGES.AUTH.REFRESH_TOKEN_MISSING,
	])
	public async disableTwoFactor(
		@Authorized('id') userId: string,
		@Cookie(COOKIE_KEYS.REFRESH_TOKEN) refreshToken: string,
		@Res({ passthrough: true }) res: Response,
		@Cookie(COOKIE_KEYS.SUDO_TOKEN) sudoToken?: string,
	): Promise<MessageResponse> {
		if (!refreshToken)
			throw new BadRequestException(ERROR_MESSAGES.AUTH.REFRESH_TOKEN_MISSING);

		await this.twoFactorService.disable(userId, refreshToken, sudoToken);

		this.cookieService.clearCookie(res, COOKIE_KEYS.SUDO_TOKEN);

		return SUCCESS_MESSAGES.TWO_FACTOR.DISABLED;
	}

	/** Regenerates recovery codes for the user. */
	@Sudo()
	@Post('recovery-codes/regenerate')
	@HttpCode(HttpStatus.OK)
	@ApiOkResponse({ type: RegenerateRecoveryCodesResponseDto })
	@UserNotFoundError()
	@ApiErrorResponse(
		HttpStatus.FORBIDDEN,
		ERROR_MESSAGES.TWO_FACTOR.SUDO_REQUIRED,
	)
	@ApiErrorResponse(
		HttpStatus.BAD_REQUEST,
		ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED,
	)
	public async regenerateRecoveryCodes(
		@Authorized('id') userId: string,
	): Promise<RegenerateRecoveryCodesResponseDto> {
		return await this.twoFactorService.regenerateRecoveryCodes(userId);
	}

	/** Gets the count of remaining recovery codes for the user. */
	@Get('recovery-codes/count')
	@ApiOkResponse({ type: RecoveryCodeCountResponseDto })
	public async getRemainingRecoveryCodesCount(
		@Authorized('id') userId: string,
	): Promise<RecoveryCodeCountResponseDto> {
		const count =
			await this.twoFactorService.getRemainingRecoveryCodesCount(userId);

		return plainToInstance(RecoveryCodeCountResponseDto, { count });
	}
}
