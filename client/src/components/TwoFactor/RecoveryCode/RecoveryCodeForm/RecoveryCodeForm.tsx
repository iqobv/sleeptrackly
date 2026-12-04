'use client';

import { RecoveryCodeDto } from '@/dto/twoFactor/twoFactor.dto';
import { recoveryCodeSchema } from '@/schemas/twoFactor/recoveryCode.schema';
import { Form, FormActions, FormField, FormSubmit } from '@shared/form';
import { Input } from '@shared/ui';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useEffect, useRef } from 'react';
import { toast } from 'react-toastify';

interface RecoveryCodeFormProps<T> {
	mutationFn: (data: RecoveryCodeDto) => Promise<T>;
	onSuccess?: (data?: T) => void;
	onError?: (error: unknown) => void;
}

export const RecoveryCodeForm = <T,>({
	mutationFn,
	onError,
	onSuccess,
}: RecoveryCodeFormProps<T>) => {
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		const frame = requestAnimationFrame(() => inputRef.current?.focus());
		return () => cancelAnimationFrame(frame);
	}, []);

	const { mutate, isPending } = useMutation({
		mutationFn: (data: RecoveryCodeDto) => mutationFn(data),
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
		<Form<RecoveryCodeDto>
			schema={recoveryCodeSchema}
			onSubmit={(data) => mutate(data)}
		>
			<FormField<RecoveryCodeDto>
				name="code"
				label="Enter Recovery Code"
				required
			>
				<Input ref={inputRef} disabled={isPending} />
			</FormField>
			<FormActions justifyContent="center">
				<FormSubmit disabled={isPending}>Submit</FormSubmit>
			</FormActions>
		</Form>
	);
};
