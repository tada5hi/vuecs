// Module-scoped, so the package needs no `@types/node`.
declare const process: { env: { NODE_ENV?: string } } | undefined;

/**
 * `true` outside a production build. Guard dev-only warnings with it.
 *
 * Bundlers replace the literal `process.env.NODE_ENV` at build time (the
 * expression Vue's esm-bundler build relies on), so in a production build
 * this returns `false`. Unbundled ESM, where `process` is not defined,
 * reads as production.
 */
export function isDevEnvironment(): boolean {
    return typeof process === 'undefined' ?
        false :
        process.env.NODE_ENV !== 'production';
}
