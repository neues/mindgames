export type Block =
	| { kind: 'heading'; level: number; text: string }
	| { kind: 'paragraph'; text: string }
	| { kind: 'list'; items: string[] }
	| { kind: 'code'; text: string };

export type Inline =
	| { kind: 'text'; text: string }
	| { kind: 'link'; text: string; href: string }
	| { kind: 'code'; text: string };

const INLINE = /\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`/g;
const HEADING = /^(#{1,6})\s+(.*)$/;
const INDENTED = /^\s+\S/;

/** Splits markdown into the block types used by the credits document. */
export function parseBlocks(source: string): Block[] {
	const lines = source.replace(/\r\n/g, '\n').split('\n');
	const blocks: Block[] = [];
	let paragraph: string[] = [];
	let list: string[] = [];

	const flushParagraph = () => {
		if (paragraph.length > 0) {
			blocks.push({ kind: 'paragraph', text: paragraph.join(' ') });
			paragraph = [];
		}
	};
	const flushList = () => {
		if (list.length > 0) {
			blocks.push({ kind: 'list', items: list });
			list = [];
		}
	};

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];

		if (line.startsWith('```')) {
			flushParagraph();
			flushList();
			const body: string[] = [];
			for (i++; i < lines.length && !lines[i].startsWith('```'); i++) {
				body.push(lines[i]);
			}
			blocks.push({ kind: 'code', text: body.join('\n') });
			continue;
		}

		const heading = HEADING.exec(line);
		if (heading) {
			flushParagraph();
			flushList();
			blocks.push({ kind: 'heading', level: heading[1].length, text: heading[2] });
			continue;
		}

		if (line.startsWith('- ')) {
			flushParagraph();
			list.push(line.slice(2).trim());
			continue;
		}

		if (list.length > 0 && INDENTED.test(line)) {
			list[list.length - 1] += ` ${line.trim()}`;
			continue;
		}

		if (line.trim() === '') {
			flushParagraph();
			flushList();
			continue;
		}

		flushList();
		paragraph.push(line.trim());
	}

	flushParagraph();
	flushList();
	return blocks;
}

/** Splits a line into text, link and code segments. */
export function parseInline(text: string): Inline[] {
	const parts: Inline[] = [];
	let last = 0;
	for (const match of text.matchAll(INLINE)) {
		const start = match.index;
		if (start > last) {
			parts.push({ kind: 'text', text: text.slice(last, start) });
		}
		if (match[1] === undefined) {
			parts.push({ kind: 'code', text: match[3] });
		} else {
			parts.push({ kind: 'link', text: match[1], href: match[2] });
		}
		last = start + match[0].length;
	}
	if (last < text.length) {
		parts.push({ kind: 'text', text: text.slice(last) });
	}
	return parts;
}
