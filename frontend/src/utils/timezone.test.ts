import { describe, it, expect, beforeEach } from 'vitest';
import { getStoredTimezone, setClientTimezoneCookie, hasClientTimezone } from 'utils/timezone';

function clearCookies() {
	document.cookie.split(';').forEach((c) => {
		const name = c.split('=')[0].trim();
		if (name) {
			document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
		}
	});
}

describe('getStoredTimezone', () => {
	beforeEach(() => {
		clearCookies();
	});

	it('returns null when no client_timezone cookie is present', () => {
		expect(getStoredTimezone()).toBeNull();
	});

	it('returns the stored value when the cookie is present', () => {
		document.cookie = 'client_timezone=Europe/Dublin; path=/';
		expect(getStoredTimezone()).toBe('Europe/Dublin');
	});

	it('decodes a percent-encoded value', () => {
		document.cookie = `client_timezone=${encodeURIComponent('America/New_York')}; path=/`;
		expect(getStoredTimezone()).toBe('America/New_York');
	});

	it('does not match a value embedded inside a different cookie', () => {
		document.cookie = 'other=xclient_timezone=fake; path=/';
		expect(getStoredTimezone()).toBeNull();
	});

	it('finds the cookie regardless of position among multiple cookies', () => {
		document.cookie = 'a=1; path=/';
		document.cookie = 'client_timezone=Europe/Dublin; path=/';
		document.cookie = 'b=2; path=/';
		expect(getStoredTimezone()).toBe('Europe/Dublin');
	});
});

describe('setClientTimezoneCookie', () => {
	beforeEach(() => {
		clearCookies();
	});

	it('writes the resolved Intl timezone to the cookie', () => {
		const expected = Intl.DateTimeFormat().resolvedOptions().timeZone;
		setClientTimezoneCookie();
		expect(getStoredTimezone()).toBe(expected);
	});
});

describe('hasClientTimezone (client)', () => {
	beforeEach(() => {
		clearCookies();
	});

	it('returns false when the cookie is absent', () => {
		expect(hasClientTimezone()).toBe(false);
	});

	it('returns true when the cookie is present', () => {
		document.cookie = 'client_timezone=Europe/Dublin; path=/';
		expect(hasClientTimezone()).toBe(true);
	});
});
