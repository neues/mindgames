// oxlint-disable react/only-export-components
import { render, type ComponentRenderOptions } from 'vitest-browser-react';
import { ReactNode, useState } from 'react';
import { buildInitialMiniState } from 'contexts/miniContext';
import { MiniProvider } from 'contexts/miniProvider';
import { TimerPortalProvider } from 'contexts/TimerPortalContext';
import type {
	CrosswordPuzzle,
	CrosswordWord,
	MiniCrosswordSessionState,
} from 'types/miniCrossword.types';

const mockPuzzle: CrosswordPuzzle = {
	id: 1,
	date: '2026-01-01',
	day_number: 1,
};

// 5 simple across words filling a 5x5 grid
const mockWords: CrosswordWord[] = [
	{
		id: 1,
		puzzle_id: 1,
		direction: 'across',
		start_row: 0,
		start_col: 0,
		length: 5,
		hint: 'Hint 1',
	},
	{
		id: 2,
		puzzle_id: 1,
		direction: 'across',
		start_row: 1,
		start_col: 0,
		length: 5,
		hint: 'Hint 2',
	},
	{
		id: 3,
		puzzle_id: 1,
		direction: 'across',
		start_row: 2,
		start_col: 0,
		length: 5,
		hint: 'Hint 3',
	},
	{
		id: 4,
		puzzle_id: 1,
		direction: 'across',
		start_row: 3,
		start_col: 0,
		length: 5,
		hint: 'Hint 4',
	},
	{
		id: 5,
		puzzle_id: 1,
		direction: 'across',
		start_row: 4,
		start_col: 0,
		length: 5,
		hint: 'Hint 5',
	},
];

const PortalWrapper = ({ children }: { children: ReactNode }) => {
	const [node, setNode] = useState<HTMLElement | null>(null);
	return (
		<TimerPortalProvider value={node}>
			<div
				ref={setNode}
				data-testid='timer-portal'
			/>
			{children}
		</TimerPortalProvider>
	);
};

const renderWithMINIProvider = (
	ui: ReactNode,
	options?: ComponentRenderOptions & {
		puzzle?: CrosswordPuzzle;
		words?: CrosswordWord[];
		session?: MiniCrosswordSessionState | null;
	}
) => {
	const {
		puzzle = mockPuzzle,
		words = mockWords,
		session = null,
		...renderOptions
	} = options ?? {};
	const initialState = buildInitialMiniState(puzzle, words, session);
	return render(
		<PortalWrapper>
			<MiniProvider initialState={initialState}>{ui}</MiniProvider>
		</PortalWrapper>,
		renderOptions
	);
};

export { renderWithMINIProvider as render, mockPuzzle, mockWords };
