import { SettingsTwoFactor } from '@/components/Settings/SettingsSecurity/SettingsTwoFactor/SettingsTwoFactor';
import { Metadata } from 'next';

export const metadata: Metadata = {
	title: 'Two-Factor Settings',
	description: 'Two-Factor Settings',
};

export default function TwoFactorPage() {
	return <SettingsTwoFactor />;
}
