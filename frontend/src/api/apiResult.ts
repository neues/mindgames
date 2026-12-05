export type ApiResult<T> =
	| { status: 'pending' }
	| { status: 'empty' }
	| { status: 'error' }
	| { status: 'ok'; data: T };

export async function fetchResult<T>(fetchFn: () => Promise<Response>): Promise<ApiResult<T>> {
	try {
		const response = await fetchFn();

		if (response.headers.get('X-Timezone-Pending')) {
			return { status: 'pending' };
		}

		if (response.status === 204) {
			return { status: 'empty' };
		}

		if (!response.ok) {
			return { status: 'error' };
		}

		return { status: 'ok', data: (await response.json()) as T };
	} catch (error) {
		// oxlint-disable-next-line no-console
		console.error(error);
		return { status: 'error' };
	}
}
