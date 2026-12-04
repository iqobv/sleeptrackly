import { paths } from '@shared/types';
import { apiClient } from '../axios';

type CountRecoveryCodesResponse =
	paths['/v1/2fa/recovery-codes/count']['get']['responses']['200']['content']['application/json'];

export const countRecoveryCodes = async () =>
	(
		await apiClient.get<CountRecoveryCodesResponse>(
			'/v1/2fa/recovery-codes/count',
		)
	).data;
