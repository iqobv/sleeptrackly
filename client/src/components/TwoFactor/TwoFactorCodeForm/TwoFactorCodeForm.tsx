'use client';

import { TwoFactorCodeDto } from '@/dto/twoFactor/twoFactor.dto';
import { TwoFactorCodeSchema } from '@/schemas/twoFactor/twoFactorCode.schema';
import {
	Form,
	FormActions,
	FormAutoSubmit,
	FormField,
	FormSubmit,
} from '@shared/form';
import { OtpInput } from '@shared/ui';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import styles from './TwoFactorCodeForm.module.scss';

interface TwoFactorCodeFormProps<T> {
	mutationFn: (data: TwoFactorCodeDto) => Promise<T>;
	onSuccess?: (data?: T) => void;
	onError?: (error: unknown) => void;
}

export const TwoFactorCodeForm = <T,>({
	mutationFn,
	onSuccess,
	onError,
}: TwoFactorCodeFormProps<T>) => {
	const otpRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		const frame = requestAnimationFrame(() => otpRef.current?.focus());
		return () => cancelAnimationFrame(frame);
	}, []);

	const { mutate, isPending } = useMutation({
		mutationFn: (data: TwoFactorCodeDto) => mutationFn(data),
		onSuccess: (data) => onSuccess?.(data),
		onError: (e) => {
			if (isAxiosError(e) && e.response?.data?.message) {
				toast.error(e.response.data.message);
				return;
			}

			onError?.(e);
		},
	});

	return (
		<Form<TwoFactorCodeDto>
			schema={TwoFactorCodeSchema}
			onSubmit={(data) => mutate(data)}
		>
			<FormAutoSubmit<TwoFactorCodeDto>
				when={(values) => values.code?.length === 6}
				disabled={isPending}
				delay={300}
			/>
			<FormField<TwoFactorCodeDto>
				name="code"
				label="Enter the code from your authenticator app"
				required
			>
				<OtpInput
					className={styles.slot}
					ref={otpRef}
					length={6}
					disabled={isPending}
				/>
			</FormField>
			<FormActions justifyContent="center">
				<FormSubmit disabled={isPending}>Submit</FormSubmit>
			</FormActions>
		</Form>
	);
};
