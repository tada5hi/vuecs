import { describe, expect, it } from 'vitest';
import { FILTER_VALUE_SEPARATOR, joinFilterValues, splitFilterValues } from '../../src';

describe('splitFilterValues / joinFilterValues', () => {
    it('splits on the separator and drops empty entries', () => {
        expect(FILTER_VALUE_SEPARATOR).toBe(',');
        expect(splitFilterValues('')).toEqual([]);
        expect(splitFilterValues('a')).toEqual(['a']);
        expect(splitFilterValues('a,b')).toEqual(['a', 'b']);
        expect(splitFilterValues(',a,,b,')).toEqual(['a', 'b']);
        expect(splitFilterValues('a, b')).toEqual(['a', ' b']);
        expect(splitFilterValues('a|b,c', '|')).toEqual(['a', 'b,c']);
    });

    it('joins with the separator and drops empty values', () => {
        expect(joinFilterValues([])).toBe('');
        expect(joinFilterValues(['a'])).toBe('a');
        expect(joinFilterValues(['a', '', 'b'])).toBe('a,b');
        expect(joinFilterValues(['a', 'b'], '|')).toBe('a|b');
    });

    it('round-trips', () => {
        expect(joinFilterValues(splitFilterValues('identity,entity'))).toBe('identity,entity');
        expect(splitFilterValues(joinFilterValues(['identity', 'entity'], ';'), ';')).toEqual(['identity', 'entity']);
    });
});
