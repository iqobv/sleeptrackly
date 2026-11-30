'use client';

import { PRIVATE_PAGES } from '@/config/privatePages.config';
import { NotificationsListItemRedirect } from '../../NotificationsListItemRedirect';
import { NotificationActionProps } from '../notificationActionMap';

export const ChallengeAction = ({ notification }: NotificationActionProps) => {
	if (!notification.challengeId) return null;

	return (
		<NotificationsListItemRedirect
			href={PRIVATE_PAGES.CHALLENGES.BY_ID(notification.challengeId!)}
		>
			View Challenge
		</NotificationsListItemRedirect>
	);
};
