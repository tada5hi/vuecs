// @vitest-environment jsdom
import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import vuecsFilters, { VCFilterLayout } from '../../src';

const plugins = [[vuecsFilters, {}]] as const;

const mountLayout = (
    props: Record<string, unknown> = {},
    filters = () => h('div', { class: 'f' }, 'filters'),
) => mount(VCFilterLayout, {
    props,
    slots: { default: () => h('div', { class: 'c' }, 'content'), filters },
    global: { plugins: [...plugins] },
    attachTo: document.body,
});

describe('<VCFilterLayout>', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('renders content and panel with the placement', () => {
        const wrapper = mountLayout({ placement: 'left' });

        expect(wrapper.get('.vc-filter-layout').attributes('data-placement')).toBe('left');
        expect(wrapper.find('.vc-filter-layout-content .c').exists()).toBe(true);
        expect(wrapper.find('.vc-filter-layout-panel .f').exists()).toBe(true);
    });

    it('defaults to the right', () => {
        expect(mountLayout().get('.vc-filter-layout').attributes('data-placement')).toBe('right');
    });

    it('renders no panel for none', () => {
        const filters = vi.fn(() => h('div', 'x'));
        const wrapper = mountLayout({ placement: 'none' }, filters);

        expect(wrapper.find('.vc-filter-layout-panel').exists()).toBe(false);
        expect(filters).not.toHaveBeenCalled();
    });

    it('renders the filters in a drawer for drawer', async () => {
        const wrapper = mountLayout({ placement: 'drawer' });

        expect(wrapper.find('.vc-filter-layout-panel').exists()).toBe(false);
        expect(document.body.querySelector('[role=dialog]')).toBeNull();

        await wrapper.get('.vc-filter-layout-toggle').trigger('click');
        await wrapper.vm.$nextTick();

        const dialog = document.body.querySelector('[role=dialog]');

        expect(dialog).not.toBeNull();
        expect(dialog?.querySelector('.f')).not.toBeNull();
        expect(wrapper.emitted('update:open')?.[0]).toEqual([true]);
        wrapper.unmount();
    });

    it('names the drawer dialog', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const wrapper = mountLayout({ placement: 'drawer', toggleLabel: 'Refine' });

        await wrapper.get('.vc-filter-layout-toggle').trigger('click');
        await wrapper.vm.$nextTick();

        const dialog = document.body.querySelector('[role=dialog]')!;
        const labelId = dialog.getAttribute('aria-labelledby')!;

        expect(document.getElementById(labelId)?.textContent).toBe('Refine');
        expect(warn.mock.calls.some((call) => String(call[0]).includes('DialogTitle'))).toBe(false);
        warn.mockRestore();
        wrapper.unmount();
    });

    it('carries the drawer side on the root', () => {
        expect(mountLayout({ placement: 'drawer', drawerSide: 'left' }).get('.vc-filter-layout').attributes('data-drawer-side')).toBe('left');
        expect(mountLayout().get('.vc-filter-layout').attributes('data-drawer-side')).toBeUndefined();
    });

    it('closes the drawer on Escape', async () => {
        const wrapper = mountLayout({ placement: 'drawer' });

        await wrapper.get('.vc-filter-layout-toggle').trigger('click');
        await wrapper.vm.$nextTick();
        document.body.querySelector('[role=dialog]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await vi.waitFor(() => expect(document.body.querySelector('[role=dialog]')).toBeNull());

        expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
        wrapper.unmount();
    });
});
