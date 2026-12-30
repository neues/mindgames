import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRouter, createMemoryHistory } from '@tanstack/react-router';
import { routeTree } from '../routeTree.gen';
import type { ResultsResponse } from 'types/gmlwResults.types';

const mockResultsResponse: ResultsResponse = {
	user_completed: true,
	today: {
		date: '2026-08-04',
		results: [],
		completed_players: [],
		in_progress_players: [],
	},
	yesterday: {
		date: '2026-08-03',
		results: [],
		completed_players: [],
		in_progress_players: [],
	},
};

async function loadIndexRoute() {
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: ['/'] }),
	});

	await router.load();

	const match = router.state.matches.find((m) => m.routeId === '/');
	return match?.loaderData;
}

describe('/ route loader', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it('returns unwrapped results and annotated arrays on ok', async () => {
		const { getResults } = await import('api/gmlw');
		vi.mocked(getResults).mockResolvedValue({
			status: 'ok',
			data: mockResultsResponse,
		});

		const loaderData = await loadIndexRoute();

		expect(loaderData?.results).toEqual(mockResultsResponse);
		expect(loaderData?.todayResults).toEqual(mockResultsResponse.today.results);
		expect(loaderData?.yesterdayResults).toEqual(mockResultsResponse.yesterday.results);
	});

	it('returns null results and empty arrays on empty', async () => {
		const { getResults } = await import('api/gmlw');
		vi.mocked(getResults).mockResolvedValue({ status: 'empty' });

		const loaderData = await loadIndexRoute();

		expect(loaderData?.results).toBeNull();
		expect(loaderData?.todayResults).toEqual([]);
		expect(loaderData?.yesterdayResults).toEqual([]);
	});

	it('returns null results and empty arrays on error', async () => {
		const { getResults } = await import('api/gmlw');
		vi.mocked(getResults).mockResolvedValue({ status: 'error' });

		const loaderData = await loadIndexRoute();

		expect(loaderData?.results).toBeNull();
		expect(loaderData?.todayResults).toEqual([]);
		expect(loaderData?.yesterdayResults).toEqual([]);
	});

	it('returns null results and empty arrays on pending', async () => {
		const { getResults } = await import('api/gmlw');
		vi.mocked(getResults).mockResolvedValue({ status: 'pending' });

		const loaderData = await loadIndexRoute();

		expect(loaderData?.results).toBeNull();
		expect(loaderData?.todayResults).toEqual([]);
		expect(loaderData?.yesterdayResults).toEqual([]);
	});
});
