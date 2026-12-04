import { TwoFactorCodeDto } from '@/dto/twoFactor/twoFactor.dto';
import { paths } from '@shared/types';
import { apiClient } from '../axios';

type TwoFactorLoginResponse =
	paths['/v1/auth/2fa/login']['post']['responses']['200']['content']['application/json'];

export const twoFactorLogin = async (data: TwoFactorCodeDto) =>
	(await apiClient.post<TwoFactorLoginResponse>('/v1/auth/2fa/login', data))
		.data;
