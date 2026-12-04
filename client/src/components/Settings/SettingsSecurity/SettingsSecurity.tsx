'use client';

import { ChangePassword } from './ChangePassword/ChangePassword';
import { SettingsDeleteAccount } from './SettingsDeleteAccount/SettingsDeleteAccount';
import styles from './SettingsSecurity.module.scss';
import { SettingsSessions } from './SettingsSessions/SettingsSessions';
import { SettingsTwoFactorField } from './SettingsTwoFactor/SettingsTwoFactorField/SettingsTwoFactorField';

export const SettingsSecurity = () => {
	return (
		<div className={styles.settingsSecurity}>
			<SettingsTwoFactorField />
			<SettingsSessions />
			<ChangePassword />
			<SettingsDeleteAccount />
		</div>
	);
};
