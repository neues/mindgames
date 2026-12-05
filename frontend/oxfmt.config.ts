import { defineConfig } from 'oxfmt';

export default defineConfig({
	trailingComma: 'es5',
	useTabs: true,
	singleQuote: true,
	jsxSingleQuote: true,
	singleAttributePerLine: true,
	overrides: [
		{
			files: ['*.yaml', '*.yml'],
			options: { useTabs: false, tabWidth: 2, singleQuote: false },
		},
	],
});
