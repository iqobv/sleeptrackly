import { RecoveryCodeDto } from '@/dto/twoFactor/twoFactor.dto';
import { paths } from '@shared/types';
import { apiClient } from '../axios';

type RecoveryCodeLoginResponse =
	paths['/v1/auth/2fa/login/recovery']['post']['responses']['200']['content']['application/json'];

export const recoveryCodeLogin = async (data: RecoveryCodeDto) =>
	(
		await apiClient.post<RecoveryCodeLoginResponse>(
			'/v1/auth/2fa/login/recovery',
			data,
		)
	).data;
