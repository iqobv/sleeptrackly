'use client';

import { disableTwoFactor } from '@/api/twoFactor/disableTwoFactor.api';
import { useSudoMutation } from '@/components/TwoFactor/SudoModal/useSudoMutation.hook';
import { QUERY_KEYS } from '@/config/queryClient.config';
import {
	Button,
	Modal,
	ModalBody,
	ModalClose,
	ModalContent,
	ModalFooter,
	ModalHeader,
	ModalTrigger,
	Typography,
} from '@shared/ui';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { toast } from 'react-toastify';
import { TwoFactorSettingsField } from '../TwoFactorSettingsField/TwoFactorSettingsField';
import { TwoFactorStatus } from '../TwoFactorStatus/TwoFactorStatus';
import styles from './DisableTwoFactor.module.scss';

export const DisableTwoFactor = () => {
	const queryClient = useQueryClient();

	const { mutate, isPending } = useSudoMutation({
		mutationFn: disableTwoFactor,
		onSuccess: () => {
			toast.success(
				'Two-Factor Authentication has been disabled successfully.',
			);
			queryClient.invalidateQueries({ queryKey: QUERY_KEYS.user.base });
		},
		onError: (e) => {
			if (isAxiosError(e)) {
				if (e.response?.data?.code === 'TWO_FACTOR_SUDO_REQUIRED') return;

				if (e.response?.data?.message) {
					toast.error(e.response.data.message);
					return;
				}

				return;
			}

			toast.error(
				'Unexpected error occurred while disabling Two-Factor Authentication',
			);
		},
	});

	return (
		<TwoFactorSettingsField
			title={
				<>
					Two-Factor authentication is on <TwoFactorStatus status="enabled" />
				</>
			}
			chidlen={
				<Modal>
					<ModalTrigger asChild>
						<Button color="danger" variant="contained" size="sm">
							Disable
						</Button>
					</ModalTrigger>
					<ModalContent>
						<ModalHeader>Disable Two-Factor Authentication</ModalHeader>
						<ModalBody>
							<Typography>
								Are you sure you want to disable Two-Factor Authentication? This
								action cannot be undone, and you will lose the added security
								for your account.
							</Typography>
						</ModalBody>
						<ModalFooter className={styles.footer}>
							<ModalClose asChild>
								<Button color="secondary">Cancel</Button>
							</ModalClose>
							<Button
								color="danger"
								onClick={() => mutate()}
								loading={isPending}
							>
								Disable
							</Button>
						</ModalFooter>
					</ModalContent>
				</Modal>
			}
		/>
	);
};
