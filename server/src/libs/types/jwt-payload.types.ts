import { UserRole } from '@generated/prisma/enums';

export interface JwtPayload {
	jti: string;
	id: string;
	email: string;
	role: UserRole;
	sessionId: string;
	createdAt: string;
	iat: number;
	exp: number;
}

export type JwtSignPayload = Omit<JwtPayload, 'iat' | 'exp'>;
