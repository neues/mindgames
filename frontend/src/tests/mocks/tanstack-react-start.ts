import { vi } from 'vitest';

export const createServerFn = () => {
	/* empty */
};

function createIsomorphicFn() {
	let clientImpl: (...args: unknown[]) => unknown = () => undefined;
	let serverImpl: (...args: unknown[]) => unknown = () => undefined;

	const resolved = (...args: unknown[]) => {
		if (typeof window === 'undefined') {
			return serverImpl(...args);
		}
		return clientImpl(...args);
	};

	resolved.client = (fn: (...args: unknown[]) => unknown) => {
		clientImpl = fn;
		return resolved;
	};

	resolved.server = (fn: (...args: unknown[]) => unknown) => {
		serverImpl = fn;
		return resolved;
	};

	resolved.handler = (fn: (...args: unknown[]) => unknown) => fn;

	return resolved;
}

export { createIsomorphicFn };
export const getRequestHeaders = vi.fn<() => Headers>(() => new Headers());
