// oxlint-disable react/only-export-components
import { createFileRoute, Outlet } from '@tanstack/react-router';
import { gameTitle } from './-gmlw.css';
import Layout from '../components/shared/layout/Layout';

export const Route = createFileRoute('/gmlw')({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<Layout
			title={<h1 className={gameTitle}>GUESS MY LITTLE WORD</h1>}
			content={<Outlet />}
		/>
	);
}
