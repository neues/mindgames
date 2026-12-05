export interface CrosswordPuzzle {
	id: number;
	date: string;
	day_number: number;
}

export interface MiniCrosswordSessionState {
	started_at: string;
	completed_at: string | null;
	time_taken_seconds: number | null;
	current_grid: string[][] | null;
	status: 'in_progress' | 'completed' | 'expired';
}

export interface CrosswordWord {
	id: number;
	puzzle_id: number;
	hint: string | null;
	start_row: number;
	start_col: number;
	direction: 'across' | 'down';
	length: number | null;
}

export interface CrosswordResponse {
	puzzle: CrosswordPuzzle;
	words: CrosswordWord[];
	session: MiniCrosswordSessionState | null;
}
export type CellState = 'correct' | 'incorrect';

export interface CrosswordSubmitResponse {
	cells: CellState[][];
	game_over: boolean;
	all_correct: boolean;
	puzzle_expired: boolean;
}

export interface SubmitCrosswordRequest {
	grid: string[][];
	client_date?: string;
	game_date?: string;
	time_taken_seconds?: number;
}
