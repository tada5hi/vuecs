import { describe, expect, it } from 'vitest';
import {
    readColorMode,
    readCookieOptions,
    readString,
    readStringArray,
    readStringRecord,
} from '../../src/runtime/utils/config';

// `NUXT_PUBLIC_VUECS_*` overrides reach these readers as whatever the env
// value parses to, so each one is exercised with malformed input (#1813).
describe('runtime config guards', () => {
    it('readColorMode keeps light / dark / system and falls back otherwise', () => {
        expect(readColorMode('dark')).toBe('dark');
        expect(readColorMode('system')).toBe('system');
        expect(readColorMode('purple')).toBe('system');
        expect(readColorMode(1, 'light')).toBe('light');
        expect(readColorMode(undefined)).toBe('system');
    });

    it('readString accepts non-empty strings only', () => {
        expect(readString('de-DE', 'en-US')).toBe('de-DE');
        expect(readString('', 'en-US')).toBe('en-US');
        expect(readString(42, 'en-US')).toBe('en-US');
    });

    it('readStringArray keeps the string entries of an array', () => {
        expect(readStringArray(['en', 'de'])).toEqual(['en', 'de']);
        expect(readStringArray(['en', 3, '', null, 'fr'])).toEqual(['en', 'fr']);
        expect(readStringArray('en,de')).toEqual([]);
        expect(readStringArray(undefined)).toEqual([]);
    });

    it('readStringRecord keeps own string values and drops prototype keys', () => {
        const record = readStringRecord(JSON.parse('{"primary":"blue","neutral":3,"__proto__":{"x":"y"},"constructor":"c"}'));

        expect({ ...record }).toEqual({ primary: 'blue' });
        expect(Object.getPrototypeOf(record)).toBeNull();
        expect({ ...readStringRecord('blue') }).toEqual({});
        expect({ ...readStringRecord(['blue']) }).toEqual({});
    });

    const DEFAULTS = {
        maxAge: 60 * 60 * 24 * 365, 
        sameSite: 'lax', 
        path: '/', 
    };

    it('readCookieOptions keeps documented attributes with the right type', () => {
        expect(readCookieOptions({
            maxAge: 3600,
            sameSite: 'strict',
            secure: true,
            domain: '.example.com',
            path: '/app',
        })).toEqual({
            maxAge: 3600,
            sameSite: 'strict',
            secure: true,
            domain: '.example.com',
            path: '/app',
        });

        expect(readCookieOptions({ sameSite: false })).toEqual({ ...DEFAULTS, sameSite: false });
    });

    it('readCookieOptions restores the documented default for an invalid attribute, keeping valid siblings', () => {
        // e.g. NUXT_PUBLIC_VUECS_COOKIE_MAX_AGE=abc must not turn the preference into a session cookie
        expect(readCookieOptions({ maxAge: 'abc', domain: '.example.com' })).toEqual({ ...DEFAULTS, domain: '.example.com' });
        expect(readCookieOptions({ maxAge: -1 })).toEqual(DEFAULTS);
        expect(readCookieOptions({ maxAge: Infinity })).toEqual(DEFAULTS);
        expect(readCookieOptions({ sameSite: 'sometimes', maxAge: 60 })).toEqual({ ...DEFAULTS, maxAge: 60 });
    });

    it('readCookieOptions drops unknown and default-less invalid attributes', () => {
        expect(readCookieOptions({
            secure: 'yes',
            domain: '',
            path: 7,
            httpOnly: true,
            encode: 'x',
        })).toEqual(DEFAULTS);
        expect(readCookieOptions('lax')).toEqual(DEFAULTS);
        expect(readCookieOptions(undefined)).toEqual(DEFAULTS);
    });
});
