import {
	createRouter,
	createMemoryHistory,
	RouterProvider,
	type AnyRouter,
} from '@tanstack/react-router';
import { createRoot, type Root } from 'react-dom/client';
import { routeTree } from '../../routeTree.gen';

interface RenderRouteOptions {
	initialLocation?: string;
	beforeRender?: (router: AnyRouter) => void | Promise<void>;
}

let activeRoot: Root | null = null;
let testContainer: HTMLElement | null = null;

export function cleanupRenderedRoute() {
	if (activeRoot) {
		activeRoot.unmount();
		activeRoot = null;
	}
	if (testContainer?.parentNode) {
		testContainer.parentNode.removeChild(testContainer);
		testContainer = null;
	}
}

export async function renderRoute({
	initialLocation = '/',
	beforeRender,
}: RenderRouteOptions = {}) {
	cleanupRenderedRoute();

	const router = createRouter({
		routeTree,
		history: createMemoryHistory({
			initialEntries: [initialLocation],
		}),
	});

	// Allow tests to set up mocks before the router loads
	if (beforeRender) {
		await beforeRender(router);
	}

	// Wait for the router to finish executing all initial loaders
	// This guarantees useLoaderData() will have the data when the component renders.
	await router.load();

	// Use createRoot on an isolated container for tests
	testContainer = document.createElement('div');
	testContainer.id = 'test-root';
	document.body.appendChild(testContainer);

	activeRoot = createRoot(testContainer);
	activeRoot.render(<RouterProvider router={router} />);

	return { router };
}
