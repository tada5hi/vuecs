// @vitest-environment jsdom
import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import vuecsElements, { VCStatCard } from '../../src';
import type {
    StatCardLabelSlotProps,
    StatCardSubtitleSlotProps,
    StatCardValueSlotProps,
} from '../../src';

const plugins = [[vuecsElements, {}]] as const;

// Stand-in for a router link component (VCLink / RouterLink): takes `to`, renders an <a>.
const LinkStub = defineComponent({
    name: 'LinkStub',
    props: { to: { type: String, required: true } },
    setup(props, { slots }) {
        return () => h('a', { href: props.to, 'data-stub': '' }, slots.default?.());
    },
});

describe('<VCStatCard>', () => {
    it('renders label, value and subtitle with the base vc-stat-card classes', () => {
        const wrapper = mount(VCStatCard, {
            props: {
                label: 'Sessions',
                value: 12,
                subtitle: 'Firefox 147 · macOS',
            },
            global: { plugins: [...plugins] },
        });
        const root = wrapper.element as HTMLElement;

        expect(root.tagName).toBe('DIV');
        expect(root.classList.contains('vc-stat-card')).toBe(true);
        expect(root.querySelector('.vc-stat-card-label')!.textContent).toBe('Sessions');
        expect(root.querySelector('.vc-stat-card-value')!.textContent).toBe('12');
        expect(root.querySelector('.vc-stat-card-subtitle')!.textContent).toBe('Firefox 147 · macOS');
    });

    it('renders a 0 value instead of the placeholder', () => {
        const wrapper = mount(VCStatCard, { props: { label: 'x', value: 0 }, global: { plugins: [...plugins] } });

        expect(wrapper.find('.vc-stat-card-value').text()).toBe('0');
    });

    it('renders the – placeholder while value is undefined', () => {
        const wrapper = mount(VCStatCard, { props: { label: 'Sessions' }, global: { plugins: [...plugins] } });

        expect(wrapper.find('.vc-stat-card-value').text()).toBe('–');
    });

    it('placeholder is overridable via global defaults', () => {
        const wrapper = mount(VCStatCard, {
            props: { label: 'Sessions' },
            global: { plugins: [[vuecsElements, { defaults: { statCard: { placeholder: 'n/a' } } }]] },
        });

        expect(wrapper.find('.vc-stat-card-value').text()).toBe('n/a');
    });

    it('placeholder prop beats the global default', () => {
        const wrapper = mount(VCStatCard, {
            props: { label: 'Sessions', placeholder: '…' },
            global: { plugins: [[vuecsElements, { defaults: { statCard: { placeholder: 'n/a' } } }]] },
        });

        expect(wrapper.find('.vc-stat-card-value').text()).toBe('…');
    });

    it('omits label and subtitle elements when not provided', () => {
        const wrapper = mount(VCStatCard, { props: { value: 3 }, global: { plugins: [...plugins] } });

        expect(wrapper.find('.vc-stat-card-label').exists()).toBe(false);
        expect(wrapper.find('.vc-stat-card-subtitle').exists()).toBe(false);
    });

    it('renders the – placeholder for an empty-string value', () => {
        const wrapper = mount(VCStatCard, { props: { label: 'x', value: '' }, global: { plugins: [...plugins] } });

        expect(wrapper.find('.vc-stat-card-value').text()).toBe('–');
    });

    it('renders the root via the `as` prop', () => {
        const wrapper = mount(VCStatCard, { props: { as: 'section', value: 1 }, global: { plugins: [...plugins] } });

        expect(wrapper.element.tagName).toBe('SECTION');
    });

    it('links through a component passed to `as`, with `to` falling through', () => {
        const wrapper = mount(VCStatCard, {
            props: { as: LinkStub, value: 1 },
            attrs: { to: '/users' },
            global: { plugins: [...plugins] },
        });
        const link = wrapper.findComponent(LinkStub);

        expect(link.exists()).toBe(true);
        expect(link.props('to')).toBe('/users');
        expect(wrapper.element.tagName).toBe('A');
        expect((wrapper.element as HTMLElement).classList.contains('vc-stat-card')).toBe(true);
        expect(wrapper.find('.vc-stat-card-value').text()).toBe('1');
    });

    it('links as a plain anchor via `as="a"` + href', () => {
        const wrapper = mount(VCStatCard, {
            props: { as: 'a', value: 1 },
            attrs: { href: '#users' },
            global: { plugins: [...plugins] },
        });

        expect(wrapper.element.tagName).toBe('A');
        expect(wrapper.attributes('href')).toBe('#users');
    });

    it('fires a click listener on the root in every rendering mode', async () => {
        const cases = [
            { props: { value: 1 }, attrs: {} },
            { props: { as: 'a', value: 1 }, attrs: { href: '#x' } },
            { props: { as: LinkStub, value: 1 }, attrs: { to: '/x' } },
        ];

        for (const c of cases) {
            const onClick = vi.fn();
            const wrapper = mount(VCStatCard, {
                props: c.props,
                attrs: { ...c.attrs, onClick },
                global: { plugins: [...plugins] },
            });

            await wrapper.trigger('click');

            expect(onClick).toHaveBeenCalledTimes(1);
        }
    });

    describe('interactive theme variant', () => {
        const theme = {
            elements: {
                statCard: {
                    classes: { root: 'sc' },
                    variants: { interactive: { true: { root: 'is-link' }, false: { root: 'is-static' } } },
                },
            },
        };
        const mountWith = (props: Record<string, unknown>, attrs: Record<string, unknown> = {}) => mount(VCStatCard, {
            props: { value: 1, ...props },
            attrs,
            global: { plugins: [[vuecsElements, { themes: [theme] }]] },
        });

        it('is true when a `to` attr is present', () => {
            expect(mountWith({ as: LinkStub }, { to: '/x' }).classes()).toContain('is-link');
        });

        it('is true when an `href` attr is present', () => {
            expect(mountWith({ as: 'a' }, { href: '#x' }).classes()).toContain('is-link');
        });

        it('is false without `to` / `href`', () => {
            const plain = mountWith({});

            expect(plain.classes()).toContain('is-static');
            expect(plain.classes()).not.toContain('is-link');
        });

        it('a consumer themeVariant overrides it', () => {
            const wrapper = mountWith({ as: 'a', themeVariant: { interactive: false } }, { href: '#x' });

            expect(wrapper.classes()).toContain('is-static');
        });
    });

    it('renders the #timestamp slot after the subtitle text', () => {
        const wrapper = mount(VCStatCard, {
            props: { value: 1, subtitle: 'Firefox' },
            slots: { timestamp: () => h('time', '5 minutes ago') },
            global: { plugins: [...plugins] },
        });
        const subtitle = wrapper.find('.vc-stat-card-subtitle');

        expect(subtitle.find('.vc-stat-card-subtitle-text').text()).toBe('Firefox');
        expect(subtitle.find('.vc-stat-card-timestamp').html()).toContain('<time>5 minutes ago</time>');

        const children = Array.from(subtitle.element.children).map((el) => el.className);

        expect(children[0]).toContain('vc-stat-card-subtitle-text');
        expect(children[1]).toContain('vc-stat-card-timestamp');
    });

    it('renders a timestamp-only subtitle line', () => {
        const wrapper = mount(VCStatCard, {
            props: { value: 1 },
            slots: { timestamp: () => h('time', 'now') },
            global: { plugins: [...plugins] },
        });

        expect(wrapper.find('.vc-stat-card-subtitle').exists()).toBe(true);
        expect(wrapper.find('.vc-stat-card-subtitle-text').exists()).toBe(false);
        expect(wrapper.find('.vc-stat-card-timestamp').exists()).toBe(true);
    });

    it('omits the subtitle line for an empty #timestamp slot', () => {
        const wrapper = mount(VCStatCard, {
            props: { value: 1 },
            slots: { timestamp: () => [] },
            global: { plugins: [...plugins] },
        });

        expect(wrapper.find('.vc-stat-card-subtitle').exists()).toBe(false);
    });

    it('label / value / subtitle slots replace the defaults and receive typed props', () => {
        let labelProps: StatCardLabelSlotProps | undefined;
        let valueProps: StatCardValueSlotProps | undefined;
        let subtitleProps: StatCardSubtitleSlotProps | undefined;

        const wrapper = mount(VCStatCard, {
            props: {
                label: 'Sessions',
                subtitle: 'sub',
            },
            slots: {
                label: (props: StatCardLabelSlotProps) => {
                    labelProps = props;

                    return h('em', 'L');
                },
                value: (props: StatCardValueSlotProps) => {
                    valueProps = props;

                    return h('strong', 'V');
                },
                subtitle: (props: StatCardSubtitleSlotProps) => {
                    subtitleProps = props;

                    return h('span', 'S');
                },
            },
            global: { plugins: [...plugins] },
        });

        expect(wrapper.find('.vc-stat-card-label').html()).toContain('<em>L</em>');
        expect(wrapper.find('.vc-stat-card-value').html()).toContain('<strong>V</strong>');
        expect(wrapper.find('.vc-stat-card-subtitle-text').html()).toContain('<span>S</span>');
        expect(labelProps).toEqual({ label: 'Sessions' });
        expect(valueProps).toEqual({ value: undefined, placeholder: '–' });
        expect(subtitleProps).toEqual({ subtitle: 'sub' });
    });

    it('applies themeClass overrides', () => {
        const wrapper = mount(VCStatCard, {
            props: {
                label: 'x',
                value: 1,
                themeClass: { root: 'my-root', value: 'my-value' },
            },
            global: { plugins: [...plugins] },
        });

        expect(wrapper.classes()).toContain('my-root');
        expect(wrapper.find('.my-value').exists()).toBe(true);
    });
});
