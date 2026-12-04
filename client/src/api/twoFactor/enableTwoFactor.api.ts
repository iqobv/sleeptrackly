import { TwoFactorCodeDto } from '@/dto/twoFactor/twoFactor.dto';
import { paths } from '@shared/types';
import { apiClient } from '../axios';

type EnableTwoFactorResponse =
	paths['/v1/2fa/enable']['post']['responses']['200']['content']['application/json'];

export const enableTwoFactor = async (data: TwoFactorCodeDto) =>
	(await apiClient.post<EnableTwoFactorResponse>('/v1/2fa/enable', data)).data;
