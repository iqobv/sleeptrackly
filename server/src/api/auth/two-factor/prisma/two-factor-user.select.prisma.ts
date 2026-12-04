import { Prisma } from '@generated/prisma/client';

export const twoFactorUserSelect = {
	id: true,
	email: true,
	isTwoFactorEnabled: true,
	twoFactorSecret: true,
} satisfies Prisma.UserSelect;

export type TwoFactorUser = Prisma.UserGetPayload<{
	select: typeof twoFactorUserSelect;
}>;
