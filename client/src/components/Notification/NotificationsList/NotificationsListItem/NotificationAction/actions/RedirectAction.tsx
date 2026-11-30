'use client';

import { NotificationsListItemRedirect } from '../../NotificationsListItemRedirect';
import { NotificationActionProps } from '../notificationActionMap';

export const RedirectAction = ({ notification }: NotificationActionProps) => {
	if (!notification.redirectUrl) return null;

	return (
		<NotificationsListItemRedirect href={notification.redirectUrl}>
			Open
		</NotificationsListItemRedirect>
	);
};
