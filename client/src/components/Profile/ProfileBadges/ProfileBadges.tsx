'use client';

import { EquippedItems } from '@/types/item/equippedItems.types';
import { ProfileBadge } from './ProfileBadge';
import styles from './ProfileBadges.module.scss';

interface ProfileBadgesProps {
	badges: EquippedItems[];
}

export const ProfileBadges = ({ badges }: ProfileBadgesProps) => {
	return (
		<div className={styles.badges}>
			{badges.map((badge) => (
				<ProfileBadge key={badge.id} badge={badge} />
			))}
		</div>
	);
};
