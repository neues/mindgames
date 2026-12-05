import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchResult } from 'api/apiResult';
interface TestData {
	value: string;
}

function makeResponse(init: {
	status?: number;
	ok?: boolean;
	headers?: Record<string, string>;
	body?: unknown;
}): Response {
	const response = new Response(init.body !== undefined ? JSON.stringify(init.body) : null, {
		status: init.status ?? 200,
		headers: init.headers,
	});

	if (init.ok !== undefined) {
		Object.defineProperty(response, 'ok', { value: init.ok });
	}

	return response;
}

describe('fetchResult', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('returns pending when the X-Timezone-Pending header is present', async () => {
		const response = makeResponse({
			status: 204,
			headers: { 'X-Timezone-Pending': '1' },
		});

		const result = await fetchResult<TestData>(() => Promise.resolve(response));

		expect(result).toEqual({ status: 'pending' });
	});

	it('returns empty on a 204 with no pending header', async () => {
		const response = makeResponse({ status: 204 });

		const result = await fetchResult<TestData>(() => Promise.resolve(response));

		expect(result).toEqual({ status: 'empty' });
	});

	it('returns error when the response is not ok', async () => {
		const response = makeResponse({ status: 500, ok: false });

		const result = await fetchResult<TestData>(() => Promise.resolve(response));

		expect(result).toEqual({ status: 'error' });
	});

	it('returns ok with parsed data on a successful response', async () => {
		const response = makeResponse({
			status: 200,
			ok: true,
			body: { value: 'hello' },
		});

		const result = await fetchResult<TestData>(() => Promise.resolve(response));

		expect(result).toEqual({ status: 'ok', data: { value: 'hello' } });
	});

	it('returns error and logs when the fetch function throws', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {
			/* empty */
		});
		const error = new Error('network failure');

		const result = await fetchResult<TestData>(() => Promise.reject(error));

		expect(result).toEqual({ status: 'error' });
		expect(consoleErrorSpy).toHaveBeenCalledWith(error);
	});

	it('prioritises pending over a real 204 when both conditions could apply', async () => {
		const response = makeResponse({
			status: 204,
			headers: { 'X-Timezone-Pending': '1' },
		});

		const result = await fetchResult<TestData>(() => Promise.resolve(response));

		expect(result.status).toBe('pending');
	});
});
