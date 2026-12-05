import type { MiniLeaderboardResponse } from 'types/miniResults.types';

export const mockMiniLeaderboard: MiniLeaderboardResponse = {
	week_start: '2026-08-31',
	week_end: '2026-09-06',
	current_week: [
		{
			display_name: 'Alice',
			daily_times: [
				{ date: '', time: 45, status: 'completed' },
				{ date: '', time: 52, status: 'completed' },
				{ date: '', time: 38, status: 'completed' },
				{ date: '', time: null, status: 'missed' },
				{ date: '', time: 650, status: 'over_limit' }, // > 10 mins
				{ date: '', time: null, status: 'incomplete' },
				{ date: '', time: 49, status: 'completed' },
			],
			average_time: 45.0,
		},
		{
			display_name: 'Bob',
			daily_times: [
				{ date: '', time: 62, status: 'completed' },
				{ date: '', time: null, status: 'missed' },
				{ date: '', time: 55, status: 'completed' },
				{ date: '', time: 48, status: 'completed' },
				{ date: '', time: null, status: 'missed' },
				{ date: '', time: 51, status: 'completed' },
				{ date: '', time: 58, status: 'completed' },
			],
			average_time: 54.8,
		},
		{
			display_name: 'Diana',
			daily_times: [
				{ date: '', time: 300, status: 'completed' },
				{ date: '', time: 55, status: 'completed' },
				{ date: '', time: 56, status: 'completed' },
				{ date: '', time: 77, status: 'completed' },
				{ date: '', time: null, status: 'missed' },
				{ date: '', time: 102, status: 'completed' },
				{ date: '', time: 300, status: 'completed' },
			],
			average_time: 60.5,
		},
	],
	previous_week: [
		{
			display_name: 'Diana',
			daily_times: [
				{ date: '', time: 43, status: 'completed' },
				{ date: '', time: 45, status: 'completed' },
				{ date: '', time: 41, status: 'completed' },
				{ date: '', time: 44, status: 'completed' },
				{ date: '', time: null, status: 'missed' },
				{ date: '', time: 42, status: 'completed' },
				{ date: '', time: 46, status: 'completed' },
			],
			average_time: 43.5,
		},
		{
			display_name: 'Alice',
			daily_times: [
				{ date: '', time: 50, status: 'completed' },
				{ date: '', time: 48, status: 'completed' },
				{ date: '', time: null, status: 'incomplete' },
				{ date: '', time: 52, status: 'completed' },
				{ date: '', time: 46, status: 'completed' },
				{ date: '', time: 49, status: 'completed' },
				{ date: '', time: 51, status: 'completed' },
			],
			average_time: 49.3,
		},
	],
};
