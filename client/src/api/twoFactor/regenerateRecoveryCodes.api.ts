import { paths } from '@shared/types';
import { apiClient } from '../axios';

type RegenerateTwoFactorResponse =
	paths['/v1/2fa/recovery-codes/regenerate']['post']['responses']['200']['content']['application/json'];

export const regenerateTwoFactor = async () =>
	(
		await apiClient.post<RegenerateTwoFactorResponse>(
			'/v1/2fa/recovery-codes/regenerate',
		)
	).data;
