'use client';

import { RedirectAction } from './actions/RedirectAction';
import {
	NOTIFICATION_ACTIONS,
	NotificationActionProps,
} from './notificationActionMap';

export const NotificationAction = ({
	notification,
	onClose,
}: NotificationActionProps) => {
	const ActionComponent = NOTIFICATION_ACTIONS[notification.type];

	if (notification.redirectUrl)
		return <RedirectAction notification={notification} />;

	if (ActionComponent)
		return <ActionComponent notification={notification} onClose={onClose} />;

	return null;
};
