'use client';

import { PRIVATE_PAGES } from '@/config/privatePages.config';
import { useAuth } from '@/hooks/useAuth.hook';
import Link from 'next/link';
import { SettingsSecurityField } from '../../SettingsSecurityField/SettingsSecurityField';
import { SettingsSecurityFieldLoader } from '../../SettingsSecurityField/SettingsSecurityFieldLoader';

export const SettingsTwoFactorField = () => {
	const { user, isLoading } = useAuth();

	if (!user) return null;
	if (isLoading) return <SettingsSecurityFieldLoader />;

	return (
		<SettingsSecurityField
			label="Two-Factor Authentication"
			buttonText={
				<Link href={PRIVATE_PAGES.SETTINGS.TWO_FACTOR}>
					{user.isTwoFactorEnabled ? 'Open 2FA settings' : 'Enable 2FA'}
				</Link>
			}
			btnAsChild={true}
		/>
	);
};
