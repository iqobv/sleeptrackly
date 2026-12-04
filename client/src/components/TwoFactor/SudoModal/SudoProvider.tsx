'use client';

import { verifyTwoFactorCode } from '@/api/twoFactor/verifyTwoFactorCode.api';
import { TwoFactorCodeForm } from '@/components/TwoFactor/TwoFactorCodeForm/TwoFactorCodeForm';
import { Modal, ModalBody, ModalContent, ModalHeader } from '@shared/ui';
import {
	createContext,
	useContext,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import { toast } from 'react-toastify';
import styles from './SudoModal.module.scss';

interface SudoContextValue {
	requestSudo: (onSuccess: () => void) => void;
}

const SudoContext = createContext<SudoContextValue | null>(null);

export const SudoProvider = ({ children }: { children: ReactNode }) => {
	const [isOpen, setIsOpen] = useState(false);
	const onSuccessRef = useRef<(() => void) | null>(null);

	const requestSudo = (onSuccess: () => void) => {
		onSuccessRef.current = onSuccess;
		setIsOpen(true);
	};

	const handleSuccess = () => {
		setIsOpen(false);
		onSuccessRef.current?.();
		onSuccessRef.current = null;
	};

	const handleOpenChange = (open: boolean) => {
		setIsOpen(open);

		if (!open) onSuccessRef.current = null;
	};

	return (
		<SudoContext.Provider value={{ requestSudo }}>
			{children}
			<Modal open={isOpen} onOpenChange={handleOpenChange}>
				<ModalContent className={styles.modalContent}>
					<ModalHeader>Verify Two-Factor Authentication</ModalHeader>
					<ModalBody>
						<TwoFactorCodeForm
							mutationFn={verifyTwoFactorCode}
							onSuccess={handleSuccess}
							onError={() => toast.error('Invalid verification code')}
						/>
					</ModalBody>
				</ModalContent>
			</Modal>
		</SudoContext.Provider>
	);
};

export const useSudo = () => {
	const ctx = useContext(SudoContext);

	if (!ctx) throw new Error('useSudo must be used within SudoProvider');

	return ctx;
};
