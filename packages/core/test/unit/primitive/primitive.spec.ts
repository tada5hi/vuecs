// @vitest-environment jsdom
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import type { MockInstance } from 'vitest';
import {
    createCommentVNode,
    defineComponent,
    h,
    mergeProps,
} from 'vue';
import type { Slots } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { mount } from '@vue/test-utils';
import { VCPrimitive } from '../../../src';

describe('VCPrimitive', () => {
    it('renders the default tag (div)', () => {
        const wrapper = mount(VCPrimitive, { slots: { default: () => 'hello' } });

        expect(wrapper.element.tagName).toBe('DIV');
        expect(wrapper.text()).toBe('hello');
    });

    it('renders the named tag passed via `as`', () => {
        const wrapper = mount(VCPrimitive, {
            props: { as: 'section' },
            slots: { default: () => 'hello' },
        });

        expect(wrapper.element.tagName).toBe('SECTION');
    });

    it('renders a Vue component passed via `as`', () => {
        const Inner = defineComponent({
            props: { label: { type: String, default: '' } },
            setup(props, { slots }) {
                return () => h('aside', { 'data-label': props.label }, slots.default?.());
            },
        });

        // `label` flows through VCPrimitive's `attrs` and lands on `Inner`'s
        // declared `label` prop — exercises that VCPrimitive forwards
        // unrecognised attrs onto whatever it renders.
        const wrapper = mount(VCPrimitive, {
            props: { as: Inner },
            attrs: { label: 'hi' },
            slots: { default: () => 'body' },
        });

        expect(wrapper.element.tagName).toBe('ASIDE');
        expect(wrapper.element.getAttribute('data-label')).toBe('hi');
        expect(wrapper.text()).toBe('body');
    });

    it('forwards attrs as props on the rendered element', () => {
        const wrapper = mount(VCPrimitive, {
            attrs: { class: 'foo', 'data-x': '1' },
            slots: { default: () => 'x' },
        });

        expect(wrapper.element.className).toBe('foo');
        expect(wrapper.element.getAttribute('data-x')).toBe('1');
    });

    it('short-circuits self-closing tags (`input`) without a default slot', () => {
        const wrapper = mount(VCPrimitive, {
            props: { as: 'input' },
            attrs: { type: 'text', value: 'abc' },
        });

        expect(wrapper.element.tagName).toBe('INPUT');
        expect((wrapper.element as HTMLInputElement).value).toBe('abc');
    });

    it('short-circuits self-closing tag `img`', () => {
        const wrapper = mount(VCPrimitive, {
            props: { as: 'img' },
            attrs: { src: '/x.png', alt: '' },
        });

        expect(wrapper.element.tagName).toBe('IMG');
        expect(wrapper.element.getAttribute('src')).toBe('/x.png');
    });

    it('renders slot child via asChild (template merge)', () => {
        const wrapper = mount(defineComponent({
            setup() {
                return () => h(
                    VCPrimitive,
                    {
                        asChild: true,
                        class: 'wrapper-cls',
                        'data-w': 'w',
                    },
                    { default: () => h('a', { href: '/x', class: 'child-cls' }, 'link') },
                );
            },
        }));

        expect(wrapper.element.tagName).toBe('A');
        expect(wrapper.element.getAttribute('href')).toBe('/x');
        // Both classes appear; child class wins precedence on conflict.
        expect(wrapper.element.className).toContain('wrapper-cls');
        expect(wrapper.element.className).toContain('child-cls');
        expect(wrapper.element.getAttribute('data-w')).toBe('w');
        expect(wrapper.text()).toBe('link');
    });

    it('skips comment children under asChild', () => {
        // Wrap in a host `<div>` so we can locate the cloned child via DOM
        // query; @vue/test-utils' wrapper.element collapses multi-root
        // setups into an arbitrary first node which makes direct lookups
        // unreliable here.
        const wrapper = mount(defineComponent({
            setup() {
                return () => h(
                    'div',
                    { 'data-host': '1' },
                    [
                        h(
                            VCPrimitive,
                            { asChild: true, 'data-w': 'w' },
                            {
                                default: () => [
                                    createCommentVNode('ignored'),
                                    h('span', { class: 'real' }, 'x'),
                                ],
                            },
                        ),
                    ],
                );
            },
        }));

        const span = wrapper.element.querySelector('span.real');

        expect(span).not.toBeNull();
        expect(span?.getAttribute('data-w')).toBe('w');
    });

    it('flows consumer attrs through inheritAttrs:false + mergeProps + VCPrimitive', () => {
        // End-to-end check of the pattern every Card SFC uses: a themable
        // wrapper sets `inheritAttrs: false`, merges its own theme class
        // with the consumer's attrs, and forwards the result onto
        // `<VCPrimitive>`. Both consumer-supplied attrs (class, data-*)
        // AND the wrapper's theme class must land on the final element.
        const ThemableWrapper = defineComponent({
            name: 'ThemableWrapper',
            inheritAttrs: false,
            setup(_, { attrs, slots }) {
                return () => h(
                    VCPrimitive,
                    mergeProps(attrs, { class: 'inner-theme-class' }),
                    { default: () => slots.default?.() },
                );
            },
        });

        const wrapper = mount(ThemableWrapper, {
            attrs: { class: 'consumer-class', 'data-x': '1' },
            slots: { default: () => 'body' },
        });

        expect(wrapper.element.tagName).toBe('DIV');
        expect(wrapper.element.className).toContain('consumer-class');
        expect(wrapper.element.className).toContain('inner-theme-class');
        expect(wrapper.element.getAttribute('data-x')).toBe('1');
    });

    it('passes attrs to the first non-comment child when multiple children are present', () => {
        const wrapper = mount(defineComponent({
            setup() {
                return () => h(
                    'div',
                    { 'data-host': '1' },
                    [
                        h(
                            VCPrimitive,
                            { asChild: true, 'data-x': '1' },
                            {
                                default: () => [
                                    h('a', { href: '/a', class: 'first' }, 'a'),
                                    h('span', { class: 'second' }, 'b'),
                                ],
                            },
                        ),
                    ],
                );
            },
        }));

        const first = wrapper.element.querySelector('a.first');
        const second = wrapper.element.querySelector('span.second');

        expect(first?.getAttribute('data-x')).toBe('1');
        // Only the first non-comment child carries the merged attrs.
        expect(second?.getAttribute('data-x')).toBeNull();
    });
});

describe('VCPrimitive — rendering mode changes after mount', () => {
    it('follows `as` between a regular and a self-closing tag', async () => {
        const wrapper = mount(VCPrimitive, {
            props: { as: 'div' },
            slots: { default: () => 'hello' },
        });

        await wrapper.setProps({ as: 'input' });
        expect(wrapper.element.tagName).toBe('INPUT');
        expect(wrapper.element.childNodes).toHaveLength(0);

        await wrapper.setProps({ as: 'section' });
        expect(wrapper.element.tagName).toBe('SECTION');
        expect(wrapper.text()).toBe('hello');
    });

    it('follows `asChild` being switched on and off', async () => {
        const wrapper = mount(VCPrimitive, {
            props: { as: 'div', asChild: false },
            attrs: { 'data-wrapper': '' },
            slots: { default: () => h('a', { href: '#' }, 'link') },
        });

        expect(wrapper.html()).toBe('<div data-wrapper=""><a href="#">link</a></div>');

        await wrapper.setProps({ asChild: true });
        expect(wrapper.html()).toBe('<a data-wrapper="" href="#">link</a>');

        await wrapper.setProps({ asChild: false });
        expect(wrapper.html()).toBe('<div data-wrapper=""><a href="#">link</a></div>');
    });
});

describe('VCPrimitive — unsafe `as` values', () => {
    let warn: MockInstance<typeof console.warn>;

    beforeEach(() => {
        warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        warn.mockRestore();
    });

    const ssr = (as: unknown, slot = 'body') => renderToString(h(
        VCPrimitive,
        { as: as as string, 'data-x': '1' },
        { default: () => slot },
    ));

    it.each([
        'img src=x onerror=alert(1)',
        'div onclick=alert(1)',
        '1div',
        'di"v',
        'span>',
        'script',
        'IFRAME',
        'object',
        'embed',
        'base',
        'link',
        'meta',
        'noscript',
        'foo_bar',
        'foo.bar',
    ])('renders a div instead of the unsafe tag %j', async (as) => {
        expect(await ssr(as)).toBe('<div data-x="1">body</div>');
        expect(warn).toHaveBeenCalled();
    });

    it.each([
        'section',
        'style',
        'svg',
        'my-element',
        'my-el_v1.2',
    ])('keeps the safe tag %j', async (as) => {
        expect(await ssr(as)).toBe(`<${as} data-x="1">body</${as}>`);
        expect(warn).not.toHaveBeenCalled();
    });

    it.each([
        ['a template object', { template: '<img src=x onerror=alert(1)>' }],
        ['a template in an `extends` chain', { extends: { template: '<b>x</b>' } }],
        ['a template in a mixin', { mixins: [{ template: '<b>x</b>' }] }],
        ['a template with an inherited render', { template: '<b>x</b>', mixins: [{ render: () => null }] }],
        ['a VNode-shaped object', { __v_isVNode: true, type: 'img' }],
        ['a Teleport-shaped object', { __isTeleport: true }],
        ['an owned `__v_raw` marker', { __v_raw: { template: '<b>x</b>' } }],
    ])('renders a div instead of %s', async (_, as) => {
        expect(await ssr(as)).toBe('<div data-x="1">body</div>');
        expect(warn).toHaveBeenCalled();
    });

    it('keeps compiled and functional components', async () => {
        const Compiled = defineComponent({
            template: '<b>ignored</b>',
            render() {
                return h('aside', this.$slots.default?.());
            },
        });
        const WithSetup = defineComponent({
            setup(_, { slots }) {
                return () => h('section', slots.default?.());
            },
        });
        const Functional = (_: unknown, { slots }: { slots: Slots }) => h('article', slots.default?.());

        expect(await renderToString(h(VCPrimitive, { as: Compiled }, { default: () => 'x' }))).toBe('<aside>x</aside>');
        expect(await renderToString(h(VCPrimitive, { as: WithSetup }, { default: () => 'x' }))).toBe('<section>x</section>');
        expect(await renderToString(h(VCPrimitive, { as: Functional }, { default: () => 'x' }))).toBe('<article>x</article>');
        expect(warn).not.toHaveBeenCalled();
    });

    it('falls back to a div on the client as well', () => {
        const wrapper = mount(VCPrimitive, {
            props: { as: 'img src=x onerror=alert(1)' },
            slots: { default: () => 'x' },
        });

        expect(wrapper.element.tagName).toBe('DIV');
        expect(wrapper.text()).toBe('x');
    });
});

describe('VCPrimitive — disabled semantics', () => {
    it.each(['a', 'div', 'span'])('adds aria-disabled to a disabled `%s`', (as) => {
        const wrapper = mount(VCPrimitive, { props: { as }, attrs: { disabled: true } });

        expect(wrapper.attributes('aria-disabled')).toBe('true');
    });

    it.each(['img', 'area'])('adds aria-disabled to a disabled self-closing `%s`', (as) => {
        const wrapper = mount(VCPrimitive, { props: { as }, attrs: { disabled: true } });

        expect(wrapper.attributes('aria-disabled')).toBe('true');
    });

    it('leaves a native self-closing `input` to its disabled attribute', () => {
        const wrapper = mount(VCPrimitive, { props: { as: 'input' }, attrs: { disabled: true } });

        expect(wrapper.attributes('disabled')).toBe('');
        expect(wrapper.attributes('aria-disabled')).toBeUndefined();
    });

    it('treats an empty-string disabled attribute as disabled', () => {
        const wrapper = mount(VCPrimitive, { props: { as: 'a' }, attrs: { disabled: '' } });

        expect(wrapper.attributes('aria-disabled')).toBe('true');
    });

    it.each(['button', 'fieldset', 'select', 'textarea'])('leaves a native `%s` to its disabled attribute', (as) => {
        const wrapper = mount(VCPrimitive, { props: { as }, attrs: { disabled: true } });

        expect(wrapper.attributes('disabled')).toBe('');
        expect(wrapper.attributes('aria-disabled')).toBeUndefined();
    });

    it('adds nothing when not disabled', () => {
        const wrapper = mount(VCPrimitive, { props: { as: 'a' }, attrs: { disabled: false } });

        expect(wrapper.attributes('aria-disabled')).toBeUndefined();
    });

    it('preserves an explicit consumer aria-disabled', () => {
        const kebab = mount(VCPrimitive, { props: { as: 'a' }, attrs: { disabled: true, 'aria-disabled': 'false' } });
        const camel = mount(VCPrimitive, { props: { as: 'a' }, attrs: { disabled: true, ariaDisabled: 'false' } });

        expect(kebab.attributes('aria-disabled')).toBe('false');
        expect(camel.attributes('aria-disabled')).toBe('false');
    });

    it('skips custom elements and components', () => {
        const custom = mount(VCPrimitive, { props: { as: 'my-el' }, attrs: { disabled: true } });
        const Inner = defineComponent({
            inheritAttrs: false,
            setup(_, { attrs }) {
                return () => h('span', { 'data-aria': String(attrs['aria-disabled']) });
            },
        });
        const component = mount(VCPrimitive, { props: { as: Inner }, attrs: { disabled: true } });

        expect(custom.attributes('aria-disabled')).toBeUndefined();
        expect(component.attributes('data-aria')).toBe('undefined');
    });
});
