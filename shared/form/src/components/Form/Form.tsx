'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { BaseSyntheticEvent, useCallback, useMemo, useRef } from 'react';
import { FieldValues, FormProvider, useForm } from 'react-hook-form';
import { FormSubmitContext } from '../../contexts/FormSubmitContext';
import { FormProps } from './Form.types';

export const Form = <TIn extends FieldValues, TOut = TIn>({
	children,
	schema,
	className,
	defaultValues,
	onSubmit,
	values,
}: FormProps<TIn, TOut>) => {
	const methods = useForm<TIn, unknown, TOut>({
		resolver: zodResolver(schema),
		defaultValues,
		values,
	});

	const onSubmitRef = useRef(onSubmit);
	onSubmitRef.current = onSubmit;

	const submit = useCallback(() => {
		if (!onSubmitRef.current) return;

		methods.handleSubmit((data: TOut, event?: BaseSyntheticEvent) =>
			onSubmitRef.current?.(data, event, methods),
		)();
	}, [methods]);

	const submitContextValue = useMemo(() => ({ submit }), [submit]);

	return (
		<FormProvider {...methods}>
			<FormSubmitContext.Provider value={submitContextValue}>
				<form
					className={className}
					onSubmit={
						onSubmit
							? methods.handleSubmit((data: TOut, event?: BaseSyntheticEvent) =>
									onSubmit(data, event, methods),
								)
							: undefined
					}
				>
					{typeof children === 'function' ? children(methods) : children}
				</form>
			</FormSubmitContext.Provider>
		</FormProvider>
	);
};
