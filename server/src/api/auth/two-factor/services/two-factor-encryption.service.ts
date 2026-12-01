import { EnvService } from '@infra/env/env.service';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import crypto from 'crypto';

@Injectable()
export class TwoFactorEncryptionService {
	private readonly algorithm = 'aes-256-gcm';
	private readonly key: Buffer;

	constructor(private readonly envService: EnvService) {
		const keyHex = this.envService.get('TWO_FACTOR_ENCRYPTION_KEY');
		this.key = Buffer.from(keyHex, 'hex');
	}

	public encrypt(plainText: string): string {
		const iv = crypto.randomBytes(12);
		const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);

		const encrypted = Buffer.concat([
			cipher.update(plainText, 'utf8'),
			cipher.final(),
		]);

		const authTag = cipher.getAuthTag();

		return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
	}

	public decrypt(encryptedPayload: string): string {
		const parts = encryptedPayload.split(':');

		if (parts.length !== 3) {
			throw new InternalServerErrorException(
				ERROR_MESSAGES.TWO_FACTOR.INVALID_ENCRYPTED_PAYLOAD,
			);
		}

		const [ivHex, authTagHex, encryptedHex] = parts;
		const iv = Buffer.from(ivHex, 'hex');
		const authTag = Buffer.from(authTagHex, 'hex');
		const encrypted = Buffer.from(encryptedHex, 'hex');

		const decipher = crypto.createDecipheriv(this.algorithm, this.key, iv);
		decipher.setAuthTag(authTag);

		try {
			const decrypted = Buffer.concat([
				decipher.update(encrypted),
				decipher.final(),
			]);

			return decrypted.toString('utf8');
		} catch {
			throw new InternalServerErrorException(
				ERROR_MESSAGES.TWO_FACTOR.FAILED_TO_DECRYPT_SECRET,
			);
		}
	}
}
