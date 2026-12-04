'use client';

import { PRIVATE_PAGES } from '@/config/privatePages.config';
import { useSearchParams } from 'next/navigation';

export const useHandleLogin = () => {
	const searchParams = useSearchParams();

	const handleLogin = () => {
		const redirectUrl =
			searchParams.get('redirectUrl') || PRIVATE_PAGES.DASHBOARD;
		window.location.href = redirectUrl;
	};

	return handleLogin;
};
