export const TWO_FACTOR_ERROR_MESSAGES = {
	INVALID_ENCRYPTED_PAYLOAD: 'Invalid encrypted payload format',
	FAILED_TO_DECRYPT_SECRET: 'Failed to decrypt secret',
	ALREADY_ENABLED: 'Two-factor authentication is already enabled for this user',
	SECRET_MISMATCH: 'The provided secret does not match the expected value',
	INVALID_CODE: 'The provided code is invalid or has expired',
	NOT_ENABLED: 'Two-factor authentication is not enabled for this user',
	SUDO_REQUIRED: 'Sudo authentication is required to perform this action',
	MFA_EXPIRED: 'The multi-factor authentication session has expired',
} as const;
