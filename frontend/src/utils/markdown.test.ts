import { describe, expect, it } from 'vitest';
import { parseBlocks, parseInline } from './markdown';

describe('parseBlocks', () => {
	it('keeps indented continuations inside their list item', () => {
		const blocks = parseBlocks(
			[
				'- Derived from Princeton WordNet; the terms below',
				'  apply to the underlying data.',
				'- Modifications: one sense per',
				'  word is selected.',
			].join('\n')
		);
		expect(blocks).toEqual([
			{
				kind: 'list',
				items: [
					'Derived from Princeton WordNet; the terms below apply to the underlying data.',
					'Modifications: one sense per word is selected.',
				],
			},
		]);
	});

	it('joins wrapped paragraph lines', () => {
		expect(parseBlocks('one sense per\nword is selected.')).toEqual([
			{ kind: 'paragraph', text: 'one sense per word is selected.' },
		]);
	});

	it('separates a list from the paragraph after a blank line', () => {
		const blocks = parseBlocks('- item\n\nfollowing prose');
		expect(blocks.map((b) => b.kind)).toEqual(['list', 'paragraph']);
	});

	it('preserves fenced code verbatim', () => {
		const blocks = parseBlocks('```text\n  line one\nline two\n```');
		expect(blocks).toEqual([{ kind: 'code', text: '  line one\nline two' }]);
	});

	it('records heading levels', () => {
		expect(parseBlocks('#### Princeton WordNet 1.6')).toEqual([
			{ kind: 'heading', level: 4, text: 'Princeton WordNet 1.6' },
		]);
	});
});

describe('parseInline', () => {
	it('splits links from surrounding text', () => {
		expect(parseInline('see [CC-BY-4.0](https://example.org) now')).toEqual([
			{ kind: 'text', text: 'see ' },
			{ kind: 'link', text: 'CC-BY-4.0', href: 'https://example.org' },
			{ kind: 'text', text: ' now' },
		]);
	});

	it('renders backticked spans as code', () => {
		expect(parseInline('the `scowl` package')).toEqual([
			{ kind: 'text', text: 'the ' },
			{ kind: 'code', text: 'scowl' },
			{ kind: 'text', text: ' package' },
		]);
	});
});
