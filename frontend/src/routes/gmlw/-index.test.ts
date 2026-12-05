import { describe, it, expect } from 'vitest';
import { Route } from './index';

describe('/gmlw/ route configuration', () => {
	it('disables loader caching to prevent stale game state on navigation', () => {
		expect(Route.options.gcTime).toBe(0);
	});
});
