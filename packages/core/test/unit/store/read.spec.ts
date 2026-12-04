import { describe, expect, it } from 'vitest';
import { readStoreValue } from '../../../src';

describe('readStoreValue', () => {
    it('reads an own value', () => {
        expect(readStoreValue({ q: 'x' }, 'q')).toBe('x');
    });

    it('reads a missing key as empty', () => {
        expect(readStoreValue({}, 'q')).toBe('');
    });

    it('does not read inherited properties', () => {
        expect(readStoreValue({}, 'toString')).toBe('');
        expect(readStoreValue({}, '__proto__')).toBe('');
    });
});
