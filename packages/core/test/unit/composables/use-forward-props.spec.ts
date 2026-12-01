// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
    defineComponent,
    h,
    nextTick,
    ref,
} from 'vue';
import { mount } from '@vue/test-utils';
import { useForwardProps } from '../../../src';

describe('useForwardProps', () => {
    it('includes only assigned-or-defaulted props (drops undefined assigned)', () => {
        let resolved: Record<string, unknown> | undefined;

        const Inner = defineComponent({
            name: 'Inner',
            props: {
                size: { type: String, default: 'md' },
                color: { type: String, default: undefined },
            },
            setup(props) {
                const forwarded = useForwardProps(props);

                return () => {
                    resolved = forwarded.value;

                    return h('div');
                };
            },
        });

        mount(Inner, { props: { color: 'red' } });

        expect(resolved).toEqual({ size: 'md', color: 'red' });
    });

    it('omits keys whose declared default is undefined and which were not passed', () => {
        let resolved: Record<string, unknown> | undefined;

        const Inner = defineComponent({
            name: 'Inner',
            props: { color: { type: String, default: undefined } },
            setup(props) {
                const forwarded = useForwardProps(props);

                return () => {
                    resolved = forwarded.value;

                    return h('div');
                };
            },
        });

        mount(Inner);

        expect(resolved).toEqual({});
    });

    it('camelizes kebab-case attrs from the parent vnode', () => {
        let resolved: Record<string, unknown> | undefined;

        const Inner = defineComponent({
            name: 'Inner',
            props: { fooBar: { type: String, default: undefined } },
            setup(props) {
                const forwarded = useForwardProps(props);

                return () => {
                    resolved = forwarded.value;

                    return h('div');
                };
            },
        });

        mount(defineComponent({
            setup() {
                return () => h(Inner, { 'foo-bar': 'baz' });
            },
        }));

        expect(resolved).toEqual({ fooBar: 'baz' });
    });

    it('preserves explicitly-passed values that override defaults', () => {
        let resolved: Record<string, unknown> | undefined;

        const Inner = defineComponent({
            name: 'Inner',
            props: { size: { type: String, default: 'md' } },
            setup(props) {
                const forwarded = useForwardProps(props);

                return () => {
                    resolved = forwarded.value;

                    return h('div');
                };
            },
        });

        mount(Inner, { props: { size: 'lg' } });
        expect(resolved).toEqual({ size: 'lg' });
    });

    it('forwards a prop without a default that is passed after mount (#1815)', async () => {
        let resolved: Record<string, unknown> | undefined;

        const Inner = defineComponent({
            name: 'Inner',
            props: {
                size: { type: String, default: 'md' },
                label: { type: String, default: undefined },
            },
            setup(props) {
                const forwarded = useForwardProps(props);

                return () => {
                    resolved = forwarded.value;

                    return h('div');
                };
            },
        });

        const extra = ref<Record<string, unknown>>({});

        mount(defineComponent({
            setup() {
                return () => h(Inner, extra.value);
            },
        }));
        expect(resolved).toEqual({ size: 'md' });

        extra.value = { label: 'Hinweis' };
        await nextTick();
        expect(resolved).toEqual({ size: 'md', label: 'Hinweis' });

        extra.value = {};
        await nextTick();
        expect(resolved).toEqual({ size: 'md' });
    });

    it('does not forward an absent Boolean prop without a default (Vue casts it to false)', () => {
        let resolved: Record<string, unknown> | undefined;

        const Inner = defineComponent({
            name: 'Inner',
            props: { open: { type: Boolean } },
            setup(props) {
                const forwarded = useForwardProps(props);

                return () => {
                    resolved = forwarded.value;

                    return h('div');
                };
            },
        });

        mount(Inner);
        expect(resolved).toEqual({});
    });

    it('tracks an explicit false on a Boolean without a default being added and removed', async () => {
        let resolved: Record<string, unknown> | undefined;

        const Inner = defineComponent({
            name: 'Inner',
            props: { open: { type: Boolean } },
            setup(props) {
                const forwarded = useForwardProps(props);

                return () => {
                    resolved = forwarded.value;

                    return h('div');
                };
            },
        });

        const extra = ref<Record<string, unknown>>({});

        mount(defineComponent({
            setup() {
                return () => h(Inner, extra.value);
            },
        }));
        expect(resolved).toEqual({});

        extra.value = { open: false };
        await nextTick();
        expect(resolved).toEqual({ open: false });

        extra.value = {};
        await nextTick();
        expect(resolved).toEqual({});
    });
});
