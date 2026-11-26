'use client';

import { WeeklySummary } from '@/components/WeeklySummary/WeeklySummary';
import { Button, DropdownItem, Modal, ModalTrigger } from '@shared/ui';
import { NotificationActionProps } from '../notificationActionMap';

export const WeeklySummaryAction = ({
	notification,
	onClose,
}: NotificationActionProps) => {
	if (!notification.weeklySleepSummaryId) return null;

	return (
		<DropdownItem asChild>
			<Modal>
				<ModalTrigger asChild>
					<Button
						fullWidth
						size="sm"
						variant="outlined"
						onClick={onClose}
						asChild
					>
						View Summary
					</Button>
				</ModalTrigger>
				<WeeklySummary id={notification.weeklySleepSummaryId} />
			</Modal>
		</DropdownItem>
	);
};
