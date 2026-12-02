// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import vuecsElements, { VCDescriptionList } from '../../src';
import type { DescriptionListItem, DescriptionListLabelSlotProps, DescriptionListValueSlotProps } from '../../src';

const plugins = [[vuecsElements, {}]] as const;

const items: DescriptionListItem[] = [
    { key: 'subject', label: 'Subject' },
    {
        key: 'ip',
        label: 'IP address',
        value: '10.0.0.1',
    },
    {
        key: 'count',
        label: 'Count',
        value: 0,
    },
];

describe('<VCDescriptionList>', () => {
    it('renders a semantic <dl> with one <div> per pair holding <dt> / <dd>', () => {
        const wrapper = mount(VCDescriptionList, { props: { items }, global: { plugins: [...plugins] } });
        const root = wrapper.element as HTMLElement;

        expect(root.tagName).toBe('DL');
        expect(root.classList.contains('vc-description-list')).toBe(true);

        const pairs = Array.from(root.children) as HTMLElement[];

        expect(pairs).toHaveLength(3);
        pairs.forEach((pair) => {
            expect(pair.tagName).toBe('DIV');
            expect(pair.classList.contains('vc-description-list-item')).toBe(true);
            expect(pair.children[0].tagName).toBe('DT');
            expect(pair.children[0].classList.contains('vc-description-list-term')).toBe(true);
            expect(pair.children[1].tagName).toBe('DD');
            expect(pair.children[1].classList.contains('vc-description-list-description')).toBe(true);
        });

        expect(pairs[1].children[0].textContent).toBe('IP address');
        expect(pairs[1].children[1].textContent).toBe('10.0.0.1');
        expect(pairs[2].children[1].textContent).toBe('0');
    });

    it('shows the – placeholder for empty values (undefined / null / empty string)', () => {
        const wrapper = mount(VCDescriptionList, {
            props: {
                items: [
                    { key: 'a', label: 'A' },
                    {
                        key: 'b',
                        label: 'B',
                        value: null,
                    },
                    {
                        key: 'c',
                        label: 'C',
                        value: '',
                    },
                ],
            },
            global: { plugins: [...plugins] },
        });

        expect(wrapper.findAll('dd').map((dd) => dd.text())).toEqual(['–', '–', '–']);
    });

    it('placeholder prop and global default override the hardcoded placeholder', () => {
        const viaDefaults = mount(VCDescriptionList, {
            props: { items: [{ key: 'a', label: 'A' }] },
            global: { plugins: [[vuecsElements, { defaults: { descriptionList: { placeholder: 'n/a' } } }]] },
        });

        expect(viaDefaults.find('dd').text()).toBe('n/a');

        const viaProp = mount(VCDescriptionList, {
            props: { items: [{ key: 'a', label: 'A' }], placeholder: 'none' },
            global: { plugins: [[vuecsElements, { defaults: { descriptionList: { placeholder: 'n/a' } } }]] },
        });

        expect(viaProp.find('dd').text()).toBe('none');
    });

    it('skips hidden items', () => {
        const wrapper = mount(VCDescriptionList, {
            props: {
                items: [
                    { key: 'a', label: 'A' },
                    {
                        key: 'b',
                        label: 'B',
                        hidden: true,
                    },
                ],
            },
            global: { plugins: [...plugins] },
        });

        expect(wrapper.findAll('dt').map((dt) => dt.text())).toEqual(['A']);
    });

    it('value-<key> and label-<key> slots replace a cell and receive the item', () => {
        let valueProps: DescriptionListValueSlotProps | undefined;
        let labelProps: DescriptionListLabelSlotProps | undefined;

        const wrapper = mount(VCDescriptionList, {
            props: { items },
            slots: {
                'value-subject': (props: DescriptionListValueSlotProps) => {
                    valueProps = props;

                    return h('a', { href: '/users/1' }, 'Peter');
                },
                'label-ip': (props: DescriptionListLabelSlotProps) => {
                    labelProps = props;

                    return h('abbr', 'IP');
                },
            },
            global: { plugins: [...plugins] },
        });

        const dds = wrapper.findAll('dd');
        const dts = wrapper.findAll('dt');

        expect(dds[0].html()).toContain('<a href="/users/1">Peter</a>');
        expect(dts[1].html()).toContain('<abbr>IP</abbr>');
        expect(dts[0].text()).toBe('Subject');
        expect(valueProps).toEqual({
            item: items[0], 
            value: undefined, 
            placeholder: '–', 
        });
        expect(labelProps).toEqual({ item: items[1], label: 'IP address' });
    });

    it('feeds minColumnWidth into the --vc-description-list-min-column-width custom property', () => {
        const wrapper = mount(VCDescriptionList, {
            props: { items, minColumnWidth: '12rem' },
            global: { plugins: [...plugins] },
        });

        expect((wrapper.element as HTMLElement).style.getPropertyValue('--vc-description-list-min-column-width')).toBe('12rem');
    });

    it('sets no custom property without minColumnWidth', () => {
        const wrapper = mount(VCDescriptionList, { props: { items }, global: { plugins: [...plugins] } });

        expect((wrapper.element as HTMLElement).style.getPropertyValue('--vc-description-list-min-column-width')).toBe('');
    });

    it('applies themeClass overrides', () => {
        const wrapper = mount(VCDescriptionList, {
            props: { items, themeClass: { root: 'my-dl', term: 'my-dt' } },
            global: { plugins: [...plugins] },
        });

        expect(wrapper.classes()).toContain('my-dl');
        expect(wrapper.findAll('.my-dt')).toHaveLength(3);
    });
});
