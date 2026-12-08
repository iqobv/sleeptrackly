export const REDIS_KEYS = {
	TWO_FACTOR_SETUP: (userId: string) => `2fa_setup:${userId}`,
	TWO_FACTOR_USED: (userId: string, code: string) =>
		`2fa:used:${userId}:${code}`,
	SUDO_TOKEN: (hashedToken: string) => `sudo:${hashedToken}`,
	MFA_TOKEN: (hashedToken: string) => `mfa:${hashedToken}`,
	JWT_BLACKLIST: (jti: string) => `blacklist:jwt:${jti}`,
	SESSION_BLACKLIST: (sessionId: string) => `blacklist:session:${sessionId}`,
};
