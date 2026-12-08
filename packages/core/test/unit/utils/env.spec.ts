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

    it('should be true in a browser dev build that replaced process.env.NODE_ENV', () => {
        // Vite's dev server (and other bundlers) rewrite only the literal
        // `process.env.NODE_ENV`; the browser has no `process` global.
        const replaced = isDevEnvironment.toString().replaceAll('process.env.NODE_ENV', '"development"');
        // eslint-disable-next-line no-new-func -- evaluates the rewritten function body as a bundler would serve it
        const fn = new Function(`return (${replaced});`)() as () => boolean;

        vi.stubGlobal('process', undefined);

        expect(fn()).toBe(true);
    });
});
