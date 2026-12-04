'use client';

import { recoveryCodeLogin } from '@/api/twoFactor/recoveryCodeLogin.api';
import {
	Button,
	Modal,
	ModalBody,
	ModalContent,
	ModalHeader,
	ModalTrigger,
	Typography,
} from '@shared/ui';
import styles from './RecoveryCode.module.scss';
import { RecoveryCodeForm } from './RecoveryCodeForm/RecoveryCodeForm';

interface RecoveryCodeProps {
	onSuccess?: () => void;
}

export const RecoveryCode = ({ onSuccess }: RecoveryCodeProps) => {
	return (
		<div className={styles.recoveryCodes}>
			<Typography align="center" variant="body2" color="secondary">
				If you lost access to your authenticator app, you can use one of your
				recovery codes to log in. If you don't have any recovery codes, please
				contact support for assistance.
			</Typography>
			<Modal>
				<ModalTrigger asChild>
					<Button asChild variant="text" size="sm">
						Use a recovery code
					</Button>
				</ModalTrigger>
				<ModalContent>
					<ModalHeader>Use a Recovery Code</ModalHeader>
					<ModalBody>
						<RecoveryCodeForm
							mutationFn={recoveryCodeLogin}
							onSuccess={onSuccess}
						/>
					</ModalBody>
				</ModalContent>
			</Modal>
		</div>
	);
};
