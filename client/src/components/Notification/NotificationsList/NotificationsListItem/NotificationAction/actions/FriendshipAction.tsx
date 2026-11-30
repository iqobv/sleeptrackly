'use client';

import { PRIVATE_PAGES } from '@/config/privatePages.config';
import { NotificationsListItemRedirect } from '../../NotificationsListItemRedirect';
import { NotificationActionProps } from '../notificationActionMap';

export const FriendshipAction = ({ notification }: NotificationActionProps) => {
	if (!notification.friendshipId) return null;

	return (
		<NotificationsListItemRedirect href={PRIVATE_PAGES.FRIENDS.REQUESTS}>
			View Requests
		</NotificationsListItemRedirect>
	);
};
