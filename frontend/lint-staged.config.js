/**
 * @filename: lint-staged.config.js
 * @type {import('lint-staged').Configuration}
 */
export default {
	'!(*.{js,mjs,cjs,jsx,mjsx,ts,tsx,mtsx})': 'pnpm run format',
	'*.{js,mjs,cjs,jsx,mjsx,ts,tsx,mtsx}': ['pnpm run lint', 'pnpm run format'],
	'*.css.ts': ['stylelint', 'pnpm run format'],
};
