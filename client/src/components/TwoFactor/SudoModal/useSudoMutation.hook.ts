import { useMutation, type UseMutationOptions } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useSudo } from './SudoProvider';

export const useSudoMutation = <
	TData = unknown,
	TError = Error,
	TVariables = void,
	TContext = unknown,
>({
	onError,
	...options
}: UseMutationOptions<TData, TError, TVariables, TContext>) => {
	const { requestSudo } = useSudo();

	const mutation = useMutation({
		...options,
		onError: (error, variables, context, mutationContext) => {
			if (
				isAxiosError(error) &&
				error.response?.data?.code === 'TWO_FACTOR_SUDO_REQUIRED'
			) {
				requestSudo(() => mutation.mutate(variables));
				return;
			}

			onError?.(error, variables, context, mutationContext);
		},
	});

	return mutation;
};
