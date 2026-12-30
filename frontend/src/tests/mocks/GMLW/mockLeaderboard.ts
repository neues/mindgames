import type { LeaderboardResponse } from 'types/gmlwResults.types';

export const mockLeaderboard: LeaderboardResponse = {
	week_start: new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0],
	week_end: new Date(Date.now()).toISOString().split('T')[0],
	current_week: [
		{
			display_name: 'alice',
			daily_scores: [
				{
					date: new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0],
					score: 3,
					status: 'hidden',
				},
				{
					date: new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0],
					score: 2,
					status: 'won',
				},
				{
					date: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0],
					score: 3,
					status: 'won',
				},
				{
					date: new Date(Date.now() - 4 * 86400000).toISOString().split('T')[0],
					score: 2,
					status: 'won',
				},
				{
					date: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0],
					score: 2,
					status: 'won',
				},
				{
					date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
					score: 2,
					status: 'won',
				},
				{
					date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
					score: 3,
					status: 'hidden',
				},
			],
			current_avg: 2.33,
			total_guesses: 14,
			qualified: true,
		},
		{
			display_name: 'bob',
			daily_scores: [
				{
					date: new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0],
					score: 4,
					status: 'won',
				},
				{
					date: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0],
					score: 7,
					status: 'lost',
				},
				{
					date: new Date(Date.now() - 4 * 86400000).toISOString().split('T')[0],
					score: 3,
					status: 'won',
				},
			],
			current_avg: 4.67,
			total_guesses: 14,
			qualified: true,
		},
		{
			display_name: 'carol',
			daily_scores: [
				{
					date: new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0],
					score: 5,
					status: 'won',
				},
				{
					date: new Date(Date.now() - 4 * 86400000).toISOString().split('T')[0],
					score: 6,
					status: 'won',
				},
			],
			current_avg: 5.5,
			total_guesses: 11,
			qualified: true,
		},
	],
	previous_week: [
		{ display_name: 'alice', total_guesses: 21, avg: 3.0, qualified: true },
		{ display_name: 'alice2', total_guesses: 21, avg: 3.0, qualified: true },
		{ display_name: 'bob', total_guesses: 29, avg: 4.14, qualified: true },
		{ display_name: 'carol', total_guesses: 33, avg: 4.71, qualified: false },
	],
};
