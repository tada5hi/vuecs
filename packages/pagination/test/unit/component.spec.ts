// @vitest-environment jsdom
import {
    describe,
    expect,
    it,
} from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import type { App } from 'vue';
import {
    computed,
    defineComponent,
    h,
    nextTick,
    ref,
} from 'vue';
import { VCPagination } from '../../src';
import type { PaginationMeta } from '../../src';

const themePlugin = {
    install: (app: any) => {
        installThemeManager(app);
        installDefaultsManager(app);
    },
};

const findPageButton = (wrapper: ReturnType<typeof mount>, page: number) => wrapper
    .findAll('button[data-type="page"]')
    .find((b) => b.text().trim() === String(page));

describe('VCPagination', () => {
    it('should name a <nav> root from the label default, and let an aria-label attr win', () => {
        const named = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                as: 'nav',
            },
            global: { plugins: [themePlugin] },
        });

        expect(named.find('nav').attributes('aria-label')).toBe('Pagination');

        const localized = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                as: 'nav',
                label: 'Seitennavigation',
            },
            global: { plugins: [themePlugin] },
        });

        expect(localized.find('nav').attributes('aria-label')).toBe('Seitennavigation');

        const overridden = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                as: 'nav',
                label: 'Seitennavigation',
            },
            attrs: { 'aria-label': 'Results pages' },
            global: { plugins: [themePlugin] },
        });

        expect(overridden.find('nav').attributes('aria-label')).toBe('Results pages');
    });

    it('should not label a non-nav root', () => {
        const wrapper = mount(VCPagination, {
            props: { total: 50, limit: 10 },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('ul').attributes('aria-label')).toBeUndefined();
    });

    it('should bind fallthrough attrs on the pagination root', () => {
        const wrapper = mount(VCPagination, {
            props: { total: 50, limit: 10 },
            attrs: { 'data-testid': 'pager', class: 'extra' },
            global: { plugins: [themePlugin] },
        });
        const root = wrapper.find('[data-testid="pager"]');

        expect(root.exists()).toBe(true);
        expect(root.classes()).toEqual(expect.arrayContaining(['vc-pagination', 'extra']));
    });

    it('should render with default theme class', () => {
        const wrapper = mount(VCPagination, {
            props: { total: 50, limit: 10 },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('.vc-pagination').exists()).toBe(true);
    });

    it('should render page buttons for multiple pages', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 0,
            },
            global: { plugins: [themePlugin] },
        });
        const pageButtons = wrapper.findAll('button[data-type="page"]');

        expect(pageButtons.length).toBeGreaterThanOrEqual(3);
    });

    it('should emit load event on page click', async () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 0,
            },
            global: { plugins: [themePlugin] },
        });
        const pageTwo = findPageButton(wrapper, 2);

        expect(pageTwo).toBeTruthy();
        await pageTwo!.trigger('click');
        expect(wrapper.emitted('load')).toBeTruthy();

        const loadData = wrapper.emitted('load')![0][0] as any;

        expect(loadData.page).toBe(2);
        expect(loadData.offset).toBe(10);
        expect(loadData.limit).toBe(10);
    });

    it('should not emit load when clicking current page', async () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 0,
            },
            global: { plugins: [themePlugin] },
        });
        const pageOne = findPageButton(wrapper, 1);

        expect(pageOne).toBeTruthy();
        await pageOne!.trigger('click');
        expect(wrapper.emitted('load')).toBeFalsy();
    });

    it('should not emit load when busy', async () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 0,
                busy: true,
            },
            global: { plugins: [themePlugin] },
        });
        const pageTwo = findPageButton(wrapper, 2);

        expect(pageTwo).toBeTruthy();
        await pageTwo!.trigger('click');
        expect(wrapper.emitted('load')).toBeFalsy();
    });

    it('should apply active class to current page', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 0,
            },
            global: { plugins: [themePlugin] },
        });
        const activeButtons = wrapper.findAll('.active');

        expect(activeButtons).toHaveLength(1);
    });

    it('should accept a spread state object via v-bind', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 30,
                limit: 10,
                offset: 10,
            },
            global: { plugins: [themePlugin] },
        });
        const activeButtons = wrapper.findAll('.active');

        expect(activeButtons).toHaveLength(1);
        expect(activeButtons[0].text().trim()).toBe('2');
    });

    it('should hide First/Prev when hideDisabled and on page 1', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 0,
                hideDisabled: true,
            },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[aria-label="First"]').exists()).toBe(false);
        expect(wrapper.find('button[aria-label="Previous"]').exists()).toBe(false);
        expect(wrapper.find('button[aria-label="Next"]').exists()).toBe(true);
        expect(wrapper.find('button[aria-label="Last"]').exists()).toBe(true);
    });

    it('should hide Next/Last when hideDisabled and on the last page', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 40,
                hideDisabled: true,
            },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[aria-label="First"]').exists()).toBe(true);
        expect(wrapper.find('button[aria-label="Previous"]').exists()).toBe(true);
        expect(wrapper.find('button[aria-label="Next"]').exists()).toBe(false);
        expect(wrapper.find('button[aria-label="Last"]').exists()).toBe(false);
    });

    it('should render all edge controls when hideDisabled and on a middle page', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 20,
                hideDisabled: true,
            },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[aria-label="First"]').exists()).toBe(true);
        expect(wrapper.find('button[aria-label="Previous"]').exists()).toBe(true);
        expect(wrapper.find('button[aria-label="Next"]').exists()).toBe(true);
        expect(wrapper.find('button[aria-label="Last"]').exists()).toBe(true);
    });

    it('should render edge controls disabled (not hidden) when hideDisabled is false on page 1', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 0,
                hideDisabled: false,
            },
            global: { plugins: [themePlugin] },
        });
        const first = wrapper.find('button[aria-label="First"]');
        const prev = wrapper.find('button[aria-label="Previous"]');

        expect(first.exists()).toBe(true);
        expect(prev.exists()).toBe(true);
        expect(first.attributes('disabled')).toBeDefined();
        expect(prev.attributes('disabled')).toBeDefined();
    });

    it('should render only one page-type button when total <= limit', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 5,
                limit: 10,
                offset: 0,
            },
            global: { plugins: [themePlugin] },
        });
        const pageButtons = wrapper.findAll('button[data-type="page"]');

        expect(pageButtons).toHaveLength(1);
        expect(pageButtons[0].text().trim()).toBe('1');
    });

    it('falls back to visible label text on edge buttons when no icon resolves', () => {
        // No icon preset installed → `defaults.<edge>Icon` is empty.
        // The label string falls back to visible text so the button isn't
        // empty, even with `withText: false`.
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 20,
            },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[aria-label="First"]').text()).toBe('First');
        expect(wrapper.find('button[aria-label="Previous"]').text()).toBe('Previous');
        expect(wrapper.find('button[aria-label="Next"]').text()).toBe('Next');
        expect(wrapper.find('button[aria-label="Last"]').text()).toBe('Last');
    });

    it('renders icon-only (no label) by default when an icon resolves', () => {
        // Icon configured per-instance — text label suppressed because
        // `withText` defaults to `false`. The resolved label is bound as
        // `aria-label`, so the button keeps its accessible name.
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 20,
                firstIcon: 'lucide:chevrons-left',
                prevIcon: 'lucide:chevron-left',
                nextIcon: 'lucide:chevron-right',
                lastIcon: 'lucide:chevrons-right',
            },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[aria-label="First"]').text()).toBe('');
        expect(wrapper.find('button[aria-label="Previous"]').text()).toBe('');
        expect(wrapper.find('button[aria-label="Next"]').text()).toBe('');
        expect(wrapper.find('button[aria-label="Last"]').text()).toBe('');
    });

    it('withText: true forces label text alongside the icon', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 20,
                withText: true,
                firstIcon: 'lucide:chevrons-left',
                prevIcon: 'lucide:chevron-left',
                nextIcon: 'lucide:chevron-right',
                lastIcon: 'lucide:chevrons-right',
            },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[aria-label="First"]').text()).toBe('First');
        expect(wrapper.find('button[aria-label="Previous"]').text()).toBe('Previous');
        expect(wrapper.find('button[aria-label="Next"]').text()).toBe('Next');
        expect(wrapper.find('button[aria-label="Last"]').text()).toBe('Last');
    });

    it('per-instance label props override the defaults', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 20,
                prevLabel: 'Zurück',
                nextLabel: 'Weiter',
            },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[aria-label="Zurück"]').text()).toBe('Zurück');
        expect(wrapper.find('button[aria-label="Weiter"]').text()).toBe('Weiter');
    });

    it('empty-string label + no icon suppresses vuecs label content (Reka fallback also suppressed)', () => {
        // Setting `prevLabel: ''` AND no icon means both the icon and
        // label branches are empty. The `aria-hidden` placeholder span
        // fills Reka's default slot so its "Prev page" fallback doesn't
        // leak. Reka's `aria-label="Previous Page"` still names the
        // button.
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 20,
                prevLabel: '',
            },
            global: { plugins: [themePlugin] },
        });
        const prev = wrapper.find('button[aria-label="Previous Page"]');

        expect(prev.text()).toBe('');
        expect(prev.attributes('aria-label')).toBe('Previous Page');
    });

    it('empty consumer slot does not leak Reka fallback text', () => {
        // A consumer passing `<template #prev></template>` (empty slot)
        // would, under a naive `<slot v-if="$slots.prev" />` pattern,
        // result in Reka's `<slot>Prev page</slot>` fallback firing.
        // The wrapper uses `<slot name="prev">…fallback…</slot>` so Vue's
        // native slot fallback (which renders when the slot returns
        // only comment vnodes / empty array) kicks in and the icon /
        // label / placeholder branch renders instead. Reka's
        // `aria-label="Previous"` keeps the button accessible.
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 20,
                prevIcon: 'lucide:chevron-left',
            },
            slots: { prev: '' },
            global: { plugins: [themePlugin] },
        });
        const prev = wrapper.find('button[aria-label="Previous"]');

        expect(prev.text()).not.toMatch(/Prev page/i);
    });

    it('full-button slot wins over icon prop and label default', () => {
        const wrapper = mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 20,
                prevIcon: 'lucide:chevron-left',
            },
            slots: { prev: '<span class="custom-prev">go back</span>' },
            global: { plugins: [themePlugin] },
        });
        const prev = wrapper.find('button[aria-label="Previous"]');

        expect(prev.find('.custom-prev').exists()).toBe(true);
        expect(prev.text()).toBe('go back');
        // Icon prop ignored when full slot present
        expect(prev.text()).not.toContain('Previous');
    });

    describe('accessible names (#1794)', () => {
        const mountWith = (
            props: Record<string, unknown>,
            defaults?: Record<string, unknown>,
        ) => mount(VCPagination, {
            props: {
                total: 50,
                limit: 10,
                offset: 20,
                ...props,
            },
            global: {
                plugins: [{
                    install: (app: App) => {
                        installThemeManager(app);
                        installDefaultsManager(app, defaults ? { defaults: { pagination: defaults } } : {});
                    },
                }],
            },
        });

        const edgeLabels = (wrapper: ReturnType<typeof mount>) => wrapper
            .findAll('button:not([data-type="page"])')
            .map((b) => b.attributes('aria-label'));

        it('binds the resolved edge labels as aria-label, overriding Reka', () => {
            const wrapper = mountWith({ firstIcon: 'lucide:chevrons-left' });

            expect(edgeLabels(wrapper)).toEqual(['First', 'Previous', 'Next', 'Last']);
        });

        it('edge aria-label follows the label props', () => {
            const wrapper = mountWith({
                firstLabel: 'Erste',
                prevLabel: 'Zurück',
                nextLabel: 'Weiter',
                lastLabel: 'Letzte',
                firstIcon: 'lucide:chevrons-left',
            });

            expect(edgeLabels(wrapper)).toEqual(['Erste', 'Zurück', 'Weiter', 'Letzte']);
        });

        it('edge aria-label follows global defaults (incl. reactive sources)', async () => {
            const next = ref('Weiter');
            const wrapper = mountWith({}, {
                firstLabel: 'Erste',
                prevLabel: computed(() => 'Zurück'),
                nextLabel: next,
                lastLabel: 'Letzte',
            });

            expect(edgeLabels(wrapper)).toEqual(['Erste', 'Zurück', 'Weiter', 'Letzte']);

            next.value = 'Nächste';
            await nextTick();

            expect(wrapper.find('button[aria-label="Nächste"]').exists()).toBe(true);
        });

        it('falls back to Reka\'s aria-label when a label resolves to \'\'', () => {
            const wrapper = mountWith({ firstLabel: '', lastLabel: '' });

            expect(edgeLabels(wrapper)).toEqual(['First Page', 'Previous', 'Next', 'Last Page']);
        });

        it('names page buttons "Page N" by default', () => {
            const wrapper = mountWith({});
            const labels = wrapper.findAll('button[data-type="page"]')
                .map((b) => [b.text().trim(), b.attributes('aria-label')]);

            expect(labels.length).toBeGreaterThan(0);
            labels.forEach(([text, label]) => expect(label).toBe(`Page ${text}`));
        });

        it('pageLabel prop names page buttons', () => {
            const wrapper = mountWith({ pageLabel: (page: number) => `Seite ${page}` });

            expect(findPageButton(wrapper, 3)!.attributes('aria-label')).toBe('Seite 3');
        });

        it('pageLabel global default names page buttons', () => {
            const wrapper = mountWith({}, { pageLabel: (page: number) => `Seite ${page}` });

            expect(findPageButton(wrapper, 3)!.attributes('aria-label')).toBe('Seite 3');
        });

        it('a null pageLabel keeps Reka\'s page label instead of throwing', () => {
            const wrapper = mountWith({ pageLabel: null });

            expect(wrapper.find('button[aria-label="Page 2"]').exists()).toBe(true);
        });

        it('pageLabel prop wins over the global default', () => {
            const wrapper = mountWith(
                { pageLabel: (page: number) => `Pagina ${page}` },
                { pageLabel: (page: number) => `Seite ${page}` },
            );

            expect(findPageButton(wrapper, 3)!.attributes('aria-label')).toBe('Pagina 3');
        });
    });

    describe('clampPage', () => {
        const mountAt = (props: Record<string, unknown>) => mount(VCPagination, {
            props: {
                total: 100,
                limit: 10,
                offset: 80,
                ...props,
            },
            global: { plugins: [themePlugin] },
        });

        it('defaults to false: a shrinking total leaves the offset alone', async () => {
            const wrapper = mountAt({});

            await wrapper.setProps({ total: 30 });
            await nextTick();

            expect(wrapper.props('clampPage')).toBe(false);
            expect(wrapper.emitted('load')).toBeFalsy();
        });

        it('emits exactly one load for the last valid page when total shrinks', async () => {
            const wrapper = mountAt({ clampPage: true });

            expect(wrapper.emitted('load')).toBeFalsy();

            await wrapper.setProps({ total: 30 });
            await nextTick();

            expect(wrapper.emitted('load')).toEqual([[{
                page: 3,
                offset: 20,
                limit: 10,
                total: 3,
            }]]);
        });

        it('corrects an out-of-range offset on mount', () => {
            const wrapper = mountAt({ clampPage: true, total: 30 });

            expect(wrapper.emitted('load')).toEqual([[{
                page: 3,
                offset: 20,
                limit: 10,
                total: 3,
            }]]);
        });

        it('holds a correction while busy and emits it once busy ends', async () => {
            const wrapper = mountAt({ clampPage: true, busy: true });

            await wrapper.setProps({ total: 30 });
            await flushPromises();

            expect(wrapper.emitted('load')).toBeFalsy();

            await wrapper.setProps({ busy: false });
            await flushPromises();

            expect(wrapper.emitted('load')).toEqual([[{
                page: 3,
                offset: 20,
                limit: 10,
                total: 3,
            }]]);
        });

        it('emits once when busy ends together with another page-count change', async () => {
            const wrapper = mountAt({ clampPage: true, busy: true });

            await wrapper.setProps({ total: 30 });
            await wrapper.setProps({ busy: false, total: 20 });
            await flushPromises();

            expect(wrapper.emitted('load')).toEqual([[{
                page: 2,
                offset: 10,
                limit: 10,
                total: 2,
            }]]);
        });

        it('applies a correction from a mutate()-style busy sequence', async () => {
            const total = ref(81);
            const busy = ref(false);
            const loads: PaginationMeta[] = [];

            mount(defineComponent({
                setup() {
                    return () => h(VCPagination, {
                        total: total.value,
                        limit: 10,
                        offset: 80,
                        busy: busy.value,
                        clampPage: true,
                        onLoad: (meta: PaginationMeta) => {
                            loads.push(meta); 
                        },
                    });
                },
            }), { global: { plugins: [themePlugin] } });

            // `@vuecs/data`'s `mutate()`: `busy` ends a microtask after the
            // mutation shrank `total`, after Reka's one-off clamp emit.
            const mutate = async (fn: () => Promise<void>) => {
                busy.value = true;

                try {
                    await fn();
                } finally {
                    busy.value = false;
                }
            };

            await mutate(async () => {
                await Promise.resolve();
                total.value = 80;
            });
            await flushPromises();

            expect(loads).toEqual([{
                page: 8,
                offset: 70,
                limit: 10,
                total: 8,
            }]);
        });

        it('emits nothing when the parent fixed the offset while busy', async () => {
            const wrapper = mountAt({ clampPage: true, busy: true });

            await wrapper.setProps({ total: 30 });
            await wrapper.setProps({ offset: 20 });
            await wrapper.setProps({ busy: false });
            await flushPromises();

            expect(wrapper.emitted('load')).toBeFalsy();
        });

        it('emits nothing when busy toggles without a pending correction', async () => {
            const wrapper = mountAt({ clampPage: true });

            await wrapper.setProps({ busy: true });
            await wrapper.setProps({ busy: false });
            await flushPromises();

            expect(wrapper.emitted('load')).toBeFalsy();
        });

        it('does not emit when total drops to 0', async () => {
            const wrapper = mountAt({ clampPage: true });

            await wrapper.setProps({ total: 0 });
            await nextTick();

            expect(wrapper.emitted('load')).toBeFalsy();
        });

        it('keeps the offset page after a temporary total of 0', async () => {
            const wrapper = mountAt({ clampPage: true, offset: 50 });

            await wrapper.setProps({ total: 0 });
            await wrapper.setProps({ total: 100 });
            await flushPromises();

            expect(wrapper.emitted('load')).toBeFalsy();
            expect(wrapper.find('[data-selected]').text()).toBe('6');
        });

        it('emits once when the parent applies the corrected offset', async () => {
            const offset = ref(80);
            const total = ref(100);
            const loads: PaginationMeta[] = [];

            mount(defineComponent({
                setup() {
                    return () => h(VCPagination, {
                        total: total.value,
                        limit: 10,
                        offset: offset.value,
                        clampPage: true,
                        onLoad: (meta: PaginationMeta) => {
                            loads.push(meta);
                            offset.value = meta.offset;
                        },
                    });
                },
            }), { global: { plugins: [themePlugin] } });

            total.value = 30;
            await flushPromises();

            expect(loads).toEqual([{
                page: 3,
                offset: 20,
                limit: 10,
                total: 3,
            }]);
        });
    });
});
