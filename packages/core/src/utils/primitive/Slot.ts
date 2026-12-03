import {
    Comment,
    cloneVNode,
    defineComponent,
    mergeProps,
} from 'vue';
import { ariaDisabledAttr, isPlainTag } from './disabled';
import { renderSlotFragments } from './render-slot-fragments';

/**
 * Internal helper component used by `Primitive` to implement the `asChild`
 * pattern — clones the first non-comment child of the default slot and merges
 * the wrapper's attrs onto it. Multi-child slots return every child unchanged
 * apart from the first, which carries the merged attrs. A disabled plain
 * non-control child gets `aria-disabled="true"`; `disabled: false` is dropped
 * from a plain child.
 *
 * Mirrors reka-ui's `Slot` (MIT, https://github.com/unovue/reka-ui) so
 * `@vuecs/core` stays zero-dep beyond Vue. Not part of the public API of
 * `@vuecs/core` — keep usage internal to `Primitive`.
 */
export const Slot = defineComponent({
    name: 'VCPrimitiveSlot',
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
        return () => {
            if (!slots.default) {
                return null;
            }

            const children = renderSlotFragments(slots.default());
            const firstNonCommentChildrenIndex = children.findIndex(
                (child) => child.type !== Comment,
            );

            if (firstNonCommentChildrenIndex === -1) {
                return children;
            }

            const firstNonCommentChildren = children[firstNonCommentChildrenIndex];

            // `mergeProps(attrs, child.props)` — child props take precedence
            // over wrapper attrs on conflict, so consumer class on the slot
            // child wins. `cloneVNode(node, attrs)` reverses that precedence;
            // we have to merge manually first.
            const mergedProps = firstNonCommentChildren.props ?
                mergeProps(attrs, firstNonCommentChildren.props) :
                attrs;

            // `vnode.ref` already holds the consumer's ref, normalized against
            // the consumer's instance when their render fn called `h()`. Keep
            // `ref` out of the merged props so cloneVNode doesn't re-normalize
            // it against Slot's instance. Drop it from this fresh copy only —
            // never from the child's own props: a compiled template hoists a
            // static props object (`{ ref: "x", class: "y" }`) and shares it
            // across every instance and render, so deleting it there unbinds
            // the ref everywhere else (reka-ui #3342). `attrs` never holds a
            // `ref`, so it is left alone.
            if (mergedProps !== attrs) {
                delete mergedProps.ref;
            }

            const cloned = cloneVNode(
                { ...firstNonCommentChildren, props: {} },
                mergedProps,
            );

            // cloneVNode merged into a new props object, so editing it touches
            // neither `attrs` nor the child's props.
            if (cloned.props) {
                // A wrapper may forward `disabled: false` without seeing the
                // element. A plain tag would render it as an attribute, so drop
                // it there; a custom element keeps it (it may default
                // `disabled` to `true`).
                if (cloned.props.disabled === false && isPlainTag(cloned.type)) {
                    cloned.props.disabled = undefined;
                }

                // Native `disabled` only works on form controls; on any other
                // plain tag expose the state with `aria-disabled`, unless the
                // wrapper or the child already sets one.
                const ariaDisabled = ariaDisabledAttr(cloned.type, cloned.props);

                if (ariaDisabled) {
                    cloned.props['aria-disabled'] = ariaDisabled;
                }
            }

            if (children.length === 1) {
                return cloned;
            }

            children[firstNonCommentChildrenIndex] = cloned;

            return children;
        };
    },
});
