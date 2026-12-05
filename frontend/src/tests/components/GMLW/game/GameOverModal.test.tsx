import { expect, test, describe, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'tests/utils/GMLWRender';
import { emptyGameState } from 'contexts/gmlwContext';
import GameOverModal from 'components/GMLW/game/StatsModal';
import { mockStatsData } from 'tests/mocks/GMLW/gmlwContext';

vi.mock('components/Stats', () => ({
	default: () => <div data-testid='stats' />,
}));

const wonState = { ...emptyGameState, statsData: mockStatsData, status: 'won' };

describe('GameOverModal', () => {
	test('renders nothing when statsData is null', async () => {
		const view = await render(<GameOverModal onClose={vi.fn<() => void>()} />);
		await expect.element(view.getByRole('heading')).not.toBeInTheDocument();
	});

	test('renders win message when status is won', async () => {
		const view = await render(<GameOverModal onClose={vi.fn<() => void>()} />, {
			initialState: wonState,
		});
		await expect.element(view.getByRole('heading')).toHaveTextContent('You got it.');
	});

	test('renders loss message with correct answer when status is not won', async () => {
		const view = await render(<GameOverModal onClose={vi.fn<() => void>()} />, {
			initialState: {
				...emptyGameState,
				statsData: mockStatsData,
				status: 'lost',
				correct_answer: 'CRANE',
			},
		});
		await expect
			.element(view.getByRole('heading'))
			.toHaveTextContent('You missed it. The word was CRANE.');
	});

	test('renders loss message with fallback when correct_answer is null', async () => {
		const view = await render(<GameOverModal onClose={vi.fn<() => void>()} />, {
			initialState: {
				...emptyGameState,
				statsData: mockStatsData,
				status: 'lost',
				correct_answer: null,
			},
		});
		await expect
			.element(view.getByRole('heading'))
			.toHaveTextContent('You missed it. The word was ?.');
	});

	test('renders Stats component when statsData is present', async () => {
		const view = await render(<GameOverModal onClose={vi.fn<() => void>()} />, {
			initialState: wonState,
		});
		await expect.element(view.getByTestId('stats')).toBeVisible();
	});

	test('calls onClose when back to board button is clicked', async () => {
		const onClose = vi.fn<() => void>();
		const view = await render(<GameOverModal onClose={onClose} />, {
			initialState: wonState,
		});
		await userEvent.click(view.getByRole('button', { name: 'Back to Board' }));
		expect(onClose).toHaveBeenCalled();
	});

	test('renders results button', async () => {
		const view = await render(<GameOverModal onClose={vi.fn<() => void>()} />, {
			initialState: wonState,
		});
		await expect.element(view.getByRole('button', { name: 'Results' })).toBeVisible();
	});
});
