import { expect, test, describe, vi, afterEach } from 'vitest';
import { render } from 'vitest-browser-react';
import HeaderNav from './HeaderNav';

const mocks = vi.hoisted(() => ({
	useMatchRoute: vi.fn<() => (opts: { to?: string }) => boolean>(),
}));

vi.mock('@tanstack/react-router', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@tanstack/react-router')>();
	return {
		...actual,
		useMatchRoute: mocks.useMatchRoute,
		Link: ({ children, to, ...props }: React.ComponentProps<'a'> & { to?: string }) => (
			<a
				href={to}
				{...props}
			>
				{children}
			</a>
		),
	};
});

describe('HeaderNav', () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.clearAllMocks();
	});

	test('renders settings link when env var is present and route is /', async () => {
		mocks.useMatchRoute.mockReturnValue((opts) => opts.to === '/');
		vi.stubEnv('VITE_EXTERNAL_AUTH_USER_SETTINGS_URL', 'https://myauth.mydomain.com/user/settings');

		const screen = render(<HeaderNav />);
		const settingsLink = (await screen).getByRole('link', { name: '⚙' });
		await expect.element(settingsLink).toBeVisible();
	});

	test('does not render settings link when env var is missing', async () => {
		mocks.useMatchRoute.mockReturnValue((opts) => opts.to === '/');
		vi.stubEnv('VITE_EXTERNAL_AUTH_USER_SETTINGS_URL', undefined);

		const screen = render(<HeaderNav />);
		await expect.element((await screen).getByRole('link', { name: '⚙' })).not.toBeInTheDocument();
	});

	test('does not render settings link when route is not /', async () => {
		mocks.useMatchRoute.mockReturnValue((opts) => opts.to !== '/');
		vi.stubEnv('VITE_EXTERNAL_AUTH_USER_SETTINGS_URL', 'https://myauth.mydomain.com/user/settings');

		const screen = render(<HeaderNav />);
		await expect.element((await screen).getByRole('link', { name: '⚙' })).not.toBeInTheDocument();
	});
});
