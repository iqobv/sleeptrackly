import 'server-only';

import { paths } from '@shared/types';
import apiServer from '../axios/axiosServer.api';

type RestoreAccountResponse =
	paths['/v1/auth/restore-account/restore']['post']['responses']['200']['content']['application/json'];

const endpoint = '/v1/auth/restore-account/restore';

export const restoreAccountServer = async (token: string) =>
	(
		await apiServer.post<RestoreAccountResponse>(
			endpoint,
			{},
			{
				params: { token },
			},
		)
	).data;
