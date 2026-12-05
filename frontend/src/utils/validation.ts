interface EvaluatedGuess {
	value: string;
	evaluation: { letter: string; result: string }[];
}

interface ValidationResult {
	valid: boolean;
	error?: string;
}

export const validateGuess = (guess: string, boardState: EvaluatedGuess[]): ValidationResult => {
	// Check if already guessed
	if (boardState.some((g) => g.value === guess)) {
		return { valid: false, error: 'already_guessed' };
	}

	// Get all present letters (yellow)
	const presentLetters = new Set<string>();
	boardState.forEach((g) => {
		g.evaluation.forEach((e) => {
			if (e.result === 'present') {
				presentLetters.add(e.letter);
			}
		});
	});

	// Check if guess includes all present letters
	for (const letter of presentLetters) {
		if (!guess.includes(letter)) {
			return { valid: false, error: `must_include_${letter}` };
		}
	}

	// Get correct positions (green)
	const correctPositions = new Map<number, string>();
	boardState.forEach((g) => {
		g.evaluation.forEach((e, idx) => {
			if (e.result === 'correct') {
				correctPositions.set(idx, e.letter);
			}
		});
	});

	// Check if guess has correct letters in correct positions
	for (const [position, letter] of correctPositions) {
		if (guess[position] !== letter) {
			return {
				valid: false,
				error: `position_${position + 1}_must_be_${letter}`,
			};
		}
	}

	return { valid: true };
};
