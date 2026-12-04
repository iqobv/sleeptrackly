'use client';

import { changePassword, needOldPassword } from '@/api/auth/password.api';
import { useSudoMutation } from '@/components/TwoFactor/SudoModal/useSudoMutation.hook';
import { QUERY_KEYS } from '@/config/queryClient.config';
import { ChangePasswordDto } from '@/dto/auth/password.dto';
import { changePasswordSchema } from '@/schemas/auth/changePassword.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Field, Input, Loader } from '@shared/ui';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import styles from './ChangePasswordForm.module.scss';
import { CHANGE_PASSWORD_FIELD } from './changePasswordFields';

interface ChangePasswordFormProps {
	handleClose: () => void;
}

export const ChangePasswordForm = ({
	handleClose,
}: ChangePasswordFormProps) => {
	const router = useRouter();

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm({
		resolver: zodResolver(changePasswordSchema),
		defaultValues: {
			oldPassword: '',
			newPassword: '',
		},
	});

	const { data, isFetched, isLoading } = useQuery<boolean>({
		queryFn: needOldPassword,
		queryKey: QUERY_KEYS.auth.needOldPassword(),
		staleTime: 0,
	});

	const { mutate } = useSudoMutation({
		mutationFn: ({ oldPassword, newPassword }: ChangePasswordDto) =>
			changePassword({ oldPassword, newPassword }),
		onSuccess() {
			reset();
			toast.success('Password changed');
			router.refresh();
			handleClose();
		},
		onError(error) {
			if (isAxiosError(error) && error.response?.data?.message) {
				if (Array.isArray(error.response.data.message)) {
					error.response.data.message.forEach((msg: string) =>
						toast.error(msg),
					);
					return;
				}

				toast.error(error.response.data.message);
				return;
			}

			toast.error('Unexpected error occurred while changing password');
		},
	});

	const onSubmit = (data: ChangePasswordDto) => mutate(data);

	return (
		<form className={styles.form} onSubmit={handleSubmit(onSubmit)}>
			{isLoading && <Loader />}
			{isFetched && (
				<>
					{CHANGE_PASSWORD_FIELD.map((f) => {
						if (!data && f.name === 'oldPassword') return null;
						return (
							<Field
								key={f.name}
								error={errors[f.name]?.message}
								label={f.label}
							>
								<Input
									placeholder={f.placeholder}
									type={f.type}
									autoComplete={f.autoComplete}
									{...register(f.name)}
								/>
							</Field>
						);
					})}
				</>
			)}
			<Button type="submit" className={styles.button}>
				Change password
			</Button>
		</form>
	);
};
