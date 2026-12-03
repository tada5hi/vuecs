import { isObject } from '../object';

// Ported from reka-ui's `Primitive/Primitive.ts` (MIT,
// https://github.com/unovue/reka-ui) — `hasTemplate` / `isTemplateObject` /
// `isSafeTag` / `isUnsafeAs` / `warnUnsafeAs`. Internal to `VCPrimitive`.
//
// vuecs delta: `as` also accepts a plain function (functional component).
// A function is never a template object, so it always passes.

// JSON-shaped values Vue would still render as a component: an object with a
// `template` anywhere in its `extends` / `mixins` chain, or a VNode / built-in
// / reactive marker, and no `render`, `ssrRender` or `setup` of its own. Vue's
// full build compiles a merged `template` even when a mixin provides `render`,
// so only the component's own functions count.
function hasTemplate(value: unknown): boolean {
    if (!isObject(value)) {
        return false;
    }

    return !!value.template ||
        hasTemplate(value.extends) ||
        (Array.isArray(value.mixins) && value.mixins.some(hasTemplate));
}

export function isTemplateObject(value: unknown): boolean {
    if (
        !isObject(value) ||
        typeof value.render === 'function' ||
        typeof value.ssrRender === 'function' ||
        typeof value.setup === 'function'
    ) {
        return false;
    }

    // The built-ins carry functions (`process`), plain data never does. Vue
    // unwraps an owned `__v_raw` in development; a real reactive proxy doesn't
    // own it.
    const isMarker = !!(
        value.__v_isVNode ||
        value.__isTeleport ||
        value.__isSuspense ||
        value.__isKeepAlive ||
        Object.hasOwn(value, '__v_raw')
    );

    if (isMarker) {
        const hasFunction = Object.values(value).some((item) => typeof item === 'function');

        if (!hasFunction) {
            return true;
        }
    }

    return hasTemplate(value);
}

// A string that isn't a plain tag name (`img src=x onerror=…`) ends up as raw
// markup in the opening tag, and the blocked tags run or load code from their
// content or attributes. `style` stays allowed. Custom element names (they
// contain a `-`) may also use `_` and `.`. Each pattern is linear, so a long
// `as` can't make the check backtrack.
const TAG_NAME = /^[a-z][\w.-]*$/i;
const BLOCKED_TAG = /^(?:script|iframe|frame|frameset|object|embed|applet|base|link|meta|noscript)$/i;
const CUSTOM_ELEMENT_ONLY_CHAR = /[_.]/;

export function isSafeTag(value: string): boolean {
    if (!TAG_NAME.test(value) || BLOCKED_TAG.test(value)) {
        return false;
    }

    return value.includes('-') || !CUSTOM_ELEMENT_ONLY_CHAR.test(value);
}

export function isUnsafeAs(value: unknown): boolean {
    return typeof value === 'string' ? !isSafeTag(value) : isTemplateObject(value);
}

let warnedTags: Set<string> | undefined;
let warnedObjects: WeakSet<object> | undefined;

/**
 * Dev-only warning, once per value. `globalThis.process` is the safe lookup
 * in browser ESM builds where `process` isn't a global.
 */
export function warnUnsafeAs(value: unknown): void {
    if ((globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV === 'production') {
        return;
    }

    if (typeof value === 'string') {
        warnedTags ??= new Set();

        if (warnedTags.has(value)) {
            return;
        }

        warnedTags.add(value);
        // eslint-disable-next-line no-console
        console.warn(`[vuecs] VCPrimitive: ignored unsafe \`as\` value ${JSON.stringify(value)} and rendered a \`div\` instead. Use a plain tag name that doesn't run or load code (not \`script\`, \`iframe\`, \`object\`, …).`);

        return;
    }

    if (!isObject(value)) {
        return;
    }

    warnedObjects ??= new WeakSet();

    if (warnedObjects.has(value)) {
        return;
    }

    warnedObjects.add(value);
    // eslint-disable-next-line no-console
    console.warn('[vuecs] VCPrimitive: ignored an `as` object without its own `render` or `setup` function (a template-only object, a VNode or a built-in) and rendered a `div` instead. Pass a compiled component.', value);
}
