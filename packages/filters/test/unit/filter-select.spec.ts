// @vitest-environment jsdom
import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { VCFormSelect, VCFormSelectSearch } from '@vuecs/forms';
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

describe('<VCFilterSelect multiple>', () => {
    const many = [
        { value: 'identity', label: 'Identity' },
        { value: 'entity', label: 'Entity' },
        { value: 2, label: 'Two' },
    ];
    const mountMultiple = (props: Record<string, unknown> = {}) => mountSelect({
        options: many,
        multiple: true,
        ...props,
    });

    it('renders a multi-select search with an array model and no any option', () => {
        const wrapper = mountMultiple({ modelValue: '' });
        const search = wrapper.getComponent(VCFormSelectSearch);

        expect(wrapper.findComponent(VCFormSelect).exists()).toBe(false);
        expect(search.props('modelValue')).toEqual([]);
        expect((search.props('options') as { value: unknown }[]).map((o) => o.value)).toEqual(['identity', 'entity', '2']);
        expect(search.props('placeholder')).toBe('Any');
        expect(wrapper.get('input').attributes('aria-label')).toBe('Role');
    });

    it('shows the joined values as selected', () => {
        const search = mountMultiple({ modelValue: '2,identity' }).getComponent(VCFormSelectSearch);

        expect(search.props('modelValue')).toEqual(['identity', '2']);
        expect(search.props('placeholder')).toBe('...');
        expect(mountMultiple({ modelValue: 'identity;entity', separator: ';' })
            .getComponent(VCFormSelectSearch).props('modelValue')).toEqual(['identity', 'entity']);
    });

    it('joins picked values in option order and clears to an empty string', async () => {
        const wrapper = mountMultiple({ modelValue: 'entity' });
        const search = wrapper.getComponent(VCFormSelectSearch);

        await search.vm.$emit('update:modelValue', ['entity', 'identity']);
        await search.vm.$emit('update:modelValue', []);
        await search.vm.$emit('update:modelValue', ['entity']);

        expect(wrapper.emitted('update:modelValue')).toEqual([['identity,entity'], ['']]);
    });

    it('picks through the dropdown', async () => {
        const wrapper = mountMultiple({ modelValue: 'entity' });

        await wrapper.get('input').trigger('focus');
        await nextTick();

        const item = wrapper.findAll('[role="option"]').find((option) => option.text().includes('Identity'));

        await item!.trigger('mousedown');
        await item!.trigger('click');

        expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['identity,entity']);
    });

    it('warns about a separator longer than one character', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        mountMultiple({ separator: '::' });

        expect(warn.mock.calls.some(([message]) => String(message).includes('custom validator check failed for prop "separator"'))).toBe(true);
        warn.mockRestore();
    });

    it('does not pick a disabled option through the dropdown', async () => {
        const wrapper = mountMultiple({
            modelValue: '',
            options: [{
                value: 'identity', 
                label: 'Identity', 
                disabled: true, 
            }, ...many.slice(1)],
        });

        await wrapper.get('input').trigger('focus');
        await nextTick();

        const item = wrapper.findAll('[role="option"]').find((option) => option.text().includes('Identity'));

        expect(item!.attributes('aria-disabled')).toBe('true');

        await item!.trigger('mousedown');
        await item!.trigger('click');

        expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('shows nothing selected for a value it cannot show, and replaces it on change', async () => {
        const wrapper = mountMultiple({ modelValue: '!identity' });
        const search = wrapper.getComponent(VCFormSelectSearch);

        expect(search.props('modelValue')).toEqual([]);

        await search.vm.$emit('update:modelValue', ['entity']);
        expect(wrapper.emitted('update:modelValue')).toEqual([['entity']]);
    });

    it('shows the any placeholder only for an empty model', async () => {
        const wrapper = mountMultiple({ modelValue: '!identity' });
        const placeholder = () => wrapper.getComponent(VCFormSelectSearch).props('placeholder');

        // An unshowable value still filters: it is not "any".
        expect(placeholder()).not.toBe('Any');

        // Options still loading: the value is not "any" either.
        await wrapper.setProps({ modelValue: 'identity', options: [] });
        expect(placeholder()).not.toBe('Any');

        await wrapper.setProps({ modelValue: ',' });
        expect(placeholder()).toBe('Any');
    });
});
