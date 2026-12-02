// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import { VCLink } from '@vuecs/link';
import { VCTimeago } from '@vuecs/timeago';
import vuecsElements, { VCStatCard } from '../../src';
import type {
    StatCardLabelSlotProps,
    StatCardSubtitleSlotProps,
    StatCardValueSlotProps,
} from '../../src';

const plugins = [[vuecsElements, {}]] as const;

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

    it('renders a plain element without `to` and through VCLink with `to`', () => {
        const plain = mount(VCStatCard, { props: { label: 'x', value: 1 }, global: { plugins: [...plugins] } });

        expect(plain.findComponent(VCLink).exists()).toBe(false);

        const link = mount(VCStatCard, {
            props: {
                label: 'x',
                value: 1,
                to: '/users',
            },
            global: { plugins: [...plugins] },
        });

        expect(link.findComponent(VCLink).exists()).toBe(true);
        expect(link.findComponent(VCLink).props('to')).toBe('/users');
        expect(link.element.tagName).toBe('A');
        expect((link.element as HTMLElement).classList.contains('vc-stat-card')).toBe(true);
    });

    it('renders the root via the `as` prop', () => {
        const wrapper = mount(VCStatCard, { props: { as: 'section', value: 1 }, global: { plugins: [...plugins] } });

        expect(wrapper.element.tagName).toBe('SECTION');
    });

    it('folds `interactive` into theme variants when `to` is set', () => {
        const theme = {
            elements: {
                statCard: {
                    classes: { root: 'sc' },
                    variants: { interactive: { true: { root: 'is-link' }, false: { root: 'is-static' } } },
                },
            },
        };
        const withLink = mount(VCStatCard, {
            props: { value: 1, to: '/x' },
            global: { plugins: [[vuecsElements, { themes: [theme] }]] },
        });
        const plain = mount(VCStatCard, {
            props: { value: 1 },
            global: { plugins: [[vuecsElements, { themes: [theme] }]] },
        });

        expect(withLink.classes()).toContain('is-link');
        expect(plain.classes()).toContain('is-static');
        expect(plain.classes()).not.toContain('is-link');
    });

    it('renders the timestamp through VCTimeago after the subtitle', () => {
        const at = new Date(Date.now() - 5 * 60 * 1000);
        const wrapper = mount(VCStatCard, {
            props: {
                value: 1,
                subtitle: 'Firefox',
                timestamp: at,
            },
            global: { plugins: [...plugins] },
        });
        const subtitle = wrapper.find('.vc-stat-card-subtitle');
        const timeago = wrapper.findComponent(VCTimeago);

        expect(timeago.exists()).toBe(true);
        expect(timeago.props('datetime')).toBe(at);
        expect(subtitle.find('.vc-stat-card-subtitle-text').text()).toBe('Firefox');
        expect(subtitle.find('.vc-stat-card-timestamp').text()).toContain('minutes ago');

        const children = Array.from(subtitle.element.children).map((el) => el.className);

        expect(children[0]).toContain('vc-stat-card-subtitle-text');
        expect(children[1]).toContain('vc-stat-card-timestamp');
    });

    it('renders a timestamp-only subtitle line', () => {
        const wrapper = mount(VCStatCard, {
            props: { value: 1, timestamp: new Date().toISOString() },
            global: { plugins: [...plugins] },
        });

        expect(wrapper.find('.vc-stat-card-subtitle').exists()).toBe(true);
        expect(wrapper.find('.vc-stat-card-subtitle-text').exists()).toBe(false);
        expect(wrapper.find('.vc-stat-card-timestamp').exists()).toBe(true);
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
