// oxlint-disable react/only-export-components
import { useState } from 'react';
import { createFileRoute, Outlet, useMatchRoute } from '@tanstack/react-router';
import Layout from 'components/shared/layout/Layout';

import { TimerPortalProvider } from '../contexts/TimerPortalContext';
import { titleRow, titleCell, titleRowTimer, titleHeader } from '../styles/layout.css';
import { titleImage } from './-mini.css';

export const Route = createFileRoute('/mini')({
	component: RouteComponent,
});

function RouteComponent() {
	'use no memo'; // https://github.com/TanStack/router/issues/4499
	const matchRoute = useMatchRoute();
	const [timerPortalNode, setTimerPortalNode] = useState<HTMLElement | null>(null);

	return (
		<TimerPortalProvider value={timerPortalNode}>
			<Layout
				title={
					<div className={titleRow}>
						<img
							src='/mini.svg'
							alt='Mini Crossword'
							className={`${titleImage} ${titleCell}`}
						/>
						{matchRoute({ to: '/mini/results' }) && <h2 className={titleHeader}>Results</h2>}
						<div
							ref={setTimerPortalNode}
							className={titleRowTimer}
						/>
					</div>
				}
				content={<Outlet />}
			/>
		</TimerPortalProvider>
	);
}
