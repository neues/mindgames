// oxlint-disable react/only-export-components
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import {
	createRootRouteWithContext,
	HeadContent,
	Outlet,
	ScriptOnce,
	Scripts,
	useRouter,
} from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import HeaderNav from 'components/shared/HeaderNav';
import { setClientTimezoneCookie, getStoredTimezone } from 'utils/timezone';
import 'styles/global.css';
import 'styles/themes.css';

interface RouterContext {
	request?: Request;
}

function setInitialTheme() {
	try {
		const stored = localStorage.getItem('theme');
		const theme =
			stored ?? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
		document.documentElement.setAttribute('data-theme', theme);
	} catch {
		/* noop */
	}
}

const themeScript = `(${setInitialTheme.toString()})();`;

export const Route = createRootRouteWithContext<RouterContext>()({
	head: () => ({
		meta: [
			{ charSet: 'utf-8' },
			{ name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
			{ title: 'Mind Games' },
		],
		links: [{ rel: 'icon', type: 'image/svg+xml', href: '/favi.svg' }],
	}),
	loader: ({ context }) => {
		const headers = context.request?.headers;
		const acceptLang = headers instanceof Headers ? headers.get('accept-language') : null;

		const locale = typeof acceptLang === 'string' ? acceptLang.split(',')[0].trim() : 'en-IE';

		return { locale };
	},
	notFoundComponent: () => <p>Page not found.</p>,
	component: RootComponent,
});

function RootComponent() {
	const router = useRouter();
	useEffect(() => {
		const cookieTimezone = getStoredTimezone();
		const resolvedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		setClientTimezoneCookie();

		if (cookieTimezone !== resolvedTimezone) {
			void router.invalidate();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return (
		<RootDocument>
			<HeaderNav />
			<Outlet />
			<TanStackRouterDevtools />
		</RootDocument>
	);
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
	return (
		<html
			lang='en'
			suppressHydrationWarning
		>
			<head>
				<HeadContent />
				<ScriptOnce>{themeScript}</ScriptOnce>
				<link
					rel='manifest'
					href='/manifest.json'
				/>
			</head>
			<body id='root'>
				{children}
				<Scripts />
			</body>
		</html>
	);
}
