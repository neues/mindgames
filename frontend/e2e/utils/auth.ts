const baseURL = process.env.APP_URL ?? 'http://localhost:3000';
const domain = new URL(baseURL).hostname;

export const DEV_USER_COOKIE = {
	name: 'user_id',
	value: '00000000-0000-0000-0000-000000000001',
	domain,
	path: '/',
};
