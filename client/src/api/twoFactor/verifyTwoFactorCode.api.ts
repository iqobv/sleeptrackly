import { TwoFactorCodeDto } from '@/dto/twoFactor/twoFactor.dto';
import { paths } from '@shared/types';
import { apiClient } from '../axios';

type VerifyTwoFactorCode =
	paths['/v1/2fa/sudo/verify']['post']['responses']['200']['content']['application/json'];

export const verifyTwoFactorCode = async (data: TwoFactorCodeDto) =>
	(await apiClient.post<VerifyTwoFactorCode>('/v1/2fa/sudo/verify', data)).data;
