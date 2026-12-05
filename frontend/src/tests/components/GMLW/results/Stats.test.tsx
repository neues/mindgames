import { expect, test, describe } from 'vitest';
import { render } from 'tests/utils/GMLWRender';
import Stats from 'components/GMLW/results/Stats';
import { mockStatsData } from 'tests/mocks/GMLW/gmlwContext';

describe('Stats', () => {
	test('renders stats data', async () => {
		const view = await render(<Stats statsData={mockStatsData} />);

		await expect.element(view.getByText(/3 Day Streak/)).toBeVisible();
		await expect.element(view.getByText(/80%/)).toBeVisible();
		await expect.element(view.getByText(/8 Words Solved/)).toBeVisible();
		await expect.element(view.getByText(/10 Games Played/)).toBeVisible();
		await expect.element(view.getByText(/3.5 Average Attempts/)).toBeVisible();
		await expect.element(view.getByText(/Guess Distribution/)).toBeVisible();
	});
});
