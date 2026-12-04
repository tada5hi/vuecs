import { describe, expect, it } from 'vitest';
import { storeParam } from '../../../src';

describe('storeParam.string', () => {
    const param = storeParam.string();

    it('reads the raw value, empty when unset', () => {
        expect(param.parse('')).toBe('');
        expect(param.parse('a')).toBe('a');
    });

    it('writes the value as is', () => {
        expect(param.serialize('a')).toBe('a');
        expect(param.serialize('')).toBe('');
    });
});

describe('storeParam.number', () => {
    const param = storeParam.number();

    it('reads finite numbers', () => {
        expect(param.parse('5')).toBe(5);
        expect(param.parse('-1.5')).toBe(-1.5);
        expect(param.parse('0')).toBe(0);
    });

    it('reads unset and invalid input as undefined', () => {
        expect(param.parse('')).toBeUndefined();
        expect(param.parse('abc')).toBeUndefined();
        expect(param.parse('Infinity')).toBeUndefined();
        expect(param.parse('-Infinity')).toBeUndefined();
        expect(param.parse(' 5')).toBeUndefined();
        expect(param.parse('5 ')).toBeUndefined();
    });

    it('writes undefined as empty', () => {
        expect(param.serialize(undefined)).toBe('');
        expect(param.serialize(3)).toBe('3');
        expect(param.serialize(0)).toBe('0');
    });

    it('writes a non-finite number as empty', () => {
        expect(param.serialize(NaN)).toBe('');
        expect(param.serialize(Infinity)).toBe('');
    });

    describe('with a default', () => {
        const withDefault = storeParam.number({ default: 1 });

        it('reads unset and invalid input as the default', () => {
            expect(withDefault.parse('')).toBe(1);
            expect(withDefault.parse('x')).toBe(1);
            expect(withDefault.parse('4')).toBe(4);
        });

        it('writes the default as empty', () => {
            expect(withDefault.serialize(1)).toBe('');
            expect(withDefault.serialize(2)).toBe('2');
        });
    });
});

describe('storeParam.boolean', () => {
    const param = storeParam.boolean();

    it('reads true and false', () => {
        expect(param.parse('true')).toBe(true);
        expect(param.parse('false')).toBe(false);
    });

    it('reads anything else as undefined', () => {
        expect(param.parse('')).toBeUndefined();
        expect(param.parse('1')).toBeUndefined();
        expect(param.parse('TRUE')).toBeUndefined();
    });

    it('writes true, false and undefined', () => {
        expect(param.serialize(true)).toBe('true');
        expect(param.serialize(false)).toBe('false');
        expect(param.serialize(undefined)).toBe('');
    });
});

describe('storeParam.enum', () => {
    const param = storeParam.enum(['a', 'b']);

    it('reads a listed value', () => {
        expect(param.parse('a')).toBe('a');
        expect(param.parse('b')).toBe('b');
    });

    it('reads an unlisted value as undefined', () => {
        expect(param.parse('c')).toBeUndefined();
        expect(param.parse('')).toBeUndefined();
        expect(param.parse('toString')).toBeUndefined();
    });

    it('writes undefined as empty', () => {
        expect(param.serialize('a')).toBe('a');
        expect(param.serialize(undefined)).toBe('');
    });
});

describe('storeParam.array', () => {
    const param = storeParam.array();

    it('splits on the separator and drops empty entries', () => {
        expect(param.parse('')).toEqual([]);
        expect(param.parse('a,,b')).toEqual(['a', 'b']);
        expect(param.parse('a, b')).toEqual(['a', ' b']);
    });

    it('joins and drops empty entries', () => {
        expect(param.serialize(['a', '', 'b'])).toBe('a,b');
        expect(param.serialize([])).toBe('');
    });

    it('takes another separator', () => {
        const piped = storeParam.array({ separator: '|' });

        expect(piped.parse('a|b')).toEqual(['a', 'b']);
        expect(piped.serialize(['a', 'b'])).toBe('a|b');
    });
});
