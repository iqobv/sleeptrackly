import { SectionHeaderLoader } from '@shared/ui';
import { DisableTwoFactorLoader } from './DisableTwoFactor/DisableTwoFactorLoader';
import styles from './SettingsTwoFactor.module.scss';
import { TwoFactorRecoveryCodesLoader } from './TwoFactorRecoveryCodes/TwoFactorRecoveryCodesLoader';

export const SettingsTwoFactorContentLoader = () => (
	<>
		<DisableTwoFactorLoader />
		<TwoFactorRecoveryCodesLoader />
	</>
);

export const SettingsTwoFactorLoader = () => (
	<div className={styles.settingsTwoFactor}>
		<SectionHeaderLoader
			titleWidth={150}
			titleHeight={38}
			hasDescription
			descriptionWidth={'100%'}
			descriptionHeight={50}
		/>
		<SettingsTwoFactorContentLoader />
	</div>
);
