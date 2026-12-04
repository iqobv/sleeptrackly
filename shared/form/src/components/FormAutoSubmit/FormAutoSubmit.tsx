'use client';

import { useEffect, useRef } from 'react';
import { FieldValues, useFormContext, useWatch } from 'react-hook-form';
import { useFormSubmit } from '../../contexts/FormSubmitContext';

interface FormAutoSubmitProps<T extends FieldValues> {
	when?: (values: T) => boolean;
	disabled?: boolean;
	delay?: number;
}

export const FormAutoSubmit = <T extends FieldValues>({
	when,
	disabled = false,
	delay = 500,
}: FormAutoSubmitProps<T>) => {
	const { control } = useFormContext<T>();
	const submit = useFormSubmit();
	const values = useWatch({ control }) as T;

	const lastSubmittedRef = useRef<string | null>(null);
	const whenRef = useRef(when);
	whenRef.current = when;

	useEffect(() => {
		const shouldSubmit = whenRef.current ? whenRef.current(values) : true;

		if (!shouldSubmit) {
			lastSubmittedRef.current = null;
			return;
		}

		const serialized = JSON.stringify(values);

		if (disabled || serialized === lastSubmittedRef.current) return;

		const timer = setTimeout(() => {
			lastSubmittedRef.current = serialized;
			submit();
		}, delay);

		return () => clearTimeout(timer);
	}, [values, disabled, delay, submit]);

	return null;
};
