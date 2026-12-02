// @vitest-environment jsdom
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import { VCFormSelect } from '@vuecs/forms';
import vuecsFilters, { FILTER_SEARCH_DEBOUNCE, VCFilterPanel, VCFilterSearch } from '../../src';

const fields = [{ value: 'name', label: 'Name' }, { value: 'email', label: 'Email' }];

const mountSearch = (props: Record<string, unknown> = {}) => mount(VCFilterSearch, {
    props,
    global: { plugins: [[vuecsFilters, {}]] },
});

const inputOf = (wrapper: ReturnType<typeof mountSearch>) => wrapper.get('input');

describe('<VCFilterSearch>', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('emits the trimmed term once the debounce settles', async () => {
        const wrapper = mountSearch();

        await inputOf(wrapper).setValue('  alice ');
        vi.advanceTimersByTime(FILTER_SEARCH_DEBOUNCE - 1);
        expect(wrapper.emitted('update:modelValue')).toBeUndefined();

        vi.advanceTimersByTime(1);
        expect(wrapper.emitted('update:modelValue')).toEqual([['alice']]);
    });

    it('does not emit a term equal to the current value', async () => {
        const wrapper = mountSearch({ modelValue: 'alice' });

        await inputOf(wrapper).setValue('alice ');
        vi.advanceTimersByTime(FILTER_SEARCH_DEBOUNCE);

        expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('keeps what the user typed when the echo of an earlier term arrives', async () => {
        const wrapper = mountSearch();

        await inputOf(wrapper).setValue('alice');
        vi.advanceTimersByTime(FILTER_SEARCH_DEBOUNCE);
        await inputOf(wrapper).setValue('alice b');
        await wrapper.setProps({ modelValue: 'alice' });

        expect(inputOf(wrapper).element.value).toBe('alice b');
    });

    it('takes a value it did not emit', async () => {
        const wrapper = mountSearch({ modelValue: 'alice' });

        await inputOf(wrapper).setValue('alice b');
        await wrapper.setProps({ modelValue: 'bob' });

        expect(inputOf(wrapper).element.value).toBe('bob');
    });

    it('sends a clear while the previous term is still on its way', async () => {
        const wrapper = mountSearch();

        await inputOf(wrapper).setValue('alice');
        vi.advanceTimersByTime(FILTER_SEARCH_DEBOUNCE);
        await inputOf(wrapper).setValue('');
        vi.advanceTimersByTime(FILTER_SEARCH_DEBOUNCE);

        expect(wrapper.emitted('update:modelValue')).toEqual([['alice'], ['']]);
    });

    it('offers search in only with fields', async () => {
        expect(mountSearch().findComponent(VCFormSelect).exists()).toBe(false);

        const wrapper = mountSearch({ fields, field: 'gone' });
        const select = wrapper.getComponent(VCFormSelect);
        const labels = () => (select.props('options') as { label: string }[]).map((o) => o.label);

        expect(select.props('modelValue')).toBe('__any');
        expect(labels()).toEqual(['All fields', 'Name', 'Email']);
        expect(wrapper.get('[role="combobox"]').attributes('aria-label')).toBe('Search in');
        expect(wrapper.get('input').attributes('aria-label')).toBe('Search');

        await wrapper.setProps({ searchInLabel: 'Match in' });
        expect(wrapper.get('[role="combobox"]').attributes('aria-label')).toBe('Match in');

        await wrapper.setProps({ field: 'email' });
        expect(select.props('modelValue')).toBe('email');

        await wrapper.setProps({ defaultFieldLabel: 'Name and email' });
        expect(labels()[0]).toBe('Name and email');

        await select.emit('update:modelValue', 'name');
        expect(wrapper.emitted('update:field')).toEqual([['name']]);
    });

    it('emits nothing after unmount', async () => {
        const wrapper = mountSearch();

        await inputOf(wrapper).setValue('alice');
        wrapper.unmount();
        vi.advanceTimersByTime(FILTER_SEARCH_DEBOUNCE);

        expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('drops a draft when the enclosing panel resets, even if the value is already empty', async () => {
        const wrapper = mount(
            () => h(VCFilterPanel, { active: true }, { default: () => h(VCFilterSearch) }),
            { global: { plugins: [[vuecsFilters, {}]] } },
        );
        const search = wrapper.getComponent(VCFilterSearch);

        await wrapper.get('input').setValue('alice');
        await wrapper.get('[data-action=reset]').trigger('click');
        vi.advanceTimersByTime(FILTER_SEARCH_DEBOUNCE * 2);

        expect(search.emitted('update:modelValue')).toBeUndefined();
        expect((wrapper.get('input').element as HTMLInputElement).value).toBe('');
    });
});
