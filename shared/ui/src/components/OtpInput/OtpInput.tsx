'use client';

import clsx from 'clsx';
import {
	ChangeEvent,
	FocusEvent,
	SyntheticEvent,
	useEffect,
	useRef,
	useState,
} from 'react';
import { mergeRefs } from 'react-merge-refs';
import { useField } from '../Field/FieldContext';
import styles from './OtpInput.module.scss';
import { OtpInputProps } from './OtpInput.types';

export const OtpInput = ({
	length = 6,
	onlyDigits = true,
	className = '',
	slotClassName = '',
	inputClassName = '',
	error,
	disabled,
	required,
	id,
	ref,
	value,
	defaultValue,
	onChange,
	onFocus,
	onBlur,
	onComplete,
	wrapperRef,
	wrapperProps,
	hidden,
	style,
	...props
}: OtpInputProps) => {
	const field = useField({
		id,
		error,
		disabled,
		required,
		hidden,
	});

	const internalRef = useRef<HTMLInputElement>(null);
	const isControlled = value !== undefined;

	const [internalValue, setInternalValue] = useState<string>(
		String(defaultValue ?? ''),
	);
	const [isFocused, setIsFocused] = useState(false);
	const [activeIndex, setActiveIndex] = useState<number>(0);

	const currentValue = isControlled ? String(value) : internalValue;

	useEffect(() => {
		const input = internalRef.current;
		const form = input?.form;
		if (!form) return;

		const handleReset = () => {
			requestAnimationFrame(() => {
				if (!isControlled) setInternalValue(input.value || '');

				setActiveIndex(0);
			});
		};

		form.addEventListener('reset', handleReset);
		return () => form.removeEventListener('reset', handleReset);
	}, [isControlled]);

	const syncCursor = (target: HTMLInputElement) => {
		const pos = target.selectionStart ?? target.value.length;
		setActiveIndex(Math.min(pos, length - 1));
	};

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		let next = e.target.value;

		if (onlyDigits) next = next.replace(/\D/g, '');

		next = next.slice(0, length);

		if (e.target.value !== next) e.target.value = next;

		if (!isControlled) setInternalValue(next);

		syncCursor(e.target);
		onChange?.(e);

		if (next.length === length) onComplete?.(next);
	};

	const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
		setIsFocused(true);
		syncCursor(e.target);
		onFocus?.(e);
	};

	const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
		setIsFocused(false);
		onBlur?.(e);
	};

	const handleSelect = (e: SyntheticEvent<HTMLInputElement>) => {
		syncCursor(e.currentTarget);
	};

	const containerClassNames = clsx(
		styles.container,
		field.error && styles.error,
		field.disabled && styles.disabled,
		field.hidden && styles.hidden,
		className,
	);

	return (
		<div
			ref={wrapperRef}
			className={containerClassNames}
			style={style}
			data-focused={isFocused || undefined}
			{...wrapperProps}
		>
			<div className={styles.slots} aria-hidden="true">
				{Array.from({ length }).map((_, index) => {
					const char = currentValue[index] ?? '';
					const isActive = isFocused && activeIndex === index;

					return (
						<div
							key={index}
							className={clsx(
								styles.slot,
								isActive && styles.active,
								char && styles.filled,
								slotClassName,
							)}
						>
							{char}
							{isActive && !char && <span className={styles.caret} />}
						</div>
					);
				})}
			</div>

			<input
				ref={mergeRefs([ref, internalRef])}
				id={field.id}
				type="text"
				inputMode={onlyDigits ? 'numeric' : 'text'}
				autoComplete="one-time-code"
				maxLength={length}
				disabled={field.disabled}
				required={field.required}
				value={isControlled ? currentValue : undefined}
				defaultValue={!isControlled ? defaultValue : undefined}
				onChange={handleChange}
				onFocus={handleFocus}
				onBlur={handleBlur}
				onSelect={handleSelect}
				className={clsx(styles.input, inputClassName)}
				{...props}
			/>
		</div>
	);
};
