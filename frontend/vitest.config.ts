import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import viteReact from '@vitejs/plugin-react';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import path from 'path';

const src = path.resolve(import.meta.dirname, 'src');

const sharedAliases = [
	{
		find: '@tanstack/react-start/server',
		replacement: path.resolve(import.meta.dirname, 'src/tests/mocks/tanstack-react-start.ts'),
	},
	{
		find: '@tanstack/react-start',
		replacement: path.resolve(import.meta.dirname, 'src/tests/mocks/tanstack-react-start.ts'),
	},
	{
		find: path.resolve(import.meta.dirname, 'src/api/serverConfig.ts'),
		replacement: path.resolve(import.meta.dirname, 'src/tests/mocks/serverConfig.ts'),
	},
	{ find: 'api', replacement: `${src}/api` },
	{ find: 'components', replacement: `${src}/components` },
	{ find: 'contexts', replacement: `${src}/contexts` },
	{ find: 'hooks', replacement: `${src}/hooks` },
	{ find: 'routes', replacement: `${src}/routes` },
	{ find: 'styles', replacement: `${src}/styles` },
	{ find: 'tests', replacement: `${src}/tests` },
	{ find: 'types', replacement: `${src}/types` },
	{ find: 'utils', replacement: `${src}/utils` },
];

export default defineConfig({
	resolve: {
		alias: sharedAliases,
	},
	test: {
		pool: 'forks',
		projects: [
			{
				test: {
					name: 'node',
					globals: true,
					environment: 'node',
					include: ['**/*.node.test.{ts,tsx}'],
					exclude: [
						'src/tests/**/*.error.*',
						'**/node_modules/**',
						'**/dist/**',
						'**/cypress/**',
						'**/.{idea,git,cache,output,temp}/**',
						'**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build}.config.*',
					],
				},
			},
			{
				plugins: [viteReact(), vanillaExtractPlugin()],
				define: {
					'process.env': {},
				},
				test: {
					name: 'browser',
					browser: {
						enabled: true,
						provider: playwright(),
						headless: true,
						instances: [
							{ browser: 'chromium' },
							{
								browser: 'chromium',
								name: 'mobile',
								provider: playwright({
									contextOptions: {
										hasTouch: true,
										isMobile: true,
									},
								}),
							},
						],
					},
					testTimeout: 2000,
					expect: {
						poll: {
							timeout: 1000,
						},
					},
					globals: true,
					include: ['**/*.test.{ts,tsx}'],
					exclude: [
						'**/*.node.test.{ts,tsx}',
						'src/tests/**/*.error.*',
						'**/node_modules/**',
						'**/dist/**',
						'**/cypress/**',
						'**/.{idea,git,cache,output,temp}/**',
						'**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build}.config.*',
					],
					setupFiles: ['./vitest-setup.tsx'],
				},
			},
		],
	},
});
