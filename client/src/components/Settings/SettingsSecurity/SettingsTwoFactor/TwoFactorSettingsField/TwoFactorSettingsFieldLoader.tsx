import { SkeletonLoader } from '@shared/ui';

interface TwoFactorSettingsFieldLoaderProps {
	height?: number;
}

export const TwoFactorSettingsFieldLoader = ({
	height = 62,
}: TwoFactorSettingsFieldLoaderProps) => (
	<SkeletonLoader width="100%" height={height} />
);
