'use client';

import { enableTwoFactor } from '@/api/twoFactor/enableTwoFactor.api';
import { TwoFactorCodeForm } from '@/components/TwoFactor/TwoFactorCodeForm/TwoFactorCodeForm';
import { QUERY_KEYS } from '@/config/queryClient.config';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';

interface EnableTwoFactorFormProps {
	onSuccess: (codes: string[]) => void;
}

export const EnableTwoFactorForm = ({
	onSuccess,
}: EnableTwoFactorFormProps) => {
	const queryClient = useQueryClient();

	return (
		<TwoFactorCodeForm
			mutationFn={enableTwoFactor}
			onSuccess={(data) => {
				toast.success('Two-factor authentication enabled successfully');
				queryClient.invalidateQueries({ queryKey: QUERY_KEYS.user.me() });

				if (data?.recoveryCodes) onSuccess(data.recoveryCodes);
			}}
			onError={() =>
				toast.error(
					'An error occurred while enabling two-factor authentication',
				)
			}
		/>
	);
};
