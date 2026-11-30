// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import vuecsFilters, { VCFilterField } from '../../src';

const mountField = (label: string) => mount(VCFilterField, {
    props: { label },
    slots: { default: ({ labelId }: { labelId: string }) => h('input', { 'aria-labelledby': labelId }) },
    global: { plugins: [[vuecsFilters, {}]] },
});

describe('<VCFilterField>', () => {
    it('labels the group', () => {
        const wrapper = mountField('Status');
        const group = wrapper.get('[role=group]');
        const label = wrapper.get('.vc-filter-field-label');

        expect(label.text()).toBe('Status');
        expect(group.attributes('aria-labelledby')).toBe(label.attributes('id'));
        expect(wrapper.get('input').attributes('aria-labelledby')).toBe(label.attributes('id'));
    });

    it('gives each field its own label id', () => {
        const wrapper = mount(
            () => h('div', [
                h(VCFilterField, { label: 'A' }),
                h(VCFilterField, { label: 'B' }),
            ]),
            { global: { plugins: [[vuecsFilters, {}]] } },
        );
        const [a, b] = wrapper.findAll('.vc-filter-field-label').map((el) => el.attributes('id'));

        expect(a).toBeTruthy();
        expect(a).not.toBe(b);
    });
});
