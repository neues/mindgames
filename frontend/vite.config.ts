import { defineConfig } from 'vite';
import { nitro } from 'nitro/vite';
import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import babel from '@rolldown/plugin-babel';

// https://vitejs.dev/config/
export default defineConfig({
	envDir: '..',
	plugins: [
		tanstackStart(),
		nitro({
			preset: 'node-server',
			routeRules: {
				'/api/**': { proxy: 'http://127.0.0.1:3001/**' },
			},
		}),
		viteReact(),
		vanillaExtractPlugin(),
		babel({ presets: [reactCompilerPreset()] }),
	],
	resolve: {
		tsconfigPaths: true,
	},
	server: {
		fs: {
			allow: ['..'],
		},
		port: 5173,
		strictPort: true,
		proxy: {
			'/api': {
				target: 'http://127.0.0.1:3001',
				changeOrigin: true,
				rewrite: (path) => path.replace(/^\/api/, ''),
				configure: (proxy) => {
					proxy.on('proxyReq', (_, req) => {
						// oxlint-disable-next-line no-console
						console.log('[proxy]', req.method, req.url);
					});
				},
			},
		},
	},
});
