// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { VCFormRadioGroup } from '@vuecs/forms';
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

    it('forwards the theme variant to the radio group', () => {
        const wrapper = mountChoice({ themeVariant: { size: 'sm' } });

        expect(wrapper.getComponent(VCFormRadioGroup).props('themeVariant')).toEqual({ size: 'sm' });
    });

    it('emits an empty string when any is picked', () => {
        const wrapper = mountChoice({ modelValue: 'a' });
        const group = wrapper.getComponent(VCFormRadioGroup);

        group.vm.$emit('update:modelValue', FILTER_ANY_VALUE);
        group.vm.$emit('update:modelValue', 'b');

        expect(wrapper.emitted('update:modelValue')).toEqual([[''], ['b']]);
    });

    it('stringifies option values', () => {
        const wrapper = mountChoice({ options: [{ value: 1, label: 'One' }] });
        const group = wrapper.getComponent(VCFormRadioGroup);

        expect((group.props('options') as { value: unknown }[])[1].value).toBe('1');
        group.vm.$emit('update:modelValue', 1);
        expect(wrapper.emitted('update:modelValue')).toEqual([['1']]);
    });
});
