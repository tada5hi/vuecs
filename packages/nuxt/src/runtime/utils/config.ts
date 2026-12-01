import { isObject } from '@vuecs/core';
import { isColorMode } from '@vuecs/design';
import { DEFAULT_COOKIE_OPTIONS } from './cookie-defaults';
import type { ColorMode } from '@vuecs/design';

/*
 * Guards for `runtimeConfig.public.vuecs`. The module writes well-typed
 * defaults, but `NUXT_PUBLIC_VUECS_*` environment variables override them at
 * runtime with whatever they parse to, so a value is checked where it is read
 * and falls back to the module default when it does not fit.
 */

const SAME_SITE = ['lax', 'strict', 'none'];

/** A color-mode value, or `fallback` for anything but `light` / `dark` / `system`. */
export function readColorMode(value: unknown, fallback: ColorMode = 'system'): ColorMode {
    return isColorMode(value) ? value : fallback;
}

/** A non-empty string, or `fallback`. */
export function readString(value: unknown, fallback: string): string {
    return typeof value === 'string' && value.length > 0 ? value : fallback;
}

/** The string entries of an array; anything else is an empty list. */
export function readStringArray(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0) : [];
}

/**
 * The own string-valued entries of an object, in a prototype-free record:
 * `__proto__` / `constructor` / `prototype` keys and non-string values (from
 * a corrupted cookie or env override) are dropped. Keys stay open, so a
 * palette name a third-party theme adds still passes.
 */
export function readStringRecord(value: unknown): Record<string, string> {
    const record: Record<string, string> = Object.create(null);

    if (!isObject(value)) {
        return record;
    }

    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
            continue;
        }

        if (typeof entry === 'string') {
            record[key] = entry;
        }
    }

    return record;
}

/**
 * The cookie attributes the module documents (`maxAge`, `sameSite`,
 * `domain`, `secure`, `path`). A valid value is kept; an invalid one falls
 * back to the documented default (`maxAge` 1 year, `sameSite` `lax`,
 * `path` `/`) or is left out when there is none (`domain`, `secure`).
 * Unknown keys are dropped so they never reach `useCookie`.
 */
export function readCookieOptions(value: unknown): Record<string, unknown> {
    const options: Record<string, unknown> = { ...DEFAULT_COOKIE_OPTIONS };

    if (!isObject(value)) {
        return options;
    }

    const raw = value as Record<string, unknown>;

    if (typeof raw.maxAge === 'number' && Number.isFinite(raw.maxAge) && raw.maxAge >= 0) {
        options.maxAge = raw.maxAge;
    }

    if (typeof raw.sameSite === 'boolean' || (typeof raw.sameSite === 'string' && SAME_SITE.includes(raw.sameSite))) {
        options.sameSite = raw.sameSite;
    }

    if (typeof raw.secure === 'boolean') {
        options.secure = raw.secure;
    }

    if (typeof raw.domain === 'string' && raw.domain.length > 0) {
        options.domain = raw.domain;
    }

    if (typeof raw.path === 'string' && raw.path.length > 0) {
        options.path = raw.path;
    }

    return options;
}
