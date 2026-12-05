import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRouter, createMemoryHistory } from '@tanstack/react-router';
import { routeTree } from '../../routeTree.gen';
import { getResults, getLeaderboard, getStats } from 'api/gmlw';
import {
	mockResultsResponse,
	mockLeaderboardResponse,
	mockStatsResponse,
} from 'tests/mocks/GMLW/mockResults';

async function loadResultsRoute() {
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: ['/gmlw/results'] }),
	});

	await router.load();

	const match = router.state.matches.find((m) => m.routeId === '/gmlw/results');
	return match?.loaderData;
}

describe('/gmlw/results route loader', () => {
	beforeEach(() => {
		vi.mocked(getResults).mockReset();
		vi.mocked(getLeaderboard).mockReset();
		vi.mocked(getStats).mockReset();
	});

	it('unwraps results, leaderboard, and stats when all requests succeed and user completed today', async () => {
		vi.mocked(getResults).mockResolvedValue({
			status: 'ok',
			data: mockResultsResponse,
		});
		vi.mocked(getLeaderboard).mockResolvedValue({
			status: 'ok',
			data: mockLeaderboardResponse,
		});
		vi.mocked(getStats).mockResolvedValue({
			status: 'ok',
			data: mockStatsResponse,
		});

		const loaderData = await loadResultsRoute();

		expect(loaderData?.results).toEqual(mockResultsResponse);
		expect(loaderData?.leaderboard).toEqual(mockLeaderboardResponse);
		expect(loaderData?.stats).toEqual(mockStatsResponse);
	});

	it('does not call getStats when results is empty', async () => {
		vi.mocked(getResults).mockResolvedValue({ status: 'empty' });
		vi.mocked(getLeaderboard).mockResolvedValue({
			status: 'ok',
			data: mockLeaderboardResponse,
		});

		const loaderData = await loadResultsRoute();

		expect(loaderData?.results).toBeNull();
		expect(loaderData?.stats).toBeNull();
		expect(getStats).not.toHaveBeenCalled();
	});

	it('does not call getStats when the user has not completed today', async () => {
		vi.mocked(getResults).mockResolvedValue({
			status: 'ok',
			data: { ...mockResultsResponse, user_completed: false },
		});
		vi.mocked(getLeaderboard).mockResolvedValue({
			status: 'ok',
			data: mockLeaderboardResponse,
		});

		const loaderData = await loadResultsRoute();

		expect(loaderData?.stats).toBeNull();
		expect(getStats).not.toHaveBeenCalled();
	});

	it('sets leaderboard to null when the leaderboard request fails', async () => {
		vi.mocked(getResults).mockResolvedValue({
			status: 'ok',
			data: mockResultsResponse,
		});
		vi.mocked(getLeaderboard).mockResolvedValue({ status: 'error' });
		vi.mocked(getStats).mockResolvedValue({
			status: 'ok',
			data: mockStatsResponse,
		});

		const loaderData = await loadResultsRoute();

		expect(loaderData?.leaderboard).toBeNull();
		expect(loaderData?.currentAvgMinPlayers).toEqual([]);
		expect(loaderData?.lastWeekAvgMinPlayers).toEqual([]);
	});

	it('sets results to null and returns empty annotated arrays when results is pending', async () => {
		vi.mocked(getResults).mockResolvedValue({ status: 'pending' });
		vi.mocked(getLeaderboard).mockResolvedValue({
			status: 'ok',
			data: mockLeaderboardResponse,
		});

		const loaderData = await loadResultsRoute();

		expect(loaderData?.results).toBeNull();
		expect(loaderData?.todayResults).toEqual([]);
		expect(loaderData?.yesterdayResults).toEqual([]);
	});
});
