// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { mount } from '@vue/test-utils';
import type { DefaultsManagerOptions } from '@vuecs/core';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import type { App } from 'vue';
import { default as VCFormSection } from '../../src/components/form-section/FormSection.vue';
import { default as VCFormSwitchRow } from '../../src/components/form-switch-row/FormSwitchRow.vue';

const plugin = (options: DefaultsManagerOptions = {}) => ({
    install: (app: App) => {
        installThemeManager(app);
        installDefaultsManager(app, options);
    },
});

describe('VCFormSection', () => {
    it('renders head (title + description) and body with built-in defaults', () => {
        const wrapper = mount(VCFormSection, {
            props: { title: 'General', description: 'Name and display name.' },
            slots: { default: '<div class="field">x</div>' },
            global: { plugins: [plugin()] },
        });

        const root = wrapper.find('.vc-form-section');

        expect(root.exists()).toBe(true);
        expect(root.attributes('data-layout')).toBe('aside');
        expect(root.attributes('data-columns')).toBe('2');

        const title = wrapper.find('.vc-form-section-head .vc-form-section-title');

        expect(title.text()).toBe('General');
        expect(title.element.tagName).toBe('H3');
        expect(root.attributes('aria-labelledby')).toBe(title.attributes('id'));
        expect(wrapper.find('.vc-form-section-description').text()).toBe('Name and display name.');
        expect(wrapper.find('.vc-form-section-body .field').exists()).toBe(true);
    });

    it('omits the description element when none is given', () => {
        const wrapper = mount(VCFormSection, {
            props: { title: 'General' },
            global: { plugins: [plugin()] },
        });

        expect(wrapper.find('.vc-form-section-description').exists()).toBe(false);
    });

    it('resolves layout / columns from app defaults', () => {
        const wrapper = mount(VCFormSection, {
            props: { title: 'General' },
            global: { plugins: [plugin({ defaults: { formSection: { layout: 'stacked', columns: 1 } } })] },
        });

        const root = wrapper.find('.vc-form-section');

        expect(root.attributes('data-layout')).toBe('stacked');
        expect(root.attributes('data-columns')).toBe('1');
    });

    it('lets instance props win over app defaults', () => {
        const wrapper = mount(VCFormSection, {
            props: {
                title: 'General',
                layout: 'aside',
                columns: 2,
            },
            global: { plugins: [plugin({ defaults: { formSection: { layout: 'stacked', columns: 1 } } })] },
        });

        const root = wrapper.find('.vc-form-section');

        expect(root.attributes('data-layout')).toBe('aside');
        expect(root.attributes('data-columns')).toBe('2');
    });

    it('renders title / description slots and a custom title tag', () => {
        const wrapper = mount(VCFormSection, {
            props: { title: 'General', titleTag: 'h2' },
            slots: {
                title: '<em>Rich</em>',
                description: '<strong>Hint</strong>',
            },
            global: { plugins: [plugin()] },
        });

        const title = wrapper.find('.vc-form-section-title');

        expect(title.element.tagName).toBe('H2');
        expect(title.find('em').text()).toBe('Rich');
        expect(wrapper.find('.vc-form-section-description strong').text()).toBe('Hint');
    });

    it('applies theme-class overrides', () => {
        const wrapper = mount(VCFormSection, {
            props: { title: 'General', themeClass: { body: 'my-body' } },
            global: { plugins: [plugin()] },
        });

        expect(wrapper.find('.my-body').exists()).toBe(true);
    });

    it('lets a consumer aria-labelledby win over the title id', () => {
        const wrapper = mount(VCFormSection, {
            props: { title: 'General' },
            attrs: { 'aria-labelledby': 'outer-heading' },
            global: { plugins: [plugin()] },
        });

        expect(wrapper.find('.vc-form-section').attributes('aria-labelledby')).toBe('outer-heading');
    });
});

describe('form-section.css', () => {
    const css = readFileSync(resolve(import.meta.dirname, '../../assets/form-section.css'), 'utf8')
        .replaceAll(/\/\*[\s\S]*?\*\//g, '');

    it('leaves typography to the themes', () => {
        expect(css).not.toMatch(/\b(font-size|font-weight|line-height|color)\s*:/);
    });

    it('lets the body grid gap own the spacing between fields', () => {
        // Beats framework margins such as Bulma's `.field:not(:last-child)` (0,2,0).
        const rule = /\.vc-form-section\s*>\s*\.vc-form-section-inner\s*>\s*\.vc-form-section-body\s*>\s*\*\s*\{([^}]*)\}/.exec(css);

        expect(rule?.[1]).toMatch(/margin-block\s*:\s*0\s*;/);
    });

    it('sizes the aside columns through custom properties defaulting to 1fr / 2fr', () => {
        const rule = /\.vc-form-section\[data-layout="aside"\]\s*>\s*\.vc-form-section-inner\s*\{([^}]*)\}/.exec(css);
        const columns = rule?.[1]?.replaceAll(/\s+/g, ' ');

        expect(columns).toContain('grid-template-columns: var(--vc-form-section-head-width, minmax(0, 1fr)) minmax(0, var(--vc-form-section-body-width, 2fr));');
    });
});

describe('VCFormSwitchRow', () => {
    it('renders label, hint and a switch described by the hint', () => {
        const wrapper = mount(VCFormSwitchRow, {
            props: {
                modelValue: false,
                label: 'Active',
                hint: 'An inactive user cannot sign in.',
            },
            global: { plugins: [plugin()] },
        });

        const row = wrapper.find('.vc-form-switch-row');

        expect(row.exists()).toBe(true);

        const control = wrapper.find('button[role="switch"]');
        const label = wrapper.find('label.vc-form-switch-row-label');
        const hint = wrapper.find('.vc-form-switch-row-hint');

        expect(label.text()).toBe('Active');
        expect(label.attributes('for')).toBe(control.attributes('id'));
        expect(hint.text()).toBe('An inactive user cannot sign in.');
        expect(hint.attributes('id')).toBeTruthy();
        expect(control.attributes('aria-describedby')).toBe(hint.attributes('id'));
        // The switch renders bare (no own label wrapper).
        expect(wrapper.find('.vc-form-switch-wrapper').exists()).toBe(false);
    });

    it('omits aria-describedby when there is no hint', () => {
        const wrapper = mount(VCFormSwitchRow, {
            props: { label: 'Active' },
            global: { plugins: [plugin()] },
        });

        expect(wrapper.find('.vc-form-switch-row-hint').exists()).toBe(false);
        expect(wrapper.find('button[role="switch"]').attributes('aria-describedby')).toBeUndefined();
    });

    it('supports v-model', async () => {
        const wrapper = mount(VCFormSwitchRow, {
            props: {
                label: 'Active',
                modelValue: false,
                'onUpdate:modelValue': (value: boolean) => wrapper.setProps({ modelValue: value }),
            },
            global: { plugins: [plugin()] },
        });

        await wrapper.find('button[role="switch"]').trigger('click');

        expect(wrapper.emitted('update:modelValue')![0]).toEqual([true]);
        expect(wrapper.props('modelValue')).toBe(true);
        expect(wrapper.find('button[role="switch"]').attributes('data-state')).toBe('checked');
    });

    it('forwards disabled to the switch', () => {
        const wrapper = mount(VCFormSwitchRow, {
            props: { label: 'Active', disabled: true },
            global: { plugins: [plugin()] },
        });

        expect(wrapper.find('button[role="switch"]').attributes('disabled')).toBeDefined();
    });

    it('renders label / hint slots', () => {
        const wrapper = mount(VCFormSwitchRow, {
            props: { label: 'Active' },
            slots: {
                label: '<em>Rich label</em>',
                hint: '<strong>Rich hint</strong>',
            },
            global: { plugins: [plugin()] },
        });

        expect(wrapper.find('.vc-form-switch-row-label em').text()).toBe('Rich label');

        const hint = wrapper.find('.vc-form-switch-row-hint');

        expect(hint.find('strong').text()).toBe('Rich hint');
        expect(wrapper.find('button[role="switch"]').attributes('aria-describedby')).toBe(hint.attributes('id'));
    });

    it('takes its label from the #label slot alone (#1866)', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        const wrapper = mount(VCFormSwitchRow, {
            slots: { label: '<em>Rich label</em>' },
            global: { plugins: [plugin()] },
        });

        const control = wrapper.find('button[role="switch"]');
        const label = wrapper.find('label.vc-form-switch-row-label');

        expect(label.find('em').text()).toBe('Rich label');
        expect(label.attributes('for')).toBe(control.attributes('id'));
        expect(warn).not.toHaveBeenCalled();

        warn.mockRestore();
    });

    it('warns in development when neither label nor #label is given (#1866)', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        mount(VCFormSwitchRow, { global: { plugins: [plugin()] } });

        expect(warn).toHaveBeenCalledWith(expect.stringContaining('[VCFormSwitchRow]'));

        warn.mockRestore();
    });
});
