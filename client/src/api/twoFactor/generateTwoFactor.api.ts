import { paths } from '@shared/types';
import { apiClient } from '../axios';

type GenerateTwoFactorResponse =
	paths['/v1/2fa/generate']['post']['responses']['200']['content']['application/json'];

export const generateTwoFactor = async () =>
	(await apiClient.post<GenerateTwoFactorResponse>('/v1/2fa/generate')).data;
