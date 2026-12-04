'use client';

import { createContext, useContext } from 'react';

interface FormSubmitContextValue {
	submit: () => void;
}

export const FormSubmitContext = createContext<FormSubmitContextValue | null>(
	null,
);

export const useFormSubmit = () => {
	const context = useContext(FormSubmitContext);

	if (!context) throw new Error('useFormSubmit must be used within a <Form>');

	return context.submit;
};
