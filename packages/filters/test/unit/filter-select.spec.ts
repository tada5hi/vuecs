// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { VCFormSelect } from '@vuecs/forms';
import vuecsFilters, { FILTER_ANY_VALUE, VCFilterSelect } from '../../src';

const options = [{ value: 'admin', label: 'Admin' }, { value: 'user', label: 'User' }];

const mountSelect = (props: Record<string, unknown> = {}, defaults?: Record<string, unknown>) => mount(VCFilterSelect, {
    props: {
        options,
        label: 'Role',
        ...props,
    },
    global: { plugins: [[vuecsFilters, defaults ? { defaults } : {}]] },
});

const anyLabelOf = (wrapper: ReturnType<typeof mountSelect>) => (
    wrapper.getComponent(VCFormSelect).props('options') as { label: string }[]
)[0].label;

describe('<VCFilterSelect>', () => {
    it('maps an empty value to the any option', () => {
        expect(mountSelect({ modelValue: '' }).getComponent(VCFormSelect).props('modelValue')).toBe(FILTER_ANY_VALUE);
        expect(mountSelect({ modelValue: 'admin' }).getComponent(VCFormSelect).props('modelValue')).toBe('admin');
    });

    it('emits an empty string when any is picked', async () => {
        const wrapper = mountSelect({ modelValue: 'admin' });
        const select = wrapper.getComponent(VCFormSelect);

        await select.emit('update:modelValue', FILTER_ANY_VALUE);
        await select.emit('update:modelValue', 'admin');

        expect(wrapper.emitted('update:modelValue')).toEqual([[''], ['admin']]);
    });

    it('offers only the options without any', () => {
        const select = mountSelect({ withAny: false }).getComponent(VCFormSelect);

        expect(select.props('options')).toEqual(options);
        expect(select.props('modelValue')).toBe('');
    });

    it('labels the control and the any option', () => {
        const wrapper = mountSelect({ anyLabel: 'Whatever' });

        expect(wrapper.get('[role="combobox"]').attributes('aria-label')).toBe('Role');
        expect(anyLabelOf(wrapper)).toBe('Whatever');
        expect(anyLabelOf(mountSelect())).toBe('Any');
        expect(anyLabelOf(mountSelect({}, { filterSelect: { anyLabel: 'Alle' } }))).toBe('Alle');
    });

    it('keeps the label of a numeric or boolean option after the string echo', async () => {
        const wrapper = mountSelect({
            options: [{ value: 1, label: 'One' }, { value: true, label: 'Yes' }],
            modelValue: '',
        });
        const select = wrapper.getComponent(VCFormSelect);

        await select.emit('update:modelValue', '1');
        expect(wrapper.emitted('update:modelValue')).toEqual([['1']]);

        await wrapper.setProps({ modelValue: '1' });
        await nextTick();
        expect(wrapper.get('[role="combobox"]').text()).toContain('One');

        await wrapper.setProps({ modelValue: 'true' });
        await nextTick();
        expect(wrapper.get('[role="combobox"]').text()).toContain('Yes');
    });
});
