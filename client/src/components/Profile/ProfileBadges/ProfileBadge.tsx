'use client';

import { CDNImage } from '@/components/UI';
import { EquippedItems } from '@/types/item/equippedItems.types';
import clsx from 'clsx';
import { useState } from 'react';

interface ProfileBadgeProps {
	badge: EquippedItems;
}

export const ProfileBadge = ({ badge }: ProfileBadgeProps) => {
	const [loaded, setLoaded] = useState(false);

	return (
		<CDNImage
			path={badge.item.mediaUrl}
			width={32}
			height={32}
			alt="badge"
			className={clsx(!loaded && 'hidden')}
			onLoad={() => setLoaded(true)}
		/>
	);
};
