export const PRIVATE_PAGES = {
	TIMER: '/timer',
	CHALLENGES_BASE: '/challenges',
	CHALLENGES: {
		ALL: '/challenges',
		BY_ID: (id: string) => `/challenges/${id}`,
	},
	DASHBOARD: '/dashboard',
	SETTINGS_BASE: '/settings',
	SETTINGS: {
		MAIN: '/settings',
		SECURITY: '/settings/security',
		TWO_FACTOR: '/settings/security/2fa',
		SESSIONS: '/settings/security/sessions',
		NOTIFICATIONS: '/settings/notifications',
		PRIVACY: '/settings/privacy',
	},
	FRIENDS_BASE: '/friends',
	FRIENDS: {
		ALL: '/friends',
		REQUESTS: '/friends/pending',
	},
	INVENTORY: '/inventory',
	SHOP_BASE: '/shop',
	SHOP: {
		FEATURED: '/shop',
		CATALOG: '/shop/catalog',
	},
	PROMO: '/promo',
	ACHIEVEMENTS: '/achievements',
	PROFILE: (username: string) => `/u/${username}`,
} as const;
