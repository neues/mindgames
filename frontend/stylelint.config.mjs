/** @type {import("stylelint").Config} */
export default {
	extends: ['stylelint-config-standard'],
	overrides: [
		{
			files: ['**/*.css.ts', '**/*.css.js'],
			customSyntax: 'postcss-styled-syntax',
		},
	],
};
