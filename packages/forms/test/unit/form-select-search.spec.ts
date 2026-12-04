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
            props: {
                options, 
                remote: true, 
                searchDebounce: 0, 
            },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').setValue('c');

        expect(wrapper.emitted('update:search')).toEqual([['c']]);
    });

    it('does not emit update:search outside remote mode', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').setValue('ca');
        await wrapper.find('input').trigger('focus');
        vi.runAllTimers();

        expect(wrapper.emitted('update:search')).toBeUndefined();
    });

    it('drops a pending emit on unmount', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options, remote: true },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').setValue('a');

        const emitted = wrapper.emitted();

        expect(vi.getTimerCount()).toBe(1);
        wrapper.unmount();
        // the debounce timer is cleared, not merely ignored by Vue's emit
        expect(vi.getTimerCount()).toBe(0);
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

    it('only keeps labels of picked or selected values in remote mode', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: {
                options,
                modelValue: null,
                remote: true,
            },
            global: { plugins: [themePlugin] },
        });

        const input = wrapper.find('input');

        // carol was only listed, never selected: its label is not cached.
        await wrapper.setProps({ options: [{ value: 'dave', label: 'Dave' }] });
        await wrapper.setProps({ modelValue: 'carol' });
        expect((input.element as HTMLInputElement).value).toBe('');

        // dave is picked: its label survives the next term's matches.
        await input.trigger('focus');
        await wrapper.find('.vc-form-select-search-item').trigger('click');
        await wrapper.setProps({ modelValue: 'dave' });
        await wrapper.setProps({ options: [{ value: 'erin', label: 'Erin' }] });
        expect((input.element as HTMLInputElement).value).toBe('Dave');

        // Once deselected, dave's label is pruned.
        await wrapper.setProps({ modelValue: null });
        await wrapper.setProps({ modelValue: 'dave' });
        expect((input.element as HTMLInputElement).value).toBe('');
    });

    it('does not resolve labels from earlier option lists outside remote mode', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options, modelValue: null },
            global: { plugins: [themePlugin] },
        });

        await wrapper.setProps({ options: [{ value: 'dave', label: 'Dave' }] });
        await wrapper.setProps({ modelValue: 'carol' });

        expect((wrapper.find('input').element as HTMLInputElement).value).toBe('');
    });

    it('keeps typed text when options change identity with the same content', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options },
            global: { plugins: [themePlugin] },
        });

        const input = wrapper.find('input');

        await input.trigger('focus');
        await input.setValue('xy');
        await input.trigger('keydown', { key: 'Tab' });
        await wrapper.setProps({ options: options.map((option) => ({ ...option })) });

        expect((input.element as HTMLInputElement).value).toBe('xy');
    });

    it('keeps the highlighted item when options change identity with the same content', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options },
            global: { plugins: [themePlugin] },
        });

        const input = wrapper.find('input');

        await input.trigger('focus');
        await input.trigger('keyup', { key: 'ArrowDown' });
        await input.trigger('keyup', { key: 'ArrowDown' });
        await wrapper.setProps({ options: options.map((option) => ({ ...option })) });

        expect(wrapper.find('.vc-form-select-search-item.current').text()).toBe('Bob');
    });

    it('does not auto-pick a single (possibly stale) match on Enter in remote mode', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options: [{ value: 'alice', label: 'Alice' }], remote: true },
            global: { plugins: [themePlugin] },
        });

        const input = wrapper.find('input');

        await input.trigger('focus');
        await input.setValue('bo');
        await input.trigger('keydown', { key: 'Enter' });

        expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('does not fall back to the first match on Enter in remote mode', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options, remote: true },
            global: { plugins: [themePlugin] },
        });

        const input = wrapper.find('input');

        await input.trigger('focus');
        await input.setValue('ca');
        await input.trigger('keydown', { key: 'Enter' });

        expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('picks the highlighted match on Enter in remote mode', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options, remote: true },
            global: { plugins: [themePlugin] },
        });

        const input = wrapper.find('input');

        await input.trigger('focus');
        await input.trigger('keyup', { key: 'ArrowDown' });
        await input.trigger('keyup', { key: 'ArrowDown' });
        await input.trigger('keydown', { key: 'Enter' });

        expect(wrapper.emitted('update:modelValue')).toEqual([['bob']]);
    });

    it('emits an empty term at once when focus clears the input in remote mode', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: {
                options,
                modelValue: 'bob',
                remote: true,
            },
            global: { plugins: [themePlugin] },
        });

        const input = wrapper.find('input');

        await input.setValue('bo');
        await input.trigger('focus');

        expect((input.element as HTMLInputElement).value).toBe('');
        expect(wrapper.emitted('update:search')).toEqual([['']]);

        // The pending `bo` emit is cancelled.
        vi.runAllTimers();
        expect(wrapper.emitted('update:search')).toEqual([['']]);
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
        await wrapper.findAll('.vc-form-select-search-item')[1].trigger('click');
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
        expect(busy.text()).toBe('Loading...');

        await wrapper.setProps({ busy: false });

        expect(wrapper.attributes('aria-busy')).toBeUndefined();
        expect(wrapper.find('.vc-form-select-search-busy').exists()).toBe(false);
    });

    it('announces busy through a persistent live region outside the dropdown', async () => {
        const wrapper = mount(VCFormSelectSearch, {
            props: { options: [], remote: true },
            slots: { busy: '<span class="custom-busy">Searching</span>' },
            global: { plugins: [themePlugin] },
        });

        const status = () => wrapper.find('[role="status"]');

        expect(status().exists()).toBe(true);
        expect(status().attributes('aria-live')).toBe('polite');
        expect(status().text()).toBe('');
        expect(status().element.closest('.vc-form-select-search-content')).toBeNull();

        await wrapper.setProps({ busy: true });
        expect(status().text()).toBe('Loading...');
        expect(wrapper.findAll('[role="status"]')).toHaveLength(1);

        await wrapper.setProps({ busy: false });
        expect(status().text()).toBe('');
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

    describe('combobox accessibility (#1840)', () => {
        const mountSearch = (props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) => mount(VCFormSelectSearch, {
            props: { options, ...props },
            attrs,
            global: { plugins: [themePlugin] },
        });

        it('forwards id, name and aria attributes to the input, class and style to the root', () => {
            const wrapper = mountSearch({}, {
                id: 'actor',
                name: 'actor',
                'aria-label': 'Actor',
                'aria-describedby': 'actor-hint',
                'data-test': 'search',
                class: 'extra',
                style: 'width: 10rem;',
            });
            const input = wrapper.find('input');

            expect(input.attributes('id')).toBe('actor');
            expect(input.attributes('name')).toBe('actor');
            expect(input.attributes('aria-label')).toBe('Actor');
            expect(input.attributes('aria-describedby')).toBe('actor-hint');
            expect(input.attributes('data-test')).toBe('search');
            expect(wrapper.classes()).toEqual(expect.arrayContaining(['vc-form-select-search', 'extra']));
            expect(wrapper.attributes('style')).toContain('width: 10rem');
            expect(wrapper.attributes('id')).toBeUndefined();
            expect(wrapper.attributes('aria-label')).toBeUndefined();
        });

        it('marks the input as a list-autocomplete combobox that controls the listbox', async () => {
            const wrapper = mountSearch({ modelValue: 'bob' });
            const input = wrapper.find('input');
            const listbox = wrapper.find('[role="listbox"]');

            expect(input.attributes('role')).toBe('combobox');
            expect(input.attributes('aria-autocomplete')).toBe('list');
            expect(input.attributes('aria-expanded')).toBe('false');
            expect(listbox.attributes('id')).toBeTruthy();
            expect(input.attributes('aria-controls')).toBe(listbox.attributes('id'));
            expect(listbox.attributes('aria-multiselectable')).toBeUndefined();

            await input.trigger('focus');
            expect(input.attributes('aria-expanded')).toBe('true');

            const entries = wrapper.findAll('[role="option"]');

            expect(entries.map((entry) => entry.attributes('aria-selected'))).toEqual(['false', 'true', 'false']);
            expect(new Set(entries.map((entry) => entry.attributes('id'))).size).toBe(3);
            expect(input.attributes('aria-activedescendant')).toBeUndefined();

            await input.trigger('keyup', { key: 'ArrowDown' });
            await input.trigger('keyup', { key: 'ArrowDown' });
            expect(input.attributes('aria-activedescendant')).toBe(entries[1]!.attributes('id'));
        });

        it('marks the listbox multiselectable in multi mode', () => {
            const wrapper = mountSearch({ modelValue: [] });

            expect(wrapper.find('[role="listbox"]').attributes('aria-multiselectable')).toBe('true');
        });

        it('hides the busy row from the listbox (the live region announces it)', () => {
            const wrapper = mountSearch({ busy: true });

            const busy = wrapper.find('.vc-form-select-search-busy').element;

            expect(busy.closest('[aria-hidden="true"]')).not.toBeNull();
            expect(busy.closest('[role="listbox"]')).not.toBeNull();
        });

        it('closes an open list on Escape, and clears the term when it is closed', async () => {
            const wrapper = mountSearch({ modelValue: 'bob', remote: true }, { onKeydown: vi.fn() });
            const input = wrapper.find('input');

            await input.trigger('focus');
            await input.setValue('ca');
            // A real key press also fires keyup, which must not reopen the list.
            await input.trigger('keydown', { key: 'Escape' });
            await input.trigger('keyup', { key: 'Escape' });

            expect(input.attributes('aria-expanded')).toBe('false');
            // Closing restores the selected label, as a blur does.
            expect((input.element as HTMLInputElement).value).toBe('Bob');

            await input.trigger('keydown', { key: 'Escape' });

            expect((input.element as HTMLInputElement).value).toBe('');
            expect(wrapper.emitted('update:search')!.at(-1)).toEqual(['']);
            expect(wrapper.emitted('update:modelValue')).toBeUndefined();
        });

        it('stops Escape from reaching an enclosing dialog only while the list is open', async () => {
            const onKeydown = vi.fn();
            const wrapper = mount({
                components: { VCFormSelectSearch },
                setup: () => ({ options, onKeydown }),
                template: '<div @keydown="onKeydown"><VCFormSelectSearch :options="options" /></div>',
            }, { global: { plugins: [themePlugin] } });
            const input = wrapper.find('input');

            await input.trigger('focus');
            await input.trigger('keydown', { key: 'Escape' });
            expect(onKeydown).not.toHaveBeenCalled();

            await input.trigger('keydown', { key: 'Escape' });
            expect(onKeydown).toHaveBeenCalledTimes(1);
        });

        it('selects on click; a bare mousedown only keeps the focus', async () => {
            const wrapper = mountSearch({ modelValue: null });

            await wrapper.find('input').trigger('focus');

            const entry = wrapper.findAll('[role="option"]')[1]!;
            const mousedown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });

            entry.element.dispatchEvent(mousedown);
            expect(mousedown.defaultPrevented).toBe(true);
            expect(wrapper.emitted('update:modelValue')).toBeUndefined();

            await entry.trigger('click');
            expect(wrapper.emitted('update:modelValue')).toEqual([['bob']]);
        });

        it('reopens on a click into the still-focused input after a pick', async () => {
            const wrapper = mountSearch({ modelValue: null });
            const input = wrapper.find('input');

            await input.trigger('focus');
            await wrapper.findAll('[role="option"]')[1]!.trigger('click');
            expect(input.attributes('aria-expanded')).toBe('false');

            // The pick kept the focus, so no second `focus` event fires.
            await input.trigger('click');
            expect(input.attributes('aria-expanded')).toBe('true');

            await wrapper.findAll('[role="option"]')[2]!.trigger('click');
            expect(wrapper.emitted('update:modelValue')).toEqual([['bob'], ['carol']]);
        });

        describe('clearable', () => {
            it('renders an unset entry first that emits `null`', async () => {
                const wrapper = mountSearch({ modelValue: 'bob', clearable: true });
                const input = wrapper.find('input');

                await input.trigger('focus');

                const entries = wrapper.findAll('[role="option"]');

                expect(entries.map((entry) => entry.text())).toEqual(['None', 'Alice', 'Bob', 'Carol']);
                expect(entries[0]!.attributes('aria-selected')).toBe('false');

                await entries[0]!.trigger('click');

                expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
                expect(wrapper.emitted('change')).toEqual([[null]]);
                expect((input.element as HTMLInputElement).value).toBe('');
            });

            it('is selected while nothing is, and reachable by keyboard', async () => {
                const wrapper = mountSearch({ modelValue: 'bob', clearable: true });
                const input = wrapper.find('input');

                await input.trigger('focus');
                await input.trigger('keyup', { key: 'ArrowDown' });
                await input.trigger('keydown', { key: 'Enter' });

                expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);

                await wrapper.setProps({ modelValue: null });
                await input.trigger('focus');
                expect(wrapper.findAll('[role="option"]')[0]!.attributes('aria-selected')).toBe('true');
            });

            it('is hidden while a term is typed, and in multi mode', async () => {
                const wrapper = mountSearch({ modelValue: null, clearable: true });
                const input = wrapper.find('input');

                await input.trigger('focus');
                await input.setValue('o');
                expect(itemLabels(wrapper)).toEqual(['Bob', 'Carol']);

                const multi = mountSearch({ modelValue: [], clearable: true });

                await multi.find('input').trigger('focus');
                expect(itemLabels(multi)).toEqual(['Alice', 'Bob', 'Carol']);
            });

            it('gives a highlighted unset entry precedence over the single-match Enter shortcut', async () => {
                const wrapper = mountSearch({
                    modelValue: 'bob', 
                    clearable: true, 
                    maxItems: 1,
                });
                const input = wrapper.find('input');

                await input.trigger('focus');
                await input.trigger('keyup', { key: 'ArrowDown' });
                await input.trigger('keydown', { key: 'Enter' });

                expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
            });

            it('clears a bound value whose label has not loaded yet', async () => {
                const wrapper = mountSearch({
                    modelValue: 'bob', 
                    remote: true, 
                    options: [], 
                    clearable: true,
                });

                await wrapper.find('input').trigger('focus');

                const unset = wrapper.findAll('[role="option"]')[0]!;

                expect(unset.attributes('aria-selected')).toBe('false');

                await unset.trigger('click');
                expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
            });

            it('takes its label from the prop over the defaults manager', async () => {
                const wrapper = mount(VCFormSelectSearch, {
                    props: { options, clearable: true },
                    global: {
                        plugins: [{
                            install: (app: App) => {
                                installThemeManager(app);
                                installDefaultsManager(app, { defaults: { formSelectSearch: { clearLabel: 'Any' } } });
                            },
                        }],
                    },
                });

                await wrapper.find('input').trigger('focus');
                expect(itemLabels(wrapper)[0]).toBe('Any');

                await wrapper.setProps({ clearLabel: 'Anyone' });
                expect(itemLabels(wrapper)[0]).toBe('Anyone');
            });
        });
    });
});

describe('VCFormSelectSearch: disabled options', () => {
    const withDisabled: FormOption[] = [
        {
            value: 'alice', 
            label: 'Alice', 
            disabled: true, 
        },
        { value: 'bob', label: 'Bob' },
    ];

    const mountSearch = (modelValue: string[] | string | null) => mount(VCFormSelectSearch, {
        props: { options: withDisabled, modelValue },
        global: { plugins: [themePlugin] },
    });

    it('marks a disabled option and ignores a click on it', async () => {
        const wrapper = mountSearch([]);

        await wrapper.find('input').trigger('click');

        const items = wrapper.findAll('.vc-form-select-search-item');

        expect(items[0].attributes('aria-disabled')).toBe('true');
        expect(items[0].attributes('data-disabled')).toBe('');
        expect(items[1].attributes('aria-disabled')).toBeUndefined();

        await items[0].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toBeUndefined();

        await items[1].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([[['bob']]]);
    });

    it('does not pick a disabled option through the Enter shortcut', async () => {
        const wrapper = mountSearch(null);
        const input = wrapper.find('input');

        await input.trigger('click');
        await input.setValue('ali');
        expect(wrapper.findAll('.vc-form-select-search-item').map((item) => item.text())).toEqual(['Alice']);
        await input.trigger('keydown', { key: 'Enter' });

        expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('does not pick a highlighted disabled option on Enter', async () => {
        const wrapper = mountSearch([]);
        const input = wrapper.find('input');

        await input.trigger('click');
        await input.trigger('keyup', { key: 'ArrowDown' });
        await input.trigger('keydown', { key: 'Enter' });

        expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('still removes a selected disabled option through its chip', async () => {
        const wrapper = mountSearch(['alice']);

        await wrapper.find('.vc-form-select-search-selected-item').trigger('click');

        expect(wrapper.emitted('update:modelValue')).toEqual([[[]]]);
    });
});
