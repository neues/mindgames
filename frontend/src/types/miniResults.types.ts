export interface MiniPlayerResult {
	display_name: string;
	time_taken_seconds: number;
}

export interface AnnotatedMiniPlayerResult extends MiniPlayerResult {
	isLowest: boolean;
	isWinning: boolean;
	wonLastWeek: boolean;
}

export interface MiniDayResults {
	date: string;
	results: MiniPlayerResult[];
	completed_players: string[];
}

export interface MiniResultsResponse {
	today: MiniDayResults;
	yesterday: MiniDayResults;
}

export interface MiniDailyTime {
	date: string;
	time: number | null;
	status: 'completed' | 'incomplete' | 'missed' | 'over_limit' | 'in_progress';
}

export interface MiniWeeklyPlayerTime {
	display_name: string;
	daily_times: MiniDailyTime[];
	average_time: number | null;
}

export interface AnnotatedMiniWeeklyPlayerTime extends MiniWeeklyPlayerTime {
	isLowest: boolean;
	isWinning: boolean;
	wonLastWeek: boolean;
}

export interface MiniLeaderboardResponse {
	week_start: string;
	week_end: string;
	current_week: MiniWeeklyPlayerTime[];
	previous_week: MiniWeeklyPlayerTime[];
}
