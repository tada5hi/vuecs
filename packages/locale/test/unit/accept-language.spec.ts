import { describe, expect, it } from 'vitest';
import { parseAcceptLanguage } from '../../src/accept-language';

describe('parseAcceptLanguage', () => {
    it('returns an empty list for a missing header', () => {
        expect(parseAcceptLanguage()).toEqual([]);
        expect(parseAcceptLanguage(null)).toEqual([]);
        expect(parseAcceptLanguage('')).toEqual([]);
    });

    it('returns the full list ranked by q weight', () => {
        expect(parseAcceptLanguage('fr;q=0.5, de;q=0.9, en')).toEqual(['en', 'de', 'fr']);
        expect(parseAcceptLanguage('fr, de;q=0.9')).toEqual(['fr', 'de']);
    });

    it('keeps header order for equal weights', () => {
        expect(parseAcceptLanguage('de-DE, de, en;q=0.8, fr;q=0.8')).toEqual(['de-DE', 'de', 'en', 'fr']);
    });

    it('drops the wildcard and empty entries', () => {
        expect(parseAcceptLanguage('*, de;q=0.5, ,')).toEqual(['de']);
    });

    it('drops q=0 ("not acceptable") and unparsable weights', () => {
        expect(parseAcceptLanguage('fr;q=abc, de;q=0.1')).toEqual(['de']);
        expect(parseAcceptLanguage('fr, de;q=0')).toEqual(['fr']);
        expect(parseAcceptLanguage('de;q=0.0')).toEqual([]);
    });

    it('matches the q parameter name case-insensitively', () => {
        expect(parseAcceptLanguage('de;Q=0, en;q=0.8')).toEqual(['en']);
        expect(parseAcceptLanguage('fr;Q=0.2, de')).toEqual(['de', 'fr']);
    });

    it('ignores parameters other than q', () => {
        expect(parseAcceptLanguage('fr;x=1;q=0.2, de')).toEqual(['de', 'fr']);
    });
});
