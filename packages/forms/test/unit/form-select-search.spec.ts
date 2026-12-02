// @vitest-environment jsdom
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { mount } from '@vue/test-utils';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import type { App } from 'vue';
import { default as VCFormSelectSearch } from '../../src/components/form-select-search/FormSelectSearch.vue';
import type { FormOption } from '../../src/types';

const themePlugin = {
    install: (app: App) => {
        installThemeManager(app);
        installDefaultsManager(app);
    },
};

const options: FormOption[] = [
    { value: 'alice', label: 'Alice' },
    { value: 'bob', label: 'Bob' },
    { value: 'carol', label: 'Carol' },
];

const itemLabels = (wrapper: ReturnType<typeof mount>) => wrapper
    .findAll('.vc-form-select-search-item')
    .map((item) => item.text());

describe('VCFormSelectSearch', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('filters options locally by default', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').setValue('bo');

        expect(itemLabels(wrapper)).toEqual(['Bob']);
    });

    it('renders options as given (no local filtering) in remote mode', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options, remote: true },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').setValue('bo');

        expect(itemLabels(wrapper)).toEqual(['Alice', 'Bob', 'Carol']);
    });

    it('emits the typed term debounced via update:search', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: {
                options,
                remote: true,
                searchDebounce: 300,
            },
            global: { plugins: [themePlugin] },
        });

        const input = wrapper.find('input');

        await input.setValue('a');
        await input.setValue('al');

        vi.advanceTimersByTime(299);
        expect(wrapper.emitted('update:search')).toBeUndefined();

        vi.advanceTimersByTime(1);
        expect(wrapper.emitted('update:search')).toEqual([['al']]);
    });

    it('defaults searchDebounce to 250ms', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options, remote: true },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').setValue('x');

        vi.advanceTimersByTime(249);
        expect(wrapper.emitted('update:search')).toBeUndefined();

        vi.advanceTimersByTime(1);
        expect(wrapper.emitted('update:search')).toEqual([['x']]);
    });

    it('emits immediately when searchDebounce is 0', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options, searchDebounce: 0 },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').setValue('c');

        expect(wrapper.emitted('update:search')).toEqual([['c']]);
    });

    it('also emits update:search in local mode', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').setValue('ca');
        vi.runAllTimers();

        expect(wrapper.emitted('update:search')).toEqual([['ca']]);
    });

    it('drops a pending emit on unmount', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options, remote: true },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').setValue('a');

        const emitted = wrapper.emitted();

        wrapper.unmount();
        vi.runAllTimers();

        expect(emitted['update:search']).toBeUndefined();
    });

    it('keeps the selected label when options no longer contain it', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: {
                options,
                modelValue: 'bob',
                remote: true,
            },
            global: { plugins: [themePlugin] },
        });

        expect((wrapper.find('input').element as HTMLInputElement).value).toBe('Bob');

        await wrapper.setProps({ options: [{ value: 'dave', label: 'Dave' }] });
        await wrapper.setProps({ modelValue: 'bob' });

        expect((wrapper.find('input').element as HTMLInputElement).value).toBe('Bob');
    });

    it('resolves a value set from outside via a label seen earlier', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: {
                options,
                modelValue: null,
                remote: true,
            },
            global: { plugins: [themePlugin] },
        });

        await wrapper.setProps({ options: [{ value: 'dave', label: 'Dave' }] });
        await wrapper.setProps({ modelValue: 'carol' });

        expect((wrapper.find('input').element as HTMLInputElement).value).toBe('Carol');
    });

    it('resolves the selected label once options arrive asynchronously', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: {
                options: [],
                modelValue: 'bob',
                remote: true,
            },
            global: { plugins: [themePlugin] },
        });

        expect((wrapper.find('input').element as HTMLInputElement).value).toBe('');

        await wrapper.setProps({ options });

        expect((wrapper.find('input').element as HTMLInputElement).value).toBe('Bob');
    });

    it('keeps multi-select chips for values missing from the current options', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: {
                options,
                modelValue: ['alice'],
                remote: true,
            },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').trigger('focus');
        await wrapper.findAll('.vc-form-select-search-item')[1].trigger('mousedown');
        expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([['alice', 'bob']]);

        await wrapper.setProps({
            options: [{ value: 'dave', label: 'Dave' }],
            modelValue: ['alice', 'bob'],
        });

        const chips = wrapper.findAll('.vc-form-select-search-selected-item').map((chip) => chip.text());

        expect(chips).toEqual(['Alice ×', 'Bob ×']);
    });

    it('does not overwrite the typed term when options change while open', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: {
                options,
                modelValue: 'bob',
                remote: true,
            },
            global: { plugins: [themePlugin] },
        });

        const input = wrapper.find('input');

        await input.trigger('focus');
        await input.setValue('da');
        await wrapper.setProps({ options: [{ value: 'dave', label: 'Dave' }] });

        expect((input.element as HTMLInputElement).value).toBe('da');
        expect(itemLabels(wrapper)).toEqual(['Dave']);
    });

    it('renders a busy indicator and aria-busy while busy', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: {
                options: [],
                remote: true,
                busy: true,
            },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.attributes('aria-busy')).toBe('true');

        const busy = wrapper.find('.vc-form-select-search-busy');

        expect(busy.exists()).toBe(true);
        expect(busy.attributes('role')).toBe('status');
        expect(busy.text()).toBe('Loading...');

        await wrapper.setProps({ busy: false });

        expect(wrapper.attributes('aria-busy')).toBeUndefined();
        expect(wrapper.find('.vc-form-select-search-busy').exists()).toBe(false);
    });

    it('renders the busy slot when provided', () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { busy: true },
            slots: { busy: '<span class="custom-busy">Searching</span>' },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('.custom-busy').text()).toBe('Searching');
    });

    it('resolves busyContent through the defaults manager', () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { busy: true },
            global: {
                plugins: [{
                    install: (app: App) => {
                        installThemeManager(app);
                        installDefaultsManager(app, { defaults: { formSelectSearch: { busyContent: 'Lädt...' } } });
                    },
                }],
            },
        });

        expect(wrapper.find('.vc-form-select-search-busy').text()).toBe('Lädt...');
    });
});
