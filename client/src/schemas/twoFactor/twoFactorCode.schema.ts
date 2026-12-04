import { z } from 'zod';

export const TwoFactorCodeSchema = z.object({
	code: z
		.string()
		.min(6, 'Code must be at least 6 characters long')
		.max(6, 'Code must be at most 6 characters long'),
});
