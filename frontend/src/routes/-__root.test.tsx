import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderRoute, cleanupRenderedRoute } from 'tests/utils/file-route-utils';

const TIMEZONE = 'Europe/Dublin';

function setResolvedTimezone(timezone: string) {
	vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
		timeZone: timezone,
	} as Intl.ResolvedDateTimeFormatOptions);
}

function clearCookies() {
	document.cookie.split(';').forEach((c) => {
		const name = c.split('=')[0].trim();
		document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
	});
}

describe('__root client timezone sync', () => {
	beforeEach(() => {
		clearCookies();
		setResolvedTimezone(TIMEZONE);
	});

	afterEach(() => {
		cleanupRenderedRoute();
		vi.restoreAllMocks();
		clearCookies();
	});

	it('sets the cookie and invalidates when no cookie is present', async () => {
		let invalidateSpy: ReturnType<typeof vi.spyOn>;

		await renderRoute({
			beforeRender: (router) => {
				invalidateSpy = vi.spyOn(router, 'invalidate');
			},
		});

		await vi.waitFor(() => {
			expect(document.cookie).toContain(`client_timezone=${TIMEZONE}`);
		});
		expect(invalidateSpy).toHaveBeenCalled();
	});

	it('corrects the cookie and invalidates when the stored timezone is wrong', async () => {
		document.cookie = 'client_timezone=America/New_York; path=/';
		let invalidateSpy: ReturnType<typeof vi.spyOn>;

		await renderRoute({
			beforeRender: (router) => {
				invalidateSpy = vi.spyOn(router, 'invalidate');
			},
		});

		await vi.waitFor(() => {
			expect(document.cookie).toContain(`client_timezone=${TIMEZONE}`);
		});
		expect(document.cookie).not.toContain('America/New_York');
		expect(invalidateSpy).toHaveBeenCalled();
	});

	it('does not invalidate when the cookie already matches', async () => {
		document.cookie = `client_timezone=${TIMEZONE}; path=/`;
		let invalidateSpy: ReturnType<typeof vi.spyOn>;

		await renderRoute({
			beforeRender: (router) => {
				invalidateSpy = vi.spyOn(router, 'invalidate');
			},
		});

		await vi.waitFor(() => {
			expect(document.cookie).toContain(`client_timezone=${TIMEZONE}`);
		});
		expect(invalidateSpy).not.toHaveBeenCalled();
	});
});
