'use client';

import { twoFactorLogin } from '@/api/twoFactor/twoFactorLogin.api';
import { useHandleLogin } from '@/hooks/useHandleLogin.hook';
import { SectionHeader } from '@shared/ui';
import clsx from 'clsx';
import { RecoveryCode } from '../RecoveryCode/RecoveryCode';
import { TwoFactorCodeForm } from '../TwoFactorCodeForm/TwoFactorCodeForm';
import styles from './TwoFactorCode.module.scss';

export const TwoFactorCode = () => {
	const handleLogin = useHandleLogin();

	return (
		<div className={clsx(styles.twoFactorCode, 'container')}>
			<SectionHeader
				textAlign="center"
				title="Two-Factor Authentication"
				titleProps={{
					variant: 'h2',
					as: 'h1',
				}}
				description="You have Two-Factor Authentication enabled on your account. Please enter the code from your authenticator app to continue."
			/>
			<TwoFactorCodeForm mutationFn={twoFactorLogin} onSuccess={handleLogin} />
			<RecoveryCode onSuccess={handleLogin} />
		</div>
	);
};
