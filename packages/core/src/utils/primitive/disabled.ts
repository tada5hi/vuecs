// Ported from reka-ui's `shared/disabledAttr.ts` (MIT,
// https://github.com/unovue/reka-ui) so `@vuecs/core` stays zero-dep
// beyond Vue. Internal to `VCPrimitive` / its `Slot`.

// Elements the native `disabled` attribute works on.
const NATIVE_DISABLED_TAGS = ['button', 'input', 'select', 'textarea', 'fieldset', 'option', 'optgroup'];

/**
 * Whether `tag` is a plain element name. A custom element (its name has
 * a `-`) may declare a `disabled` property defaulting to `true`, so it is
 * treated like a component: `disabled: false` is kept and no
 * `aria-disabled` is added.
 */
export function isPlainTag(tag: unknown): tag is string {
    return typeof tag === 'string' && !tag.includes('-');
}

/**
 * The `aria-disabled` to add to an element rendered with a `disabled`
 * prop. Only form controls support the native attribute, so on any other
 * plain tag (`a`, `div`, `span`, …) the state is exposed with
 * `aria-disabled="true"`. Returns `undefined` when the element isn't
 * disabled, is a native control, a component or a custom element, or
 * already carries an `aria-disabled` (pass `null` to opt out).
 */
export function ariaDisabledAttr(tag: unknown, props: Record<string, unknown>): 'true' | undefined {
    const { disabled } = props;

    if (disabled == null || disabled === false) {
        return undefined;
    }

    if (props['aria-disabled'] !== undefined || props.ariaDisabled !== undefined) {
        return undefined;
    }

    if (!isPlainTag(tag) || tag === 'template' || NATIVE_DISABLED_TAGS.includes(tag)) {
        return undefined;
    }

    return 'true';
}
