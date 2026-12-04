import { SessionService } from '@api/auth/session/session.service';
import { User } from '@generated/prisma/client';
import { EnvService } from '@infra/env/env.service';
import { PrismaService } from '@infra/prisma/prisma.service';
import { RedisService } from '@infra/redis/redis.service';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { REDIS_KEYS } from '@libs/constants/redis-keys.constants';
import { prismaMock } from '@libs/prisma/prisma.mock';
import { partialMock } from '@libs/utils/mock-helper.util';
import { generateRawToken, hashToken } from '@libs/utils/token.util';
import {
	BadRequestException,
	ConflictException,
	NotFoundException,
	UnauthorizedException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { mock, mockReset } from 'jest-mock-extended';
import { TOTP } from 'otpauth';
import { EnableTwoFactorResponseDto } from '../dto/responses/enable-two-factor-response.dto';
import { GenerateTwoFactorResponseDto } from '../dto/responses/generate-two-factor-response.dto';
import { RegenerateRecoveryCodesResponseDto } from '../dto/responses/regenerate-recovery-codes-response.dto';
import { twoFactorUserSelect } from '../prisma/two-factor-user.select.prisma';
import { TwoFactorEncryptionService } from '../services/two-factor-encryption.service';
import { TwoFactorService } from '../services/two-factor.service';

jest.mock('@libs/utils/token.util', () => ({
	generateRawToken: jest.fn(),
	hashToken: jest.fn((val: string) => `hashed_${val}`),
}));

describe('TwoFactorService', () => {
	let service: TwoFactorService;
	const redisService = mock<RedisService>();
	const encryptionService = mock<TwoFactorEncryptionService>();
	const sessionService = mock<SessionService>();
	const envService = mock<EnvService>();

	const twoFactorCode = '123456';
	const recoveryCode = 'abcd-ef12';
	const refreshToken = 'refresh_token_123';
	const encryptedSecret = 'encrypted_secret_base32';
	const decryptedSecret = 'JBSWY3DPEHPK3PXP';

	const baseUser = partialMock<User>({
		id: 'user_1',
		email: 'user@email.com',
		isTwoFactorEnabled: false,
		twoFactorSecret: null,
	});

	const enabledUser = partialMock<User>({
		...baseUser,
		isTwoFactorEnabled: true,
		twoFactorSecret: encryptedSecret,
	});

	beforeEach(async () => {
		mockReset(prismaMock);
		mockReset(redisService);
		mockReset(encryptionService);
		mockReset(sessionService);
		mockReset(envService);
		jest.clearAllMocks();

		envService.get.mockReturnValue('TestIssuer');
		prismaMock.$transaction.mockImplementation(async (cb) => cb(prismaMock));

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				TwoFactorService,
				{ provide: PrismaService, useValue: prismaMock },
				{ provide: RedisService, useValue: redisService },
				{ provide: TwoFactorEncryptionService, useValue: encryptionService },
				{ provide: SessionService, useValue: sessionService },
				{ provide: EnvService, useValue: envService },
			],
		}).compile();

		service = module.get<TwoFactorService>(TwoFactorService);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	describe('generateSecret', () => {
		it('should generate a secret, save encrypted version to Redis, and return DTO', async () => {
			prismaMock.user.findFirst.mockResolvedValue(baseUser);
			encryptionService.encrypt.mockReturnValue(encryptedSecret);

			const result = await service.generateSecret(baseUser.id);

			expect(prismaMock.user.findFirst).toHaveBeenCalledWith({
				where: { id: baseUser.id, deletedAt: null },
				select: twoFactorUserSelect,
			});
			expect(encryptionService.encrypt).toHaveBeenCalledWith(result.secret);
			expect(redisService.set).toHaveBeenCalledWith(
				REDIS_KEYS.TWO_FACTOR_SETUP(baseUser.id),
				encryptedSecret,
				900,
			);
			expect(result).toBeInstanceOf(GenerateTwoFactorResponseDto);
			expect(result.secret).toBeDefined();
			expect(result.otpUrl).toContain('otpauth://totp/');
			expect(result.otpUrl).toContain('TestIssuer');
		});

		it('should throw NotFoundException if user does not exist', async () => {
			prismaMock.user.findFirst.mockResolvedValue(null);

			await expect(service.generateSecret(baseUser.id)).rejects.toThrow(
				new NotFoundException(ERROR_MESSAGES.USER.NOT_FOUND),
			);
		});

		it('should throw ConflictException if 2FA is already enabled', async () => {
			prismaMock.user.findFirst.mockResolvedValue(enabledUser);

			await expect(service.generateSecret(enabledUser.id)).rejects.toThrow(
				new ConflictException(ERROR_MESSAGES.TWO_FACTOR.ALREADY_ENABLED),
			);
		});
	});

	describe('enable', () => {
		it('should enable 2FA, invalidate other sessions, generate recovery codes and delete setup key', async () => {
			prismaMock.user.findFirst.mockResolvedValue(baseUser);
			redisService.get.mockResolvedValue(encryptedSecret);
			encryptionService.decrypt.mockReturnValue(decryptedSecret);
			jest.spyOn(TOTP.prototype, 'validate').mockReturnValue(0);

			const result = await service.enable(
				baseUser.id,
				twoFactorCode,
				refreshToken,
			);

			expect(redisService.get).toHaveBeenCalledWith(
				REDIS_KEYS.TWO_FACTOR_SETUP(baseUser.id),
			);
			expect(prismaMock.user.update).toHaveBeenCalledWith({
				where: { id: baseUser.id },
				data: { isTwoFactorEnabled: true, twoFactorSecret: encryptedSecret },
			});
			expect(sessionService.deleteAllOtherSessions).toHaveBeenCalledWith(
				baseUser.id,
				refreshToken,
				prismaMock,
			);
			expect(prismaMock.userRecoveryCode.deleteMany).toHaveBeenCalledWith({
				where: { userId: baseUser.id },
			});
			expect(prismaMock.userRecoveryCode.createMany).toHaveBeenCalledWith({
				data: expect.arrayContaining([
					expect.objectContaining({
						userId: baseUser.id,
						code: expect.stringMatching(/^hashed_/),
					}),
				]),
			});
			expect(redisService.del).toHaveBeenCalledWith(
				REDIS_KEYS.TWO_FACTOR_SETUP(baseUser.id),
			);
			expect(result).toBeInstanceOf(EnableTwoFactorResponseDto);
			expect(result.recoveryCodes).toHaveLength(10);
		});

		it('should throw ConflictException if 2FA is already enabled', async () => {
			prismaMock.user.findFirst.mockResolvedValue(enabledUser);

			await expect(
				service.enable(enabledUser.id, twoFactorCode, refreshToken),
			).rejects.toThrow(
				new ConflictException(ERROR_MESSAGES.TWO_FACTOR.ALREADY_ENABLED),
			);
		});

		it('should throw BadRequestException if setup secret is missing in Redis', async () => {
			prismaMock.user.findFirst.mockResolvedValue(baseUser);
			redisService.get.mockResolvedValue(null);

			await expect(
				service.enable(baseUser.id, twoFactorCode, refreshToken),
			).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.SECRET_MISMATCH),
			);
		});

		it('should throw BadRequestException if TOTP code is invalid', async () => {
			prismaMock.user.findFirst.mockResolvedValue(baseUser);
			redisService.get.mockResolvedValue(encryptedSecret);
			encryptionService.decrypt.mockReturnValue(decryptedSecret);
			jest.spyOn(TOTP.prototype, 'validate').mockReturnValue(null);

			await expect(
				service.enable(baseUser.id, twoFactorCode, refreshToken),
			).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE),
			);
		});
	});

	describe('validateCode', () => {
		it('should validate TOTP code and mark it as used in Redis', async () => {
			prismaMock.user.findFirst.mockResolvedValue(enabledUser);
			redisService.get.mockResolvedValue(null);
			encryptionService.decrypt.mockReturnValue(decryptedSecret);
			jest.spyOn(TOTP.prototype, 'validate').mockReturnValue(0);

			const result = await service.validateCode(enabledUser.id, twoFactorCode);

			expect(result).toBe(true);
			expect(redisService.set).toHaveBeenCalledWith(
				REDIS_KEYS.TWO_FACTOR_USED(enabledUser.id, twoFactorCode),
				'1',
				60,
			);
		});

		it('should return false if code was already used (replay attack protection)', async () => {
			prismaMock.user.findFirst.mockResolvedValue(enabledUser);
			redisService.get.mockResolvedValue('1');

			const result = await service.validateCode(enabledUser.id, twoFactorCode);

			expect(result).toBe(false);
			expect(encryptionService.decrypt).not.toHaveBeenCalled();
		});

		it('should throw BadRequestException if 2FA is not enabled', async () => {
			prismaMock.user.findFirst.mockResolvedValue(baseUser);

			await expect(
				service.validateCode(baseUser.id, twoFactorCode),
			).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED),
			);
		});

		it('should throw BadRequestException if TOTP code is invalid', async () => {
			prismaMock.user.findFirst.mockResolvedValue(enabledUser);
			redisService.get.mockResolvedValue(null);
			encryptionService.decrypt.mockReturnValue(decryptedSecret);
			jest.spyOn(TOTP.prototype, 'validate').mockReturnValue(null);

			await expect(
				service.validateCode(enabledUser.id, twoFactorCode),
			).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE),
			);
		});
	});

	describe('disable', () => {
		it('should disable 2FA, remove recovery codes, terminate other sessions and revoke sudo session', async () => {
			prismaMock.user.findFirst.mockResolvedValue(enabledUser);
			const sudoToken = 'sudo_raw_token';

			await service.disable(enabledUser.id, refreshToken, sudoToken);

			expect(prismaMock.user.update).toHaveBeenCalledWith({
				where: { id: enabledUser.id },
				data: {
					isTwoFactorEnabled: false,
					twoFactorSecret: null,
				},
			});
			expect(prismaMock.userRecoveryCode.deleteMany).toHaveBeenCalledWith({
				where: { userId: enabledUser.id },
			});
			expect(sessionService.deleteAllOtherSessions).toHaveBeenCalledWith(
				enabledUser.id,
				refreshToken,
				prismaMock,
			);
			expect(redisService.del).toHaveBeenCalledWith(
				REDIS_KEYS.SUDO_TOKEN(`hashed_${sudoToken}`),
			);
		});

		it('should throw BadRequestException if 2FA is not enabled', async () => {
			prismaMock.user.findFirst.mockResolvedValue(baseUser);

			await expect(service.disable(baseUser.id, refreshToken)).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED),
			);
		});
	});

	describe('validateRecoveryCode', () => {
		it('should return true and mark recovery code as used if valid', async () => {
			prismaMock.user.findFirst.mockResolvedValue(enabledUser);
			prismaMock.userRecoveryCode.updateMany.mockResolvedValue({ count: 1 });

			const result = await service.validateRecoveryCode(
				enabledUser.id,
				recoveryCode,
			);

			expect(hashToken).toHaveBeenCalledWith('ABCDEF12');
			expect(prismaMock.userRecoveryCode.updateMany).toHaveBeenCalledWith({
				where: {
					userId: enabledUser.id,
					code: 'hashed_ABCDEF12',
					usedAt: null,
				},
				data: {
					usedAt: expect.any(Date),
				},
			});
			expect(result).toBe(true);
		});

		it('should return false if recovery code is invalid or already used', async () => {
			prismaMock.user.findFirst.mockResolvedValue(enabledUser);
			prismaMock.userRecoveryCode.updateMany.mockResolvedValue({ count: 0 });

			const result = await service.validateRecoveryCode(
				enabledUser.id,
				recoveryCode,
			);

			expect(result).toBe(false);
		});

		it('should throw BadRequestException if 2FA is not enabled', async () => {
			prismaMock.user.findFirst.mockResolvedValue(baseUser);

			await expect(
				service.validateRecoveryCode(baseUser.id, recoveryCode),
			).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED),
			);
		});
	});

	describe('regenerateRecoveryCodes', () => {
		it('should regenerate recovery codes and return DTO', async () => {
			prismaMock.user.findFirst.mockResolvedValue(enabledUser);

			const result = await service.regenerateRecoveryCodes(enabledUser.id);

			expect(prismaMock.userRecoveryCode.deleteMany).toHaveBeenCalledWith({
				where: { userId: enabledUser.id },
			});
			expect(prismaMock.userRecoveryCode.createMany).toHaveBeenCalled();
			expect(result).toBeInstanceOf(RegenerateRecoveryCodesResponseDto);
			expect(result.recoveryCodes).toHaveLength(10);
		});

		it('should throw BadRequestException if 2FA is not enabled', async () => {
			prismaMock.user.findFirst.mockResolvedValue(baseUser);

			await expect(
				service.regenerateRecoveryCodes(baseUser.id),
			).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.NOT_ENABLED),
			);
		});
	});

	describe('getRemainingRecoveryCodesCount', () => {
		it('should return count of unused recovery codes', async () => {
			prismaMock.userRecoveryCode.count.mockResolvedValue(7);

			const result = await service.getRemainingRecoveryCodesCount(
				enabledUser.id,
			);

			expect(prismaMock.userRecoveryCode.count).toHaveBeenCalledWith({
				where: {
					userId: enabledUser.id,
					usedAt: null,
				},
			});
			expect(result).toBe(7);
		});
	});

	describe('createSudoSession & revokeSudoSession', () => {
		it('should create sudo session when code is valid', async () => {
			jest.spyOn(service, 'validateCode').mockResolvedValue(true);
			(generateRawToken as jest.Mock).mockReturnValue('raw_sudo_token');

			const result = await service.createSudoSession(
				enabledUser.id,
				twoFactorCode,
			);

			expect(redisService.set).toHaveBeenCalledWith(
				REDIS_KEYS.SUDO_TOKEN('hashed_raw_sudo_token'),
				enabledUser.id,
				900,
			);
			expect(result).toEqual({
				token: 'raw_sudo_token',
				ttlSeconds: 900,
			});
		});

		it('should throw BadRequestException if validateCode returns false', async () => {
			jest.spyOn(service, 'validateCode').mockResolvedValue(false);

			await expect(
				service.createSudoSession(enabledUser.id, twoFactorCode),
			).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE),
			);
		});

		it('should revoke sudo session if token is provided', async () => {
			await service.revokeSudoSession('raw_sudo_token');

			expect(redisService.del).toHaveBeenCalledWith(
				REDIS_KEYS.SUDO_TOKEN('hashed_raw_sudo_token'),
			);
		});

		it('should do nothing when revoking if token is undefined', async () => {
			await service.revokeSudoSession(undefined);

			expect(redisService.del).not.toHaveBeenCalled();
		});
	});

	describe('createMfaSession & verifyMfaSession', () => {
		const rawMfaToken = 'raw_mfa_token';
		const mfaRedisKey = REDIS_KEYS.MFA_TOKEN(`hashed_${rawMfaToken}`);

		it('should create MFA session in Redis', async () => {
			(generateRawToken as jest.Mock).mockReturnValue(rawMfaToken);

			const result = await service.createMfaSession(enabledUser.id);

			expect(redisService.set).toHaveBeenCalledWith(
				mfaRedisKey,
				JSON.stringify({ userId: enabledUser.id, attempts: 0 }),
				300,
			);
			expect(result).toEqual({
				token: rawMfaToken,
				ttlSeconds: 300,
			});
		});

		it('should verify MFA session using TOTP code and delete session key', async () => {
			redisService.get.mockResolvedValue(
				JSON.stringify({ userId: enabledUser.id, attempts: 0 }),
			);
			jest.spyOn(service, 'validateCode').mockResolvedValue(true);

			const userId = await service.verifyMfaSession(
				rawMfaToken,
				twoFactorCode,
				false,
			);

			expect(service.validateCode).toHaveBeenCalledWith(
				enabledUser.id,
				twoFactorCode,
			);
			expect(redisService.del).toHaveBeenCalledWith(mfaRedisKey);
			expect(userId).toBe(enabledUser.id);
		});

		it('should verify MFA session using recovery code when isRecovery is true', async () => {
			redisService.get.mockResolvedValue(
				JSON.stringify({ userId: enabledUser.id, attempts: 1 }),
			);
			jest.spyOn(service, 'validateRecoveryCode').mockResolvedValue(true);

			const userId = await service.verifyMfaSession(
				rawMfaToken,
				recoveryCode,
				true,
			);

			expect(service.validateRecoveryCode).toHaveBeenCalledWith(
				enabledUser.id,
				recoveryCode,
			);
			expect(redisService.del).toHaveBeenCalledWith(mfaRedisKey);
			expect(userId).toBe(enabledUser.id);
		});

		it('should throw UnauthorizedException if MFA session does not exist or expired', async () => {
			redisService.get.mockResolvedValue(null);

			await expect(
				service.verifyMfaSession(rawMfaToken, twoFactorCode),
			).rejects.toThrow(
				new UnauthorizedException(ERROR_MESSAGES.TWO_FACTOR.MFA_EXPIRED),
			);
		});

		it('should increment attempts and throw BadRequestException on invalid code (< 5 attempts)', async () => {
			redisService.get.mockResolvedValue(
				JSON.stringify({ userId: enabledUser.id, attempts: 2 }),
			);
			jest.spyOn(service, 'validateCode').mockResolvedValue(false);

			await expect(
				service.verifyMfaSession(rawMfaToken, twoFactorCode),
			).rejects.toThrow(
				new BadRequestException(ERROR_MESSAGES.TWO_FACTOR.INVALID_CODE),
			);

			expect(redisService.set).toHaveBeenCalledWith(
				mfaRedisKey,
				JSON.stringify({ userId: enabledUser.id, attempts: 3 }),
				300,
			);
		});

		it('should delete MFA session and throw UnauthorizedException on 5th failed attempt', async () => {
			redisService.get.mockResolvedValue(
				JSON.stringify({ userId: enabledUser.id, attempts: 4 }),
			);
			jest.spyOn(service, 'validateCode').mockResolvedValue(false);

			await expect(
				service.verifyMfaSession(rawMfaToken, twoFactorCode),
			).rejects.toThrow(
				new UnauthorizedException(ERROR_MESSAGES.TWO_FACTOR.MFA_EXPIRED),
			);

			expect(redisService.del).toHaveBeenCalledWith(mfaRedisKey);
			expect(redisService.set).not.toHaveBeenCalled();
		});
	});
});
