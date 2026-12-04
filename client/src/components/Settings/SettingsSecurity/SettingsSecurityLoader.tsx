import styles from './SettingsSecurity.module.scss';
import { SettingsSecurityFieldLoader } from './SettingsSecurityField/SettingsSecurityFieldLoader';

const cards = Array.from({ length: 4 }, (_, i) => i);

export const SettingsSecurityLoader = () => (
	<div className={styles.settingsSecurity}>
		{cards.map((_, i) => (
			<SettingsSecurityFieldLoader key={i} />
		))}
	</div>
);
