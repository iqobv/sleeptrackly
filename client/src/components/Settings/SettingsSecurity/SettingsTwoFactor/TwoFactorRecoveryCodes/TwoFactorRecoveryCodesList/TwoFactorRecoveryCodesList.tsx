'use client';

import { Button, Grid, GridItem } from '@shared/ui';
import styles from './TwoFactorRecoveryCodesList.module.scss';

interface TwoFactorRecoveryCodesListProps {
	recoverCodes: string[];
}

export const TwoFactorRecoveryCodesList = ({
	recoverCodes,
}: TwoFactorRecoveryCodesListProps) => {
	const handleDownload = () => {
		const element = document.createElement('a');

		const file = new Blob([recoverCodes.join('\n')], {
			type: 'text/plain',
		});

		const url = URL.createObjectURL(file);

		element.href = url;
		element.download = 'sleeptrackly-recovery-codes.txt';
		document.body.appendChild(element);

		element.click();

		document.body.removeChild(element);
		URL.revokeObjectURL(url);
	};

	return (
		<div className={styles.container}>
			<Grid as="ul" gap={10} className={styles.grid} oneColumnOnMobile={false}>
				{recoverCodes.map((code, i) => (
					<GridItem key={i} className={styles.item} as="li">
						{code}
					</GridItem>
				))}
			</Grid>
			<Button onClick={handleDownload}>Download Recovery Codes</Button>
		</div>
	);
};
