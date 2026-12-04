import { Grid, SkeletonLoader } from '@shared/ui';
import styles from './TwoFactorRecoveryCodesList.module.scss';

export const TwoFactorRecoveryCodesGridLoader = () => (
	<Grid as="ul" columns={2}>
		{Array.from({ length: 10 }).map((_, i) => (
			<SkeletonLoader height={18} width={90} key={i} />
		))}
	</Grid>
);

export const TwoFactorRecoveryCodesListLoader = () => (
	<div className={styles.container}>
		<TwoFactorRecoveryCodesGridLoader />
		<SkeletonLoader height={44} width={200} />
		<div className={styles.regenerateButton}>
			<SkeletonLoader height={24} width={200} />
		</div>
	</div>
);
