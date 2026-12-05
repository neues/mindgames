import { createIsomorphicFn } from '@tanstack/react-start';
import { getRequestHeaders } from '@tanstack/react-start/server';

export const hasClientTimezone = createIsomorphicFn()
	.client(() => document.cookie.includes('client_timezone='))
	.server(() => {
		const cookie = getRequestHeaders().get('cookie') ?? '';
		return cookie.includes('client_timezone=');
	});

export const getStoredTimezone = (): string | null => {
	const cookies = document.cookie.split('; ');
	const entry = cookies.find((c) => c.startsWith('client_timezone='));
	return entry ? decodeURIComponent(entry.slice('client_timezone='.length)) : null;
};

export const setClientTimezoneCookie = (): void => {
	const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	document.cookie = `client_timezone=${timezone}; path=/; max-age=31536000; SameSite=Lax`;
};
