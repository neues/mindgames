// oxlint-disable react/only-export-components
import { createFileRoute } from '@tanstack/react-router';
import { buildInitialGameState, emptyGameState } from '../../contexts/gmlwContext';
import { GMLWProvider } from '../../contexts/gmlwProvider';
import GMLWApp from '../../components/GMLW/game/GMLWApp';
import { getGameState } from '../../api/gmlw';

export const Route = createFileRoute('/gmlw/')({
	loader: () => getGameState(),
	component: RouteComponent,
	gcTime: 0, // discard loader data immediately so that gamestate is never stale
});

function RouteComponent() {
	const savedState = Route.useLoaderData();

	const initialState =
		savedState.status === 'ok' ? buildInitialGameState(savedState.data) : emptyGameState;

	return (
		<GMLWProvider initialState={initialState}>
			<GMLWApp />
		</GMLWProvider>
	);
}
