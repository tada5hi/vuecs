// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { VCFormCheckboxGroup, VCFormRadioGroup } from '@vuecs/forms';
import vuecsFilters, { FILTER_ANY_VALUE, VCFilterChoice } from '../../src';

const mountChoice = (props: Record<string, unknown> = {}) => mount(VCFilterChoice, {
    props: {
        options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }],
        label: 'Kind',
        ...props,
    },
    global: { plugins: [[vuecsFilters, {}]] },
});

describe('<VCFilterChoice>', () => {
    it('renders a segmented group with any first', () => {
        const group = mountChoice().getComponent(VCFormRadioGroup);

        expect(group.props('segmented')).toBe(true);
        expect(group.props('modelValue')).toBe(FILTER_ANY_VALUE);
        expect(mountChoice().get('[role="radiogroup"]').attributes('aria-label')).toBe('Kind');
        expect((group.props('options') as { label: string }[]).map((o) => o.label)).toEqual(['Any', 'A', 'B']);
    });

    it('emits an empty string when any is picked', async () => {
        const wrapper = mountChoice({ modelValue: 'a' });
        const group = wrapper.getComponent(VCFormRadioGroup);

        await group.emit('update:modelValue', FILTER_ANY_VALUE);
        await group.emit('update:modelValue', 'b');

        expect(wrapper.emitted('update:modelValue')).toEqual([[''], ['b']]);
    });

    it('stringifies option values', async () => {
        const wrapper = mountChoice({ options: [{ value: 1, label: 'One' }] });
        const group = wrapper.getComponent(VCFormRadioGroup);

        expect((group.props('options') as { value: unknown }[])[1].value).toBe('1');
        await group.emit('update:modelValue', 1);
        expect(wrapper.emitted('update:modelValue')).toEqual([['1']]);
    });
});

describe('<VCFilterChoice multiple>', () => {
    const options = [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
        { value: 'c', label: 'C' },
    ];
    const mountMultiple = (props: Record<string, unknown> = {}) => mountChoice({
        options,
        multiple: true,
        ...props,
    });
    const boxes = (wrapper: ReturnType<typeof mountChoice>) => wrapper.findAll('button[role="checkbox"]');
    const checked = (wrapper: ReturnType<typeof mountChoice>) => boxes(wrapper)
        .filter((box) => box.attributes('data-state') === 'checked')
        .map((box) => box.text());

    it('renders a segmented checkbox group with any first', () => {
        const wrapper = mountMultiple();
        const group = wrapper.getComponent(VCFormCheckboxGroup);

        expect(wrapper.findComponent(VCFormRadioGroup).exists()).toBe(false);
        expect(group.props('segmented')).toBe(true);
        expect(group.attributes('aria-label')).toBe('Kind');
        expect(boxes(wrapper).map((box) => box.text())).toEqual(['Any', 'A', 'B', 'C']);
        expect(checked(wrapper)).toEqual(['Any']);
    });

    it('shows the joined values as selected', () => {
        expect(checked(mountMultiple({ modelValue: 'c,a' }))).toEqual(['A', 'C']);
        expect(checked(mountMultiple({ modelValue: 'a|b', separator: '|' }))).toEqual(['A', 'B']);
    });

    it('joins the picked values in option order', async () => {
        const wrapper = mountMultiple({ modelValue: 'c' });

        await boxes(wrapper)[1].trigger('click');

        expect(wrapper.emitted('update:modelValue')).toEqual([['a,c']]);
    });

    it('uses the separator', async () => {
        const wrapper = mountMultiple({ modelValue: 'b', separator: '|' });

        await boxes(wrapper)[3].trigger('click');

        expect(wrapper.emitted('update:modelValue')).toEqual([['b|c']]);
    });

    it('drops any when a value is picked and clears when any is picked', async () => {
        const wrapper = mountMultiple({ modelValue: '' });

        await boxes(wrapper)[2].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([['b']]);

        await wrapper.setProps({ modelValue: 'a,b' });
        await boxes(wrapper)[0].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([['b'], ['']]);
    });

    it('emits any when the last value is deselected and nothing when any is picked again', async () => {
        const wrapper = mountMultiple({ modelValue: 'a' });

        await boxes(wrapper)[1].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([['']]);

        await wrapper.setProps({ modelValue: '' });
        await boxes(wrapper)[0].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([['']]);
    });

    it('shows nothing selected for a value it cannot show, and replaces it on change', async () => {
        const wrapper = mountMultiple({ modelValue: '!a,b' });

        expect(checked(wrapper)).toEqual([]);

        await boxes(wrapper)[3].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([['c']]);

        await wrapper.setProps({ modelValue: 'a,x' });
        expect(checked(wrapper)).toEqual([]);

        await boxes(wrapper)[0].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([['c'], ['']]);
    });
});
