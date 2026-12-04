import { SkeletonLoader } from '@shared/ui';

export const EnableTwoFactorQRLoader = () => (
	<>
		<SkeletonLoader width={256} height={256} />
		<SkeletonLoader width="100%" height={60} />
	</>
);
