import type { MiniPlayerResult, MiniResultsResponse } from 'types/miniResults.types';

export const mockMiniPlayers: MiniPlayerResult[] = [
	{ display_name: 'Alice', time_taken_seconds: 45 },
	{ display_name: 'Bob', time_taken_seconds: 62 },
	{ display_name: 'Charlie', time_taken_seconds: 38 },
	{ display_name: 'Diana', time_taken_seconds: 51 },
	{ display_name: 'looooooongusername', time_taken_seconds: 101 },
];

export const mockMiniCompletedPlayers: string[] = ['Alice', 'Bob', 'Charlie', 'Diana'];

export const mockMiniResults: MiniResultsResponse = {
	today: {
		date: '2026-09-03',
		results: [
			{ display_name: 'Charlie', time_taken_seconds: 38 },
			{ display_name: 'Alice', time_taken_seconds: 45 },
			{ display_name: 'Diana', time_taken_seconds: 51 },
			{ display_name: 'Bob', time_taken_seconds: 62 },
			{ display_name: 'looooooongusername', time_taken_seconds: 101 },
		],
		completed_players: ['Alice', 'Bob', 'Charlie', 'Diana'],
	},
	yesterday: {
		date: '2026-09-02',
		results: [
			{ display_name: 'Eve', time_taken_seconds: 42 },
			{ display_name: 'Grace', time_taken_seconds: 48 },
			{ display_name: 'Frank', time_taken_seconds: 55 },
		],
		completed_players: ['Eve', 'Frank', 'Grace'],
	},
};
