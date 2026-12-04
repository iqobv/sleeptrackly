import { Prisma } from '@generated/prisma/client';

export const userSelect = {
	id: true,
	email: true,
	username: true,
	role: true,
	emailVerified: true,
	timezone: true,
	isTwoFactorEnabled: true,
	createdAt: true,
	updatedAt: true,
	deletedAt: true,
	avatar: {
		select: {
			url: true,
			isDefault: true,
		},
	},
	coins: {
		select: {
			amount: true,
		},
	},
	userPrivacySettings: {
		select: {
			acceptFriendRequests: true,
			achievementsVisibility: true,
			profileVisibility: true,
			showActivity: true,
			statisticsVisibility: true,
		},
	},
	userStats: {
		select: {
			challengeRestores: true,
			challengeRestoresResetAt: true,
			streakRestores: true,
			streakRestoresResetAt: true,
			currentStreakId: true,
			updatedAt: true,
			activeStreak: true,
		},
	},
} satisfies Prisma.UserSelect;
