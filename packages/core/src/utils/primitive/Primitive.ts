import { defineComponent, h } from 'vue';
import type { Component, PropType } from 'vue';
import { ariaDisabledAttr } from './disabled';
import { isUnsafeAs, warnUnsafeAs } from './safe-as';
import { Slot } from './Slot';
import type { AsTag } from './types';

// Self-closing tags can't carry a default slot under SSR hydration — Reka
// special-cases the same list. Keep the source of truth here so it doesn't
// drift if the upstream list changes.
const SELF_CLOSING_TAGS = ['area', 'img', 'input'];

/**
 * Generic `as` / `asChild` building block for themable elements.
 *
 * Ported from reka-ui's `Primitive` (MIT, https://github.com/unovue/reka-ui)
 * so `@vuecs/core` keeps zero runtime deps beyond Vue 3 — downstream component
 * libraries that build on top of vuecs use this without taking a direct
 * `reka-ui` dependency.
 *
 * - `as="span"` (etc) renders the named tag. Defaults to `"div"`.
 * - `as={Component}` renders the given Vue component.
 * - `asChild` switches to slot-merge mode: the first non-comment slot child
 *   is cloned and the wrapper's attrs are merged onto it (consumer's child
 *   props win on conflict).
 * - Self-closing tags (`area`, `img`, `input`) short-circuit the default slot
 *   to avoid an SSR hydration mismatch.
 * - An unsafe `as` (a string that isn't a plain tag name, a code-running tag
 *   like `script` / `iframe`, or a template-only / JSON-shaped object) renders
 *   a `div` instead, with a dev-only warning.
 * - A `disabled` attr on a plain tag without native `disabled` support (`a`,
 *   `div`, `span`, …) also renders `aria-disabled="true"`, unless an
 *   `aria-disabled` is already set. Semantics only — clicks aren't blocked.
 */
export const VCPrimitive = defineComponent({
    name: 'VCPrimitive',
    inheritAttrs: false,
    props: {
        asChild: {
            type: Boolean,
            default: false,
        },
        as: {
            type: [String, Object, Function] as PropType<AsTag | Component>,
            default: 'div',
        },
    },
    setup(props, { attrs, slots }) {
        const asTag = props.asChild ? 'template' : props.as;

        if (typeof asTag === 'string' && SELF_CLOSING_TAGS.includes(asTag)) {
            return () => {
                const ariaDisabled = ariaDisabledAttr(asTag, attrs);

                return h(asTag, ariaDisabled ? { ...attrs, 'aria-disabled': ariaDisabled } : attrs);
            };
        }

        if (asTag !== 'template') {
            return () => {
                const unsafe = isUnsafeAs(props.as);

                if (unsafe) {
                    warnUnsafeAs(props.as);
                }

                const tag = unsafe ? 'div' : props.as;
                // Native `disabled` only works on form controls, so expose it
                // with `aria-disabled` elsewhere.
                const ariaDisabled = ariaDisabledAttr(tag, attrs);

                return h(
                    tag,
                    ariaDisabled ? { ...attrs, 'aria-disabled': ariaDisabled } : attrs,
                    { default: slots.default },
                );
            };
        }

        return () => h(Slot, attrs, { default: slots.default });
    },
});
