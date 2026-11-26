import { Notification } from '@/types/notification/notification.types';
import { NotificationType } from '@shared/types';
import { ComponentType } from 'react';
import { ChallengeAction } from './actions/ChallengeAction';
import { FriendshipAction } from './actions/FriendshipAction';
import { WeeklySummaryAction } from './actions/WeeklySummaryAction';

export interface NotificationActionProps {
	notification: Notification;
	onClose?: () => void;
}

export const NOTIFICATION_ACTIONS: Partial<
	Record<NotificationType, ComponentType<NotificationActionProps>>
> = {
	[NotificationType.CHALLENGE_FROZEN]: ChallengeAction,
	[NotificationType.CHALLENGE_EXPIRED]: ChallengeAction,
	[NotificationType.CHALLENGE_FAILED]: ChallengeAction,
	[NotificationType.CHALLENGE_COMPLETED]: ChallengeAction,
	[NotificationType.FRIEND_REQUEST]: FriendshipAction,
	[NotificationType.WEEKLY_SUMMARY]: WeeklySummaryAction,
};
