import { TwoFactorCode } from '@/components/TwoFactor/TwoFactorCode/TwoFactorCode';
import { Metadata } from 'next';

export const metadata: Metadata = {
	title: 'Two-Factor Authentication',
	description: 'Two-Factor Authentication',
};

export default function TwoFactorPage() {
	return <TwoFactorCode />;
}
