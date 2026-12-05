import { useMatchRoute, Link, ClientOnly } from '@tanstack/react-router';
import ThemeToggle from './ThemeToggle';
import { headerNav, headerNavInner, side, navLeft, navRight, navButton } from './headernav.css.ts';

const HeaderNav = () => {
	'use no memo'; // https://github.com/TanStack/router/issues/4499
	const matchRoute = useMatchRoute();
	const EXTERNAL_AUTH_USER_SETTINGS_URL = import.meta.env.VITE_EXTERNAL_AUTH_USER_SETTINGS_URL as
		| string
		| undefined;

	return (
		<nav className={headerNav}>
			<div className={headerNavInner}>
				<div className={`${side} ${navLeft}`}>
					{matchRoute({ to: '/' }) && (
						<ClientOnly
							fallback={
								<button
									className={navButton}
									disabled
									aria-hidden='true'
								/>
							}
						>
							<ThemeToggle />
						</ClientOnly>
					)}
					{matchRoute({ to: '/' }) && EXTERNAL_AUTH_USER_SETTINGS_URL && (
						<a
							href={EXTERNAL_AUTH_USER_SETTINGS_URL}
							rel='noreferrer'
							target='_blank'
							className={navButton}
						>
							⚙
						</a>
					)}
					{!matchRoute({ to: '/' }) && (
						<Link
							className={navButton}
							viewTransition={{ types: ['slide-right', 'slide-out-up', 'slide-in-down'] }}
							to='/'
						>
							⌂
						</Link>
					)}
					{matchRoute({ to: '/gmlw/results' }) && (
						<Link
							className={navButton}
							viewTransition={{ types: ['slide-right'] }}
							to='/gmlw'
						>
							■
						</Link>
					)}
					{matchRoute({ to: '/mini/results' }) && (
						<Link
							className={navButton}
							viewTransition={{ types: ['slide-right'] }}
							to='/mini'
						>
							■
						</Link>
					)}
				</div>
				<div className={`${side} ${navRight}`}>
					{matchRoute({ to: '/gmlw' }) && (
						<Link
							className={navButton}
							viewTransition={{ types: ['slide-left'] }}
							to='/gmlw/results'
						>
							☰
						</Link>
					)}
					{matchRoute({ to: '/mini' }) && (
						<Link
							className={navButton}
							viewTransition={{ types: ['slide-left'] }}
							to='/mini/results'
						>
							☰
						</Link>
					)}
				</div>
			</div>
		</nav>
	);
};

export default HeaderNav;
