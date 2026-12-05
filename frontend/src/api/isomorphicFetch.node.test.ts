import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getRequestHeaders } from '@tanstack/react-start/server';
import { apiFetch } from 'api/isomorphicFetch';

const { SERVER_API_BASE_URL } = vi.hoisted(() => ({
	SERVER_API_BASE_URL: 'http://backend.internal',
}));

vi.mock('./serverConfig', () => ({ SERVER_API_BASE_URL }));

describe('apiFetch (server)', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('returns a 204 without calling fetch when no client_timezone cookie is present', async () => {
		vi.mocked(getRequestHeaders).mockReturnValue(new Headers({ cookie: 'user_id=abc123' }));

		const fetchSpy = vi.fn<typeof fetch>();
		vi.stubGlobal('fetch', fetchSpy);

		const response = await apiFetch('/game-state', { method: 'GET' });

		expect(response.status).toBe(204);
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	it('forwards the request with cookies when client_timezone is present', async () => {
		vi.mocked(getRequestHeaders).mockReturnValue(
			new Headers({ cookie: 'user_id=abc123; client_timezone=Europe/Dublin' })
		);

		const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 200 }));
		vi.stubGlobal('fetch', fetchSpy);

		await apiFetch('/game-state', { method: 'GET' });

		expect(fetchSpy).toHaveBeenCalledWith(
			`${SERVER_API_BASE_URL}/game-state`,
			expect.objectContaining({
				method: 'GET',
				headers: expect.objectContaining({
					Cookie: 'user_id=abc123; client_timezone=Europe/Dublin',
				}) as Record<string, string>,
			})
		);
	});

	it('merges any additional init headers with the forwarded cookie', async () => {
		vi.mocked(getRequestHeaders).mockReturnValue(
			new Headers({ cookie: 'client_timezone=Europe/Dublin' })
		);

		const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 200 }));
		vi.stubGlobal('fetch', fetchSpy);

		await apiFetch('/guess', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
		});

		expect(fetchSpy).toHaveBeenCalledWith(
			`${SERVER_API_BASE_URL}/guess`,
			expect.objectContaining({
				method: 'POST',
				headers: expect.objectContaining({
					'Content-Type': 'application/json',
					Cookie: 'client_timezone=Europe/Dublin',
				}) as Record<string, string>,
			})
		);
	});
});
