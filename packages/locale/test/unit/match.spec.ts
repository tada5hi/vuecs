import { describe, expect, it } from 'vitest';
import { matchLocale } from '../../src/match';

describe('matchLocale', () => {
    it('returns undefined for empty inputs', () => {
        expect(matchLocale([], ['en'])).toBeUndefined();
        expect(matchLocale(['en'], [])).toBeUndefined();
    });

    it('matches exactly, case-insensitively, returning the supported spelling', () => {
        expect(matchLocale(['de-at'], ['en', 'de-AT', 'de'])).toBe('de-AT');
        expect(matchLocale(['EN'], ['en'])).toBe('en');
    });

    it('prefers an exact match over an earlier primary-subtag match', () => {
        expect(matchLocale(['de-AT'], ['de', 'de-AT'])).toBe('de-AT');
    });

    it('falls back to the primary language subtag', () => {
        expect(matchLocale(['de-AT'], ['en', 'de'])).toBe('de');
        expect(matchLocale(['de'], ['en-US', 'de-DE'])).toBe('de-DE');
        expect(matchLocale(['de-CH'], ['de-DE', 'de-AT'])).toBe('de-DE');
        expect(matchLocale(['zh_TW'], ['en', 'zh-Hant'])).toBe('zh-Hant');
    });

    it('walks the preference list in order — the first matching preference wins', () => {
        expect(matchLocale(['fr', 'de', 'en'], ['en', 'de'])).toBe('de');
        // Primary-subtag match on an earlier preference beats an exact
        // match on a later one.
        expect(matchLocale(['de-AT', 'en'], ['en', 'de'])).toBe('de');
    });

    it('returns undefined when no preference matches', () => {
        expect(matchLocale(['fr', 'it'], ['en', 'de'])).toBeUndefined();
    });

    it('skips empty preferences', () => {
        expect(matchLocale(['', 'de'], ['de'])).toBe('de');
    });
});
