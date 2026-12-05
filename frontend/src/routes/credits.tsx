// oxlint-disable react/only-export-components
import { createFileRoute } from '@tanstack/react-router';
import { createElement, type ReactNode } from 'react';
import Layout from 'components/shared/layout/Layout';
import { parseBlocks, parseInline, type Block } from 'utils/markdown';
import creditsSource from '../../../CREDITS.md?raw';
import { creditsBody, inlineCode, list, notice } from './-credits.css';

export const Route = createFileRoute('/credits')({
	component: RouteComponent,
});

const blocks = parseBlocks(creditsSource);
const headingIndex = blocks.findIndex((block) => block.kind === 'heading');
const firstHeading = blocks[headingIndex];
const titleText = firstHeading?.kind === 'heading' ? firstHeading.text : 'Credits';
const bodyBlocks = headingIndex >= 0 ? blocks.slice(headingIndex + 1) : blocks;

const Inline = ({ text }: { text: string }) => (
	<>
		{parseInline(text).map((part, i) => {
			if (part.kind === 'link') {
				return (
					<a
						key={i}
						href={part.href}
						rel='noopener noreferrer'
					>
						{part.text}
					</a>
				);
			}
			if (part.kind === 'code') {
				return (
					<code
						key={i}
						className={inlineCode}
					>
						{part.text}
					</code>
				);
			}
			return part.text;
		})}
	</>
);

const Blocks = ({ blocks }: { blocks: Block[] }) => (
	<>
		{blocks.map((block, i) => {
			switch (block.kind) {
				case 'heading':
					return createElement(`h${block.level}`, { key: i }, <Inline text={block.text} />);
				case 'list':
					return (
						<ul
							key={i}
							className={list}
						>
							{block.items.map((item, j) => (
								<li key={j}>
									<Inline text={item} />
								</li>
							))}
						</ul>
					);
				case 'code':
					return (
						<pre
							key={i}
							className={notice}
						>
							{block.text}
						</pre>
					);
				case 'paragraph':
					return (
						<p key={i}>
							<Inline text={block.text} />
						</p>
					);
			}
		})}
	</>
);

const Content = ({ children }: { children: ReactNode }) => (
	<div className={creditsBody}>{children}</div>
);

function RouteComponent() {
	return (
		<Layout
			title={<h1>{titleText}</h1>}
			content={
				<Content>
					<Blocks blocks={bodyBlocks} />
				</Content>
			}
		/>
	);
}
