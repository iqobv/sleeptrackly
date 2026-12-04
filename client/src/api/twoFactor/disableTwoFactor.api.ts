import { paths } from '@shared/types';
import { apiClient } from '../axios';

type DisableTwoFactorResponse =
	paths['/v1/2fa/disable']['post']['responses']['200']['content']['application/json'];

export const disableTwoFactor = async () =>
	(await apiClient.post<DisableTwoFactorResponse>('/v1/2fa/disable')).data;
