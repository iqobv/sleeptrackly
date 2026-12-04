'use client';

import { MobileDirection } from '@/types/settings/settingsField.types';
import { Typography } from '@shared/ui';
import clsx from 'clsx';
import styles from './SettingsField.module.scss';

interface SettingsFieldProps {
	label: string | React.ReactNode;
	children?: React.ReactNode;
	mobileDirection?: MobileDirection;
	description?: string | React.ReactNode;
	className?: string;
	style?: React.CSSProperties;
}

export const SettingsField = ({
	label,
	children,
	description,
	mobileDirection = 'column',
	className,
	style,
}: SettingsFieldProps) => {
	return (
		<div
			className={clsx(styles.field, className)}
			style={
				{
					'--mobile-direction': mobileDirection,
					...style,
				} as React.CSSProperties
			}
		>
			<div className={styles.info}>
				<Typography className={styles.label} variant="h5">
					{label}
				</Typography>
				{description && (
					<Typography className={styles.description}>{description}</Typography>
				)}
			</div>
			{children && <>{children}</>}
		</div>
	);
};
