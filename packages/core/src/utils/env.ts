// Module-scoped, so the package needs no `@types/node`.
// It may be undeclared at runtime (unbundled browser ESM); the read is guarded by try/catch.
declare const process: { env: { NODE_ENV?: string } };

/**
 * `true` outside a production build. Guard dev-only warnings with it.
 *
 * Bundlers replace the literal `process.env.NODE_ENV` at build time (the
 * expression Vue's esm-bundler build relies on), and Vite's dev server does
 * the same for browser modules, so the check must read that literal and
 * nothing else: a `typeof process` guard is not replaced and would read as
 * production in the browser, where no `process` global exists. Unbundled
 * ESM, where `process` is not defined, reads as production.
 */
export function isDevEnvironment(): boolean {
    try {
        return process.env.NODE_ENV !== 'production';
    } catch {
        return false;
    }
}
