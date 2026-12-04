'use client';

import { Typography } from '@shared/ui';
import { QRCodeSVG } from 'qrcode.react';
import styles from '../EnableTwoFactor.module.scss';

interface EnableTwoFactorQRProps {
	otpUrl: string;
	secret: string;
}

export const EnableTwoFactorQR = ({
	otpUrl,
	secret,
}: EnableTwoFactorQRProps) => {
	return (
		<>
			<div className={styles.qrCodeContainer}>
				<QRCodeSVG
					level="L"
					value={otpUrl}
					size={256}
					marginSize={3}
					style={{
						borderRadius: 8,
					}}
				/>
			</div>
			<Typography>
				Open your authenticator app and scan the QR code above. If you cannot
				scan the QR code, you can manually enter the following code into your
				app: <strong>{secret}</strong>
			</Typography>
		</>
	);
};
