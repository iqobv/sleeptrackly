'use client';

import { generateTwoFactor } from '@/api/twoFactor/generateTwoFactor.api';
import {
	Button,
	Modal,
	ModalBody,
	ModalContent,
	ModalHeader,
	ModalTrigger,
} from '@shared/ui';
import { useMutation } from '@tanstack/react-query';
import { Dispatch, SetStateAction, useState } from 'react';
import { RecoveryCodesTab } from '../TwoFactorRecoveryCodes/tabs/RecoveryCodesTab';
import { TwoFactorSettingsField } from '../TwoFactorSettingsField/TwoFactorSettingsField';
import { TwoFactorStatus } from '../TwoFactorStatus/TwoFactorStatus';
import styles from './EnableTwoFactor.module.scss';
import { EnableTwoFactorForm } from './EnableTwoFactorForm';
import { EnableTwoFactorQR } from './EnableTwoFactorQR/EnableTwoFactorQR';
import { EnableTwoFactorQRLoader } from './EnableTwoFactorQR/EnableTwoFactorQRLoader';

type ModalTab = 'qr' | 'code' | 'recoveryCodes';

interface EnableTwoFactorProps {
	open: boolean;
	onOpenChange: Dispatch<SetStateAction<boolean>>;
}

export const EnableTwoFactor = ({
	open,
	onOpenChange,
}: EnableTwoFactorProps) => {
	const [modalTab, setModalTab] = useState<ModalTab>('qr');
	const [codes, setCodes] = useState<string[] | undefined>(undefined);

	const {
		mutate: generateTwoFactorSecret,
		isPending,
		data,
	} = useMutation({
		mutationFn: generateTwoFactor,
	});

	const handleOpenModal = () => generateTwoFactorSecret();

	const handleSwitchTab = () =>
		setModalTab((prevTab) => (prevTab === 'qr' ? 'code' : 'qr'));

	const handleOpenChange = (isOpen: boolean) => {
		onOpenChange(isOpen);

		if (!isOpen) {
			setModalTab('qr');
			setCodes(undefined);
		}
	};

	const onSuccess = (recoveryCodes: string[]) => {
		setCodes(recoveryCodes);
		setModalTab('recoveryCodes');
	};

	return (
		<TwoFactorSettingsField
			title={
				<>
					Two-Factor authentication is off <TwoFactorStatus status="disabled" />
				</>
			}
			chidlen={
				<Modal open={open} onOpenChange={handleOpenChange}>
					<ModalTrigger asChild>
						<Button onClick={handleOpenModal}>Enable 2FA</Button>
					</ModalTrigger>
					<ModalContent className={styles.modalContent}>
						<ModalHeader>Setup Two-Factor Authentication</ModalHeader>
						<ModalBody className={styles.body}>
							{modalTab === 'qr' && (
								<>
									{isPending && <EnableTwoFactorQRLoader />}
									{data && (
										<EnableTwoFactorQR
											otpUrl={data.otpUrl}
											secret={data.secret}
										/>
									)}
								</>
							)}
							{modalTab === 'code' && (
								<EnableTwoFactorForm onSuccess={onSuccess} />
							)}
							{modalTab === 'recoveryCodes' && codes && (
								<RecoveryCodesTab codes={codes} isPending={false} />
							)}
							{modalTab !== 'recoveryCodes' ? (
								<Button
									onClick={handleSwitchTab}
									disabled={isPending}
									color={modalTab === 'qr' ? 'primary' : 'secondary'}
								>
									{modalTab === 'qr' ? 'Enter Code' : 'Show QR Code'}
								</Button>
							) : (
								<Button onClick={() => handleOpenChange(false)}>Done</Button>
							)}
						</ModalBody>
					</ModalContent>
				</Modal>
			}
		/>
	);
};
