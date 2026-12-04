'use client';

import { SettingsField } from '@/components/Settings/SettingsField/SettingsField';

interface TwoFactorSettingsFieldProps {
	title: React.ReactNode;
	description?: React.ReactNode;
	chidlen: React.ReactNode;
}

export const TwoFactorSettingsField = ({
	title,
	description,
	chidlen,
}: TwoFactorSettingsFieldProps) => {
	return (
		<SettingsField label={title} description={description}>
			{chidlen}
		</SettingsField>
	);
};
