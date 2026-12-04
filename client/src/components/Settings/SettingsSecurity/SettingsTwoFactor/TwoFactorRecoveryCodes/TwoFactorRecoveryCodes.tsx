'use client';

import { countRecoveryCodes } from '@/api/twoFactor/countRecoveryCodes.api';
import { regenerateTwoFactor } from '@/api/twoFactor/regenerateRecoveryCodes.api';
import { useSudoMutation } from '@/components/TwoFactor/SudoModal/useSudoMutation.hook';
import { QUERY_KEYS } from '@/config/queryClient.config';
import {
	Button,
	Modal,
	ModalBody,
	ModalContent,
	ModalFooter,
	ModalHeader,
	ModalTrigger,
} from '@shared/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { toast } from 'react-toastify';
import { TwoFactorSettingsField } from '../TwoFactorSettingsField/TwoFactorSettingsField';
import styles from './TwoFactorRecoveryCodes.module.scss';
import { ConfirmRegenerateTab } from './tabs/ConfirmRegenerateTab';
import { RecoveryCodesTab } from './tabs/RecoveryCodesTab';

type ModalTab = 'confirm' | 'codes';

const MODAL_TITLES: Record<ModalTab, string> = {
	confirm: 'Regenerate Recovery Codes',
	codes: 'Your Recovery Codes',
};

export const TwoFactorRecoveryCodes = () => {
	const queryClient = useQueryClient();

	const [modalTab, setModalTab] = useState<ModalTab>('confirm');
	const [open, setOpen] = useState(false);

	const { data: recoveryCodesCount } = useQuery({
		queryKey: QUERY_KEYS.twoFactor.countRecoveryCodes(),
		queryFn: countRecoveryCodes,
	});

	const { mutate, data, isPending, reset } = useSudoMutation({
		mutationFn: regenerateTwoFactor,
		onSuccess: () => {
			setModalTab('codes');
			queryClient.invalidateQueries({
				queryKey: QUERY_KEYS.twoFactor.countRecoveryCodes(),
			});
		},
		onError: (e) => {
			if (
				isAxiosError(e) &&
				e.response?.data?.code === 'TWO_FACTOR_SUDO_REQUIRED'
			)
				return;

			toast.error(
				'Unexpected error occurred while regenerating recovery codes',
			);

			if (!data) setModalTab('confirm');
		},
	});

	const handleRegenerateCodes = () => {
		setModalTab('codes');
		mutate();
	};

	const handleOpenChange = (isOpen: boolean) => {
		setOpen(isOpen);

		if (!isOpen) {
			setModalTab('confirm');
			reset();
		}
	};

	return (
		<TwoFactorSettingsField
			title={
				<>
					Recovery Codes
					{recoveryCodesCount && ` (remaining ${recoveryCodesCount.count})`}
				</>
			}
			description="Recovery codes are one-time use codes that can be used to access your account if you lose access to your two-factor authentication method. You should store them in a safe place."
			chidlen={
				<Modal onOpenChange={handleOpenChange} open={open}>
					<ModalTrigger asChild>
						<Button>Regenerate Recovery Codes</Button>
					</ModalTrigger>
					<ModalContent className={styles.modalContent}>
						<ModalHeader>{MODAL_TITLES[modalTab]}</ModalHeader>
						<ModalBody className={styles.modalBody}>
							{modalTab === 'confirm' && (
								<ConfirmRegenerateTab
									isPending={isPending}
									onConfirm={handleRegenerateCodes}
								/>
							)}
							{modalTab === 'codes' && (
								<RecoveryCodesTab
									codes={data?.recoveryCodes}
									isPending={isPending}
								/>
							)}
						</ModalBody>
						{modalTab === 'codes' && (
							<ModalFooter className={styles.regenerateButton}>
								<Button
									size="sm"
									color="secondary"
									onClick={handleRegenerateCodes}
									disabled={isPending}
								>
									Regenerate Recovery Codes
								</Button>
							</ModalFooter>
						)}
					</ModalContent>
				</Modal>
			}
		/>
	);
};
