// oxlint-disable react/only-export-components
import { createFileRoute, Link } from '@tanstack/react-router';
import Index from '../components/index/Index';
import IndexTitle from '../components/index/IndexTitle';
import Layout from '../components/shared/layout/Layout';
import { getResults } from 'api/gmlw';
import { getMiniResults } from 'api/miniCrossword';
import { getMinAttempts, annotateResults } from 'utils/gmlwUtils';
import { footerStyle } from '../components/index/index.css';

export const Route = createFileRoute('/')({
	loader: async () => {
		const resultsResult = await getResults(10);
		const results = resultsResult.status === 'ok' ? resultsResult.data : null;

		const todayMin = results ? getMinAttempts(results.today.results) : Infinity;
		const yesterdayMin = results ? getMinAttempts(results.yesterday.results) : Infinity;

		const miniResultsResult = await getMiniResults();
		const miniResults = miniResultsResult.status === 'ok' ? miniResultsResult.data : null;

		return {
			results,
			todayResults: results ? annotateResults(results.today.results, todayMin, [], []) : [],
			yesterdayResults: results
				? annotateResults(results.yesterday.results, yesterdayMin, [], [])
				: [],
			miniResults,
		};
	},
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<Layout
			title={<IndexTitle />}
			content={<Index />}
			footer={
				<footer className={footerStyle}>
					<Link
						viewTransition={{ types: ['slide-left'] }}
						to='/credits'
					>
						Credits
					</Link>
				</footer>
			}
		/>
	);
}
