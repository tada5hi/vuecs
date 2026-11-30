// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import vuecsFilters, { VCFilterPanel } from '../../src';

const mountPanel = (props: Record<string, unknown> = {}, defaults?: Record<string, unknown>) => mount(VCFilterPanel, {
    props,
    slots: { default: () => [h('div', { class: 'a' }, 'a'), h('div', { class: 'b' }, 'b')] },
    global: { plugins: [[vuecsFilters, defaults ? { defaults } : {}]] },
});

describe('<VCFilterPanel>', () => {
    it('labels the aside with its title', () => {
        const wrapper = mountPanel({ title: 'Refine' });

        expect(wrapper.get('aside').attributes('aria-label')).toBe('Refine');
        expect(wrapper.get('h2').text()).toBe('Refine');
    });

    it('disables reset while nothing is active', async () => {
        const wrapper = mountPanel();

        expect(wrapper.get('[data-action=reset]').attributes('disabled')).toBeDefined();
        await wrapper.setProps({ active: true });

        const reset = wrapper.get('[data-action=reset]');

        expect(reset.attributes('disabled')).toBeUndefined();
        await reset.trigger('click');
        expect(wrapper.emitted('reset')).toHaveLength(1);
    });

    it('reads its copy from the defaults', () => {
        const wrapper = mountPanel({}, { filterPanel: { title: 'Narrow', resetLabel: 'Clear' } });

        expect(wrapper.get('aside').attributes('aria-label')).toBe('Narrow');
        expect(wrapper.get('[data-action=reset]').text()).toBe('Clear');
        expect(mountPanel({ title: 'Own' }, { filterPanel: { title: 'Narrow' } }).get('h2').text()).toBe('Own');
    });

    it('falls back to English copy', () => {
        const wrapper = mountPanel();

        expect(wrapper.get('h2').text()).toBe('Filters');
        expect(wrapper.get('[data-action=reset]').text()).toBe('Reset');
    });

    it('puts each filter directly into the body', () => {
        const wrapper = mountPanel();
        const children = Array.from(wrapper.get('.vc-filter-panel-body').element.children);

        expect(children.map((c) => c.className)).toEqual(['a', 'b']);
    });
});
