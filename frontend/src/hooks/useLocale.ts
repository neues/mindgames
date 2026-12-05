import { getRouteApi } from '@tanstack/react-router';

const rootRouteApi = getRouteApi('__root__');

export const useLocale = (): string => {
	const data = rootRouteApi.useLoaderData();
	return data.locale ?? 'en-IE';
};
