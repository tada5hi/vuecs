/**
 * Documented cookie attribute defaults (1 year, `lax`, `/`). Shared by the
 * module (build time) and the runtime config guards, which restore them when
 * an env override is invalid. Kept dependency-free so `module.ts` can import it.
 */
export const DEFAULT_COOKIE_OPTIONS = Object.freeze({
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax' as const,
    path: '/',
});
