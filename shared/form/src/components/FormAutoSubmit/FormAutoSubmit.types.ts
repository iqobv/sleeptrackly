import { FieldValues, SubmitHandler } from 'react-hook-form';

export interface FormAutoSubmitProps<T extends FieldValues> {
	onSubmit: SubmitHandler<T>;
	when?: (values: T) => boolean;
	disabled?: boolean;
	delay?: number;
}
