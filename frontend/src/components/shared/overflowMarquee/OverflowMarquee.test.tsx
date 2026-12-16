import { expect, test, describe } from 'vitest';
import { render } from 'tests/utils/GMLWRender';
import OverflowMarquee from 'components/shared/overflowMarquee/OverflowMarquee';

const SHORT = 'Luke';
const LONG = '_xXAlbertEinsteinXx_';

const Box = ({ children }: { children: React.ReactNode }) => (
	<div
		data-testid='box'
		style={{ width: '120px' }}
	>
		{children}
	</div>
);

describe('OverflowMarquee', () => {
	test('renders short text', async () => {
		const view = await render(
			<Box>
				<OverflowMarquee>{SHORT}</OverflowMarquee>
			</Box>
		);
		await expect.element(view.getByText(SHORT)).toBeVisible();
	});

	test('renders long text', async () => {
		const view = await render(
			<Box>
				<OverflowMarquee>{LONG}</OverflowMarquee>
			</Box>
		);
		await expect.element(view.getByText(LONG)).toBeVisible();
	});

	test('short text adds no extra DOM', async () => {
		const view = await render(
			<Box>
				<OverflowMarquee>{SHORT}</OverflowMarquee>
			</Box>
		);
		await expect.element(view.getByText(SHORT)).toBeVisible();
		await expect.poll(() => view.getByTestId('box').element().children.length).toBe(0);
	});

	test('long text mounts the marquee DOM', async () => {
		const view = await render(
			<Box>
				<OverflowMarquee>{LONG}</OverflowMarquee>
			</Box>
		);
		await expect.element(view.getByText(LONG)).toBeVisible();
		await expect.poll(() => view.getByTestId('box').element().children.length).toBeGreaterThan(0);
	});

	test('short text has no marquee effect', async () => {
		const view = await render(
			<Box>
				<OverflowMarquee>{SHORT}</OverflowMarquee>
			</Box>
		);
		await expect.element(view.getByText(SHORT)).toBeVisible();
		expect(view.getByTestId('box').element().getAnimations({ subtree: true }).length).toBe(0);
	});

	test('long text has the marquee effect', async () => {
		const view = await render(
			<Box>
				<OverflowMarquee>{LONG}</OverflowMarquee>
			</Box>
		);
		const box = view.getByTestId('box').element();
		await expect.poll(() => box.getAnimations({ subtree: true }).length).toBeGreaterThan(0);

		const text = view.getByText(LONG);
		const start = text.element().getBoundingClientRect().left;
		for (const animation of box.getAnimations({ subtree: true })) animation.currentTime = 6000;
		expect(text.element().getBoundingClientRect().left).toBeLessThan(start);
	});
});
