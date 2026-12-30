export type LetterResult = 'correct' | 'present' | 'absent';

export interface PlayerResult {
	display_name: string;
	game_status: 'won' | 'lost';
	attempts_used: number;
	evaluations: LetterResult[][];
}

export interface DayResults {
	date: string;
	results: PlayerResult[];
	completed_players: string[];
	in_progress_players: string[];
}

export interface ResultsResponse {
	user_completed: boolean;
	today: DayResults;
	yesterday: DayResults;
}

export interface StatsResponse {
	streak: number;
	success_rate: number;
	games_played: number;
	games_solved: number;
	average_attempts: number;
	guess_distribution: Record<number, number>;
}

export interface DailyScore {
	date: string;
	score: number;
	status: DailyScoreStatus;
}

export interface WeeklyPlayerScore {
	display_name: string;
	daily_scores: DailyScore[];
	current_avg: number | null;
	total_guesses: number;
	qualified: boolean;
}

export interface AnnotatedWeeklyPlayerScore extends WeeklyPlayerScore {
	isLowest: boolean;
	isWinning: boolean;
	wonLastWeek: boolean;
}
export interface PreviousWeekPlayerScore {
	display_name: string;
	total_guesses: number;
	avg: number;
	qualified: boolean;
}

export interface AnnotatedPreviousWeekPlayerScore extends PreviousWeekPlayerScore {
	isLowest: boolean;
	isWinning: boolean;
	wonLastWeek: boolean;
}

export interface LeaderboardResponse {
	week_start: string;
	week_end: string;
	current_week: WeeklyPlayerScore[];
	previous_week: PreviousWeekPlayerScore[];
}

export type DailyScoreStatus = 'won' | 'lost' | 'incomplete' | 'miss' | 'hidden';
