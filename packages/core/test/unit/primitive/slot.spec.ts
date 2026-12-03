// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
    defineComponent,
    h,
    nextTick,
    ref,
} from 'vue';
import type { VNode } from 'vue';
import { mount } from '@vue/test-utils';
import { VCPrimitive } from '../../../src';
import AsChildRef from './fixtures/AsChildRef.vue';

// `Slot` is intentionally not exported from the package barrel — exercise it
// through `<VCPrimitive :as-child>` instead, which is its only consumption
// site inside vuecs.
describe('Slot (via VCPrimitive asChild)', () => {
    it('returns null when no default slot is provided', () => {
        const wrapper = mount(VCPrimitive, { props: { asChild: true } });

        // No element rendered; the test-utils root resolves to a comment node.
        expect(wrapper.element.nodeType).toBe(Node.COMMENT_NODE);
    });

    it('merges wrapper attrs into the cloned child', () => {
        const wrapper = mount(defineComponent({
            setup() {
                return () => h(
                    VCPrimitive,
                    {
                        asChild: true,
                        id: 'x',
                        class: 'wrap',
                    },
                    { default: () => h('button', { type: 'button', class: 'child' }, 'go') },
                );
            },
        }));

        expect(wrapper.element.tagName).toBe('BUTTON');
        expect((wrapper.element as HTMLButtonElement).type).toBe('button');
        expect(wrapper.element.id).toBe('x');
        expect(wrapper.element.className).toContain('wrap');
        expect(wrapper.element.className).toContain('child');
    });

    it('composes classes from wrapper and child; child wins on non-class attr conflict', () => {
        // mergeProps concatenates `class` lists in order, so both classes
        // appear on the final element. For non-class attrs (here `id`),
        // mergeProps(attrs, child.props) means the child's value wins —
        // this regression-pins the explicit-merge call site that reverses
        // the precedence cloneVNode(node, attrs) would otherwise apply.
        const wrapper = mount(defineComponent({
            setup() {
                return () => h(
                    VCPrimitive,
                    {
                        asChild: true,
                        class: 'foo',
                        id: 'wrapper-id',
                    },
                    { default: () => h('div', { class: 'bar', id: 'child-id' }) },
                );
            },
        }));

        expect(wrapper.element.className).toContain('foo');
        expect(wrapper.element.className).toContain('bar');
        // Non-class attr: child's `id` wins.
        expect(wrapper.element.id).toBe('child-id');
    });

    it('unwraps Fragment vnodes (e.g. from v-for/v-if templates)', () => {
        const wrapper = mount(defineComponent({
            setup() {
                return () => h(
                    VCPrimitive,
                    { asChild: true, 'data-x': '1' },
                    {
                        // Simulate a v-for fragment: array-of-vnodes is wrapped
                        // by Vue into a Fragment automatically when used inside
                        // a slot — passing an array here exercises the unwrap.
                        default: () => [h('a', { href: '/a' }, 'a')],
                    },
                );
            },
        }));

        expect(wrapper.element.tagName).toBe('A');
        expect(wrapper.element.getAttribute('data-x')).toBe('1');
    });

    it('binds the consumer-supplied template ref to the cloned child', async () => {
        // Slot's `delete firstNonCommentChildren.props.ref` step exists so
        // cloneVNode preserves the original `vnode.ref` (already normalized
        // against the consumer's `currentRenderingInstance`) instead of
        // re-normalizing the string ref against Slot's instance. The
        // observable contract: a consumer's template ref on the slot child
        // resolves to the rendered (cloned) element, on the consumer's
        // component instance.
        const consumerRef = ref<HTMLElement | null>(null);

        const Consumer = defineComponent({
            setup() {
                return { consumerRef };
            },
            render() {
                return h(
                    VCPrimitive,
                    { asChild: true, class: 'wrap-cls' },
                    { default: () => h('a', { ref: 'consumerRef', href: '/x' }, 'link') },
                );
            },
        });

        const wrapper = mount(Consumer);

        await nextTick();

        // The consumer's `$refs.consumerRef` resolves to the cloned <a>,
        // not null — i.e. the asChild flow preserves ref binding.
        expect(consumerRef.value).not.toBeNull();
        expect(consumerRef.value?.tagName).toBe('A');
        // And the same element carries the wrapper's class via mergeProps.
        expect(wrapper.element.className).toContain('wrap-cls');
    });
});

describe('Slot (via VCPrimitive asChild) — compiled-template refs', () => {
    it('binds every instance\'s template ref to its own child, across renders', async () => {
        const count = ref(3);
        const instances: InstanceType<typeof AsChildRef>[] = [];

        const wrapper = mount(defineComponent({
            setup() {
                return () => h('div', Array.from({ length: count.value }, (_, i) => h(AsChildRef, {
                    key: i,
                    ref: (el: unknown) => {
                        if (el) {
                            instances[i] = el as InstanceType<typeof AsChildRef>;
                        }
                    },
                })));
            },
        }));

        await nextTick();

        const spans = wrapper.findAll('span.target');

        expect(spans).toHaveLength(3);

        for (let i = 0; i < 3; i++) {
            expect(instances[i].target).toBe(spans[i].element);
            expect(spans[i].attributes('data-wrapper')).toBe('');
        }

        // A later instance renders the same hoisted props object again.
        count.value = 4;
        await nextTick();

        const after = wrapper.findAll('span.target');

        expect(after).toHaveLength(4);

        for (let i = 0; i < 4; i++) {
            expect(instances[i].target).toBe(after[i].element);
        }
    });

    it('does not mutate the consumer child\'s props', () => {
        const childProps = { ref: 'x', class: 'child' };

        mount(defineComponent({
            setup() {
                return () => h(VCPrimitive, { asChild: true }, { default: () => h('span', childProps) });
            },
        }));

        expect(childProps).toEqual({ ref: 'x', class: 'child' });
    });
});

describe('Slot (via VCPrimitive asChild) — disabled semantics', () => {
    const renderAsChild = (
        attrs: Record<string, unknown>,
        child: () => VNode,
    ) => mount(defineComponent({
        setup() {
            return () => h(VCPrimitive, { asChild: true, ...attrs }, { default: child });
        },
    }));

    const slotVNode = (wrapper: ReturnType<typeof renderAsChild>) => wrapper
        .findComponent({ name: 'VCPrimitiveSlot' }).vm.$.subTree;

    it('adds aria-disabled to a disabled non-button child', () => {
        const wrapper = renderAsChild({ disabled: true }, () => h('a', { href: '/x' }, 'x'));

        expect(wrapper.element.tagName).toBe('A');
        expect(wrapper.attributes('aria-disabled')).toBe('true');
    });

    it('relies on the native attribute for a disabled button child', () => {
        const wrapper = renderAsChild({ disabled: true }, () => h('button', 'x'));

        expect(wrapper.attributes('disabled')).toBe('');
        expect(wrapper.attributes('aria-disabled')).toBeUndefined();
    });

    it('keeps an explicit aria-disabled set on the child', () => {
        const wrapper = renderAsChild({ disabled: true }, () => h('a', { 'aria-disabled': 'false' }, 'x'));

        expect(wrapper.attributes('aria-disabled')).toBe('false');
    });

    it('drops disabled=false on a plain child', () => {
        const wrapper = renderAsChild({ disabled: false }, () => h('span', 'x'));

        expect(slotVNode(wrapper).props?.disabled).toBeUndefined();
        expect(wrapper.attributes('aria-disabled')).toBeUndefined();
    });

    it('keeps disabled=false on a custom element child and adds no aria-disabled', () => {
        const enabled = renderAsChild({ disabled: false }, () => h('my-el', 'x'));

        expect(slotVNode(enabled).props?.disabled).toBe(false);

        const disabled = renderAsChild({ disabled: true }, () => h('my-el', 'x'));

        expect(disabled.attributes('aria-disabled')).toBeUndefined();
    });
});
