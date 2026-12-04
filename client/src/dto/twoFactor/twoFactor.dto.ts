import { recoveryCodeSchema } from '@/schemas/twoFactor/recoveryCode.schema';
import { TwoFactorCodeSchema } from '@/schemas/twoFactor/twoFactorCode.schema';
import { z } from 'zod';

export type TwoFactorCodeDto = z.infer<typeof TwoFactorCodeSchema>;
export type RecoveryCodeDto = z.infer<typeof recoveryCodeSchema>;
