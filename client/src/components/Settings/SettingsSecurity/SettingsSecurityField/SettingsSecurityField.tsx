'use client';

import { Button } from '@shared/ui';
import { SettingsField } from '../../SettingsField/SettingsField';
import styles from './SettingsSecurityField.module.scss';

interface SettingsSecurityFieldProps {
	label: string;
	isImportant?: boolean;
	buttonText?: React.ReactNode;
	action?: () => void;
	btnAsChild?: boolean;
}

export const SettingsSecurityField = ({
	label,
	isImportant,
	buttonText,
	action,
	btnAsChild = false,
}: SettingsSecurityFieldProps) => {
	return (
		<SettingsField label={label}>
			<Button
				onClick={action}
				variant="outlined"
				color={isImportant ? 'danger' : 'primary'}
				className={styles.button}
				asChild={btnAsChild}
			>
				{buttonText}
			</Button>
		</SettingsField>
	);
};
