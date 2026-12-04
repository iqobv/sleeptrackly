'use client';

import { Typography } from '@shared/ui';
import { TwoFactorRecoveryCodesList } from '../TwoFactorRecoveryCodesList/TwoFactorRecoveryCodesList';
import { TwoFactorRecoveryCodesListLoader } from '../TwoFactorRecoveryCodesList/TwoFactorRecoveryCodesListLoader';

interface RecoveryCodesTabProps {
	codes?: string[];
	isPending: boolean;
}

export const RecoveryCodesTab = ({
	isPending,
	codes,
}: RecoveryCodesTabProps) => {
	if (!codes) return null;

	return (
		<>
			<Typography variant="body1" weight="semibold">
				Here are your new recovery codes. Please save them in a secure place.
				Each code can only be used once. After closing this modal, you will not
				be able to view these codes again.
			</Typography>

			{isPending ? (
				<TwoFactorRecoveryCodesListLoader />
			) : (
				<TwoFactorRecoveryCodesList recoverCodes={codes} />
			)}
		</>
	);
};
