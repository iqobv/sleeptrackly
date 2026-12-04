import { ComponentPropsWithRef, HTMLAttributes, Ref } from 'react';

export interface OtpInputProps extends Omit<
	ComponentPropsWithRef<'input'>,
	'type' | 'maxLength'
> {
	length?: number;
	onlyDigits?: boolean;
	error?: boolean;
	slotClassName?: string;
	inputClassName?: string;
	wrapperRef?: Ref<HTMLDivElement>;
	wrapperProps?: HTMLAttributes<HTMLDivElement>;
	onComplete?: (value: string) => void;
}
