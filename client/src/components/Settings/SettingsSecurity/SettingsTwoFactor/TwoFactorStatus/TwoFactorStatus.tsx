'use client';

import { PRIVATE_PAGES } from '@/config/privatePages.config';
import { Button, Typography } from '@shared/ui';
import clsx from 'clsx';
import Link from 'next/link';
import { MdOutlineShield, MdOutlineWarningAmber } from 'react-icons/md';
import styles from './TwoFactorStatus.module.scss';

interface TwoFactorStatusProps {
	status: 'enabled' | 'disabled';
	showEnableButton?: boolean;
}

export const TwoFactorStatus = ({
	status,
	showEnableButton = false,
}: TwoFactorStatusProps) => {
	return (
		<div
			className={clsx(styles.status, {
				[styles.enabled]: status === 'enabled',
				[styles.disabled]: status === 'disabled',
			})}
		>
			{status === 'enabled' ? (
				<Typography className={styles.text} weight="semibold">
					<MdOutlineShield size={20} />
					2FA is enabled
				</Typography>
			) : (
				<Typography className={styles.text} weight="semibold">
					<MdOutlineWarningAmber size={20} /> 2FA is disabled
				</Typography>
			)}
			{showEnableButton && status === 'disabled' && (
				<Button asChild size="sm">
					<Link href={PRIVATE_PAGES.SETTINGS.TWO_FACTOR}>Enable 2FA</Link>
				</Button>
			)}
		</div>
	);
};
