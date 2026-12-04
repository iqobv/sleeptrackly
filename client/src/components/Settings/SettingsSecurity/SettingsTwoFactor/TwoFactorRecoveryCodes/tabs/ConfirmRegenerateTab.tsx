'use client';

import { Button, ModalClose, Typography } from '@shared/ui';
import styles from '../TwoFactorRecoveryCodes.module.scss';

interface ConfirmRegenerateTabProps {
	onConfirm: () => void;
	isPending: boolean;
}

export const ConfirmRegenerateTab = ({
	isPending,
	onConfirm,
}: ConfirmRegenerateTabProps) => {
	return (
		<>
			<Typography>
				Are you sure you want to regenerate your recovery codes? This will
				invalidate your current recovery codes. You will need to save the new
				codes in a secure place.
			</Typography>
			<div className={styles.confirmButtons}>
				<Button onClick={onConfirm} disabled={isPending} fullWidth>
					Continue to Regenerate Codes
				</Button>
				<ModalClose asChild>
					<Button color="secondary" fullWidth>
						Cancel
					</Button>
				</ModalClose>
			</div>
		</>
	);
};
