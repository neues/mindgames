import { createIsomorphicFn } from '@tanstack/react-start';
import { getRequestHeaders } from '@tanstack/react-start/server';
import { API_BASE_URL } from './config';
import { SERVER_API_BASE_URL } from './serverConfig';
import { hasClientTimezone } from 'utils/timezone';

export const apiFetch = createIsomorphicFn()
	.client((path: string, init?: RequestInit) =>
		fetch(`${API_BASE_URL}${path}`, { ...init, credentials: 'include' })
	)
	.server(async (path: string, init?: RequestInit) => {
		if (!hasClientTimezone()) {
			return new Response(null, {
				status: 204,
				headers: { 'X-Timezone-Pending': '1' },
			});
		}

		const headers = getRequestHeaders();
		const cookie = headers.get('cookie') ?? '';
		return fetch(`${SERVER_API_BASE_URL}${path}`, {
			...init,
			headers: {
				...(init?.headers as Record<string, string> | undefined),
				Cookie: cookie,
			},
		});
	});
