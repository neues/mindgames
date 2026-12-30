import type {
	PlayerResult,
	ResultsResponse,
	LeaderboardResponse,
	StatsResponse,
} from 'types/gmlwResults.types';

export const mockPlayers: PlayerResult[] = [
	{
		display_name: 'alice',
		game_status: 'won',
		attempts_used: 2,
		evaluations: [
			['present', 'absent', 'correct', 'absent', 'present'],
			['correct', 'correct', 'correct', 'correct', 'correct'],
		],
	},
	{
		display_name: 'jean',
		game_status: 'won',
		attempts_used: 2,
		evaluations: [
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['correct', 'correct', 'correct', 'correct', 'correct'],
		],
	},
	{
		display_name: 'bob',
		game_status: 'won',
		attempts_used: 4,
		evaluations: [
			['absent', 'absent', 'absent', 'present', 'absent'],
			['present', 'absent', 'correct', 'absent', 'absent'],
			['correct', 'absent', 'correct', 'correct', 'absent'],
			['correct', 'correct', 'correct', 'correct', 'correct'],
		],
	},
	{
		display_name: 'carol',
		game_status: 'lost',
		attempts_used: 6,
		evaluations: [
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['present', 'absent', 'absent', 'absent', 'absent'],
			['absent', 'correct', 'absent', 'absent', 'absent'],
			['absent', 'correct', 'present', 'absent', 'absent'],
			['absent', 'correct', 'correct', 'absent', 'correct'],
			['absent', 'correct', 'correct', 'present', 'correct'],
		],
	},

	{
		display_name: 'Arty',
		game_status: 'won',
		attempts_used: 3,
		evaluations: [
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['correct', 'correct', 'correct', 'correct', 'correct'],
		],
	},
	{
		display_name: 'looooooonnnggggUser',
		game_status: 'won',
		attempts_used: 3,
		evaluations: [
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['present', 'absent', 'correct', 'absent', 'present'],
			['correct', 'correct', 'correct', 'correct', 'correct'],
		],
	},
	{
		display_name: 'Nia',
		game_status: 'won',
		attempts_used: 4,
		evaluations: [
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['present', 'absent', 'correct', 'absent', 'present'],
			['present', 'absent', 'correct', 'correct', 'present'],
			['correct', 'correct', 'correct', 'correct', 'correct'],
		],
	},
	{
		display_name: 'Yossarian',
		game_status: 'won',
		attempts_used: 4,
		evaluations: [
			['absent', 'absent', 'absent', 'present', 'absent'],
			['present', 'absent', 'correct', 'absent', 'absent'],
			['present', 'correct', 'correct', 'correct', 'absent'],
			['correct', 'correct', 'correct', 'correct', 'correct'],
		],
	},
	{
		display_name: 'genius',
		game_status: 'lost',
		attempts_used: 7,
		evaluations: [
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['absent', 'absent', 'absent', 'absent', 'absent'],
			['absent', 'absent', 'absent', 'absent', 'absent'],
		],
	},
];

export const mockCompletedPlayers: string[] = ['alice', 'bob', 'carol'];

export const mockInProgressPlayers: string[] = ['dave', 'eve'];

export const mockResultsResponse: ResultsResponse = {
	user_completed: true,
	today: {
		date: '2026-08-04',
		results: mockPlayers,
		completed_players: mockCompletedPlayers,
		in_progress_players: mockInProgressPlayers,
	},
	yesterday: {
		date: '2026-08-03',
		results: mockPlayers,
		completed_players: mockCompletedPlayers,
		in_progress_players: [],
	},
};

export const mockLeaderboardResponse: LeaderboardResponse = {
	week_start: '2026-08-03',
	week_end: '2026-08-09',
	current_week: [],
	previous_week: [],
};

export const mockStatsResponse: StatsResponse = {
	streak: 1,
	success_rate: 100,
	games_played: 1,
	games_solved: 1,
	average_attempts: 1,
	guess_distribution: { 1: 1, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
};
