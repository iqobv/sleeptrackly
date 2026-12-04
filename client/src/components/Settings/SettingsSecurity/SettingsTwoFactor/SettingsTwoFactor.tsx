'use client';

import { useAuth } from '@/hooks/useAuth.hook';
import { SectionHeader } from '@shared/ui';
import { useState } from 'react';
import { DisableTwoFactor } from './DisableTwoFactor/DisableTwoFactor';
import { EnableTwoFactor } from './EnableTwoFactor/EnableTwoFactor';
import styles from './SettingsTwoFactor.module.scss';
import { SettingsTwoFactorContentLoader } from './SettingsTwoFactorLoader';
import { TwoFactorRecoveryCodes } from './TwoFactorRecoveryCodes/TwoFactorRecoveryCodes';

export const SettingsTwoFactor = () => {
	const { user, isLoading } = useAuth();

	const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);

	if (!user) return null;

	const showEnableFlow = !user.isTwoFactorEnabled || isSetupModalOpen;

	return (
		<div className={styles.settingsTwoFactor}>
			<SectionHeader
				title="Two-Factor Authentication"
				description="Two-Factor Authentication (2FA) adds an extra layer of security to your account by requiring a second form of verification in addition to your password. This helps protect your account from unauthorized access, even if your password is compromised."
				titleProps={{
					variant: 'h2',
					className: styles.title,
				}}
			/>
			{isLoading ? (
				<SettingsTwoFactorContentLoader />
			) : (
				<>
					{showEnableFlow ? (
						<EnableTwoFactor
							open={isSetupModalOpen}
							onOpenChange={setIsSetupModalOpen}
						/>
					) : (
						<>
							<DisableTwoFactor />
							<TwoFactorRecoveryCodes />
						</>
					)}
				</>
			)}
		</div>
	);
};
