// oxlint-disable react/only-export-components
import { createFileRoute } from '@tanstack/react-router';
import { buildInitialMiniState } from '../../contexts/miniContext';
import { MiniProvider } from '../../contexts/miniProvider';
import MINIApp from '../../components/MINI/game/MINIApp';
import { getMiniCrosswordHints } from '../../api/miniCrossword';

export const Route = createFileRoute('/mini/')({
	loader: () => getMiniCrosswordHints(),
	component: RouteComponent,
});

function RouteComponent() {
	const savedState = Route.useLoaderData();

	const initialState = buildInitialMiniState(
		savedState.status === 'ok' ? savedState.data.puzzle : null,
		savedState.status === 'ok' ? savedState.data.words : [],
		savedState.status === 'ok' ? savedState.data.session : null
	);

	return (
		<MiniProvider initialState={initialState}>
			<MINIApp />
		</MiniProvider>
	);
}
