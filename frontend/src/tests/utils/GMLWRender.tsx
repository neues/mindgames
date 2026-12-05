import { render, type ComponentRenderOptions } from 'vitest-browser-react';
import { emptyGameState, type GameState } from 'contexts/gmlwContext';
import { GMLWProvider } from 'contexts/gmlwProvider';

import { ReactNode } from 'react';

const renderWithGMLWProvider = (
	ui: ReactNode,
	options?: ComponentRenderOptions & { initialState?: GameState }
) => {
	const { initialState, ...renderOptions } = options ?? {};
	return render(
		<GMLWProvider initialState={initialState ?? emptyGameState}>{ui}</GMLWProvider>,
		renderOptions
	);
};

export { renderWithGMLWProvider as render };
