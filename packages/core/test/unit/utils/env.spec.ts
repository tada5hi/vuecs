import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { isDevEnvironment } from '../../../src';

describe('isDevEnvironment', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
    });

    it('should be true outside production', () => {
        vi.stubEnv('NODE_ENV', 'development');

        expect(isDevEnvironment()).toBe(true);
    });

    it('should be false in production', () => {
        vi.stubEnv('NODE_ENV', 'production');

        expect(isDevEnvironment()).toBe(false);
    });

    it('should be false where process is not defined', () => {
        vi.stubGlobal('process', undefined);

        expect(isDevEnvironment()).toBe(false);
    });
});
