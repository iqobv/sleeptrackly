'use client';

import { Notification } from '@/types/notification/notification.types';
import { Divider } from '@shared/ui';
import { appDayjs } from '@shared/utils';
import clsx from 'clsx';
import { NotificationAction } from './NotificationAction/NotificationAction';
import styles from './NotificationsListItem.module.scss';
import { getNotificationText } from './notificationMessages';

interface NotificationsListItemProps {
	notification: Notification;
	withDivider?: boolean;
	onClose?: () => void;
}

export const NotificationsListItem = ({
	notification,
	withDivider,
	onClose,
}: NotificationsListItemProps) => {
	const isUnread = !notification.isRead;

	const { title, body } = getNotificationText(notification);

	return (
		<>
			<div
				id={notification.id}
				className={clsx(styles.item, isUnread && styles.unread)}
			>
				<div className={styles.content}>
					<p className={styles.title}>{title}</p>
					{body && <p className={styles.body}>{body}</p>}
				</div>
				<NotificationAction notification={notification} onClose={onClose} />
				<div className={styles.date}>
					{appDayjs(notification.createdAt).fromNow()}
				</div>
			</div>
			{withDivider && <Divider />}
		</>
	);
};
