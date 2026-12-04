import { SkeletonLoader } from '@shared/ui';
import styles from './SettingsSecurityField.module.scss'

export const SettingsSecurityFieldLoader = () => (
	<SkeletonLoader width="100%" className={styles.fieldLoader} />
);
