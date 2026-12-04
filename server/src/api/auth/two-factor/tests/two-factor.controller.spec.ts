import { CookieService } from '@api/auth/cookie/cookie.service';
import { COOKIE_KEYS } from '@libs/constants/cookie-key.constants';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { SudoGuard } from '@libs/guards/sudo.guard';
import {
	BadRequestException,
	ConflictException,
	NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Response } from 'express';
import { mock, mockReset } from 'jest-mock-extended';
import { TwoFactorController } from '../controllers/two-factor.controller';
import { TwoFactorCodeDto } from '../dto/requests/two-factor-code.dto';
import { EnableTwoFactorResponseDto } from '../dto/responses/enable-two-factor-response.dto';
import { GenerateTwoFactorResponseDto } from '../dto/responses/generate-two-factor-response.dto';
import { RecoveryCodeCountResponseDto } from '../dto/responses/recovery-code-count-response.dto';
import { RegenerateRecoveryCodesResponseDto } from '../dto/responses/regenerate-recovery-codes-response.dto';
import { TwoFactorService } from '../services/two-factor.service';

describe('TwoFactorController', () => {
	let controller: TwoFactorController;
	const twoFactorService = mock<TwoFactorService>();
	const cookieService = mock<CookieService>();
	const mockResponse = mock<Response>();

	const userId = 'user_1';
	const refreshToken = 'refresh_token_123';
	const sudoToken = 'sudo_token_123';
	const codeDto: TwoFactorCodeDto = { code: '123456' };

	beforeEach(async () => {
		mockReset(twoFactorService);
		mockReset(cookieService);
		mockReset(mockResponse);

		const module: TestingModule = await Test.createTestingModule({
			controllers: [TwoFactorController],
			providers: [
				{ provide: TwoFactorService, useValue: twoFactorService },
				{ provide: CookieService, useValue: cookieService },
			],
		})
			.overrideGuard(SudoGuard)
			.useValue({ canActivate: () => true })
			.compile();

		controller = module.get<TwoFactorController>(TwoFactorController);
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	it('should be defined', () => {
		expect(controller).toBeDefined();
	});

	describe('generateSecret', () => {
		it('should generate and return 2FA secret and otpUrl', async () => {
			const mockResponseDto: GenerateTwoFactorResponseDto = {
				secret: 'JBSWY3DPEHPK3PXP',
				otpUrl:
					'otpauth://totp/Issuer:user@email.com?secret=JBSWY3DPEHPK3PXP&issuer=Issuer',
			};
			twoFactorService.generateSecret.mockResolvedValue(mockResponseDto);

			const result = await controller.generateSecret(userId);

			expect(twoFactorService.generateSecret).toHaveBeenCalledWith(userId);
			expect(twoFactorService.generateSecret).toHaveBeenCalledTimes(1);
			expect(result).toEqual(mockResponseDto);
		});

		it('should propagate ConflictException if 2FA is already enabled', async () => {
			const exception = new ConflictException(
				ERROR_MESSAGES.TWO_FACTOR.ALREADY_ENABLED,
			);
			twoFactorService.generateSecret.mockRejectedValue(exception);

			await expect(controller.generateSecret(userId)).rejects.toThrow(
				exception,
			);
			expect(twoFactorService.generateSecret).toHaveBeenCalledWith(userId);
		});
	});

	describe('enableTwoFactor', () => {
		it('should enable 2FA and return recovery codes', async () => {
			const mockResponseDto: EnableTwoFactorResponseDto = {
				recoveryCodes: ['ABCD-1234', 'EFGH-5678'],
			};
			twoFactorService.enable.mockResolvedValue(mockResponseDto);

			const result = await controller.enableTwoFactor(
				userId,
				codeDto,
				refreshToken,
			);

			expect(twoFactorService.enable).toHaveBeenCalledWith(
				userId,
				codeDto.code,
				refreshToken,
			);
			expect(result).toEqual(mockResponseDto);
		});

		it('should throw BadRequestException if refreshToken cookie is missing', async () => {
			await expect(
				controller.enableTwoFactor(userId, codeDto, ''),
			).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.AUTH.REFRESH_TOKEN_MISSING),
			);

			expect(twoFactorService.enable).not.toHaveBeenCalled();
		});

		it('should propagate BadRequestException if verification code is invalid', async () => {
			const exception = new BadRequestException(
				ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE,
			);
			twoFactorService.enable.mockRejectedValue(exception);

			await expect(
				controller.enableTwoFactor(userId, codeDto, refreshToken),
			).rejects.toThrow(exception);
		});
	});

	describe('verifySudo', () => {
		it('should verify code and set sudo cookie in milliseconds', async () => {
			twoFactorService.createSudoSession.mockResolvedValue({
				token: sudoToken,
				ttlSeconds: 900,
			});

			await controller.verifySudo(userId, codeDto, mockResponse);

			expect(twoFactorService.createSudoSession).toHaveBeenCalledWith(
				userId,
				codeDto.code,
			);
			expect(cookieService.setCookie).toHaveBeenCalledWith(
				mockResponse,
				COOKIE_KEYS.SUDO_TOKEN,
				sudoToken,
				900 * 1000,
			);
		});

		it('should propagate BadRequestException and not set cookie if code is invalid', async () => {
			const exception = new BadRequestException(
				ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE,
			);
			twoFactorService.createSudoSession.mockRejectedValue(exception);

			await expect(
				controller.verifySudo(userId, codeDto, mockResponse),
			).rejects.toThrow(exception);

			expect(cookieService.setCookie).not.toHaveBeenCalled();
		});
	});

	describe('disableTwoFactor', () => {
		it('should disable 2FA and clear sudo cookie', async () => {
			twoFactorService.disable.mockResolvedValue(undefined);

			await controller.disableTwoFactor(
				userId,
				refreshToken,
				mockResponse,
				sudoToken,
			);

			expect(twoFactorService.disable).toHaveBeenCalledWith(
				userId,
				refreshToken,
				sudoToken,
			);
			expect(cookieService.clearCookie).toHaveBeenCalledWith(
				mockResponse,
				COOKIE_KEYS.SUDO_TOKEN,
			);
		});

		it('should work even when sudoToken cookie is undefined', async () => {
			twoFactorService.disable.mockResolvedValue(undefined);

			await controller.disableTwoFactor(
				userId,
				refreshToken,
				mockResponse,
				undefined,
			);

			expect(twoFactorService.disable).toHaveBeenCalledWith(
				userId,
				refreshToken,
				undefined,
			);
			expect(cookieService.clearCookie).toHaveBeenCalledWith(
				mockResponse,
				COOKIE_KEYS.SUDO_TOKEN,
			);
		});

		it('should throw BadRequestException if refreshToken cookie is missing', async () => {
			await expect(
				controller.disableTwoFactor(userId, '', mockResponse, sudoToken),
			).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.AUTH.REFRESH_TOKEN_MISSING),
			);

			expect(twoFactorService.disable).not.toHaveBeenCalled();
			expect(cookieService.clearCookie).not.toHaveBeenCalled();
		});

		it('should propagate service error and not clear sudo cookie if disable fails', async () => {
			const exception = new NotFoundException(ERROR_MESSAGES.USER.NOT_FOUND);
			twoFactorService.disable.mockRejectedValue(exception);

			await expect(
				controller.disableTwoFactor(
					userId,
					refreshToken,
					mockResponse,
					sudoToken,
				),
			).rejects.toThrow(exception);

			expect(cookieService.clearCookie).not.toHaveBeenCalled();
		});
	});

	describe('regenerateRecoveryCodes', () => {
		it('should regenerate and return new recovery codes', async () => {
			const mockResponseDto: RegenerateRecoveryCodesResponseDto = {
				recoveryCodes: ['1111-2222', '3333-4444'],
			};
			twoFactorService.regenerateRecoveryCodes.mockResolvedValue(
				mockResponseDto,
			);

			const result = await controller.regenerateRecoveryCodes(userId);

			expect(twoFactorService.regenerateRecoveryCodes).toHaveBeenCalledWith(
				userId,
			);
			expect(result).toEqual(mockResponseDto);
		});

		it('should propagate BadRequestException if 2FA is not enabled', async () => {
			const exception = new BadRequestException(
				ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED,
			);
			twoFactorService.regenerateRecoveryCodes.mockRejectedValue(exception);

			await expect(controller.regenerateRecoveryCodes(userId)).rejects.toThrow(
				exception,
			);
		});
	});

	describe('getRemainingRecoveryCodesCount', () => {
		it('should return remaining recovery codes count wrapped in DTO', async () => {
			twoFactorService.getRemainingRecoveryCodesCount.mockResolvedValue(8);

			const result = await controller.getRemainingRecoveryCodesCount(userId);

			expect(
				twoFactorService.getRemainingRecoveryCodesCount,
			).toHaveBeenCalledWith(userId);
			expect(result).toBeInstanceOf(RecoveryCodeCountResponseDto);
			expect(result).toEqual({ count: 8 });
		});
	});
});
