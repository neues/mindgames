import 'vitest-browser-react';
import { vi } from 'vitest';
import React from 'react';

vi.mock('@tanstack/react-router', async () => {
	const actual =
		await vi.importActual<typeof import('@tanstack/react-router')>('@tanstack/react-router');
	return {
		...actual,
		createLink: () =>
			vi.fn<
				(
					props: React.ButtonHTMLAttributes<HTMLButtonElement> & {
						children?: React.ReactNode;
						to?: string;
						viewTransition?: unknown;
						preload?: unknown;
					}
				) => React.ReactElement
			>(({ children, to: _to, preload: _preload, ...props }) =>
				React.createElement('button', props, children)
			),
	};
});

vi.mock('api/gmlw', () => {
	return {
		getGameState: vi.fn<() => Promise<{ status: string }>>().mockResolvedValue({ status: 'empty' }),
		submitGuess: vi.fn<() => Promise<{ status: string }>>().mockResolvedValue({ status: 'ok' }),
		getResults: vi.fn<() => Promise<{ status: string }>>().mockResolvedValue({ status: 'empty' }),
		getStats: vi.fn<() => Promise<{ status: string }>>().mockResolvedValue({ status: 'empty' }),
		getLeaderboard: vi
			.fn<() => Promise<{ status: string }>>()
			.mockResolvedValue({ status: 'empty' }),
		devResetGame: vi.fn<() => void>().mockResolvedValue(undefined),
	};
});

vi.mock('api/miniCrossword', () => {
	return {
		getMiniCrosswordHints: vi
			.fn<() => Promise<{ status: string }>>()
			.mockResolvedValue({ status: 'empty' }),
		getMiniResults: vi
			.fn<() => Promise<{ status: string; data: unknown }>>()
			.mockResolvedValue({ status: 'ok', data: null }),
		submitMiniCrossword: vi.fn<() => Promise<null>>().mockResolvedValue(null),
		saveMiniCrosswordProgress: vi.fn<() => void>().mockResolvedValue(undefined),
		saveMiniCrosswordProgressBeacon: vi.fn<() => void>().mockResolvedValue(undefined),
	};
});
