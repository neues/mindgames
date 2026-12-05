import { createRouter } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';

export interface RouterContext {
	request?: Request;
}

export function getRouter() {
	const router = createRouter({
		routeTree,
		context: {},

		defaultPreload: 'intent',
		defaultStaleTime: 5000,
		scrollRestoration: true,
		defaultViewTransition: {
			types: ({ fromLocation, toLocation }) => {
				let direction = 'none';

				if (fromLocation) {
					const fromIndex = fromLocation.state.__TSR_index;
					const toIndex = toLocation.state.__TSR_index;
					if (fromIndex !== toIndex) {
						direction = fromIndex > toIndex ? 'right' : 'left';
					}
				}

				return [`slide-${direction}`];
			},
		},
	});

	return router;
}

declare module '@tanstack/react-router' {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
