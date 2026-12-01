// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
    h,
    nextTick,
    ref,
    vShow,
    withDirectives,
} from 'vue';
import type { App, Ref } from 'vue';
import { mount } from '@vue/test-utils';
import { installConfigManager, installDefaultsManager, installThemeManager } from '@vuecs/core';
import type { Translations } from '@vuecs/core';
import { default as VCFormCheckbox } from '../../src/components/form-checkbox/FormCheckbox.vue';
import { default as VCFormCheckboxGroup } from '../../src/components/form-checkbox-group/FormCheckboxGroup.vue';
import { default as VCFormNumber } from '../../src/components/form-number/FormNumber.vue';

function plugin(translations?: Translations | Ref<Translations | undefined>) {
    return {
        install(app: App) {
            installThemeManager(app);
            installDefaultsManager(app);
            installConfigManager(app, { config: { translations } });
        },
    };
}

function mountParentGroup(modelValue: string[]) {
    return mount(VCFormCheckboxGroup, {
        props: { modelValue, allValues: ['a', 'b'] },
        global: { plugins: [plugin()] },
        slots: {
            default: () => [
                h(VCFormCheckbox, {
                    parent: true,
                    label: false,
                    'data-testid': 'parent',
                }),
                h(VCFormCheckbox, { value: 'a', label: false }),
                h(VCFormCheckbox, { value: 'b', label: false }),
            ],
        },
    });
}

describe('VCFormCheckbox parent (select all)', () => {
    it('is indeterminate while only some of allValues are selected', () => {
        const wrapper = mountParentGroup(['a']);

        expect(wrapper.find('[data-testid="parent"]').attributes('aria-checked')).toBe('mixed');
    });

    it('is checked once every value is selected', () => {
        const wrapper = mountParentGroup(['a', 'b']);

        expect(wrapper.find('[data-testid="parent"]').attributes('aria-checked')).toBe('true');
    });

    it('selects every value when clicked from the unchecked state', async () => {
        const wrapper = mountParentGroup([]);

        await wrapper.find('[data-testid="parent"]').trigger('click');

        const emitted = wrapper.emitted('update:modelValue')!;

        expect(emitted.at(-1)![0]).toEqual(['a', 'b']);
    });
});

describe('VCFormNumber keepValueOnUnparsableInput', () => {
    async function commit(keep: boolean) {
        const wrapper = mount(VCFormNumber, {
            props: { modelValue: 5, keepValueOnUnparsableInput: keep },
            global: { plugins: [plugin()] },
            attachTo: document.body,
        });
        const input = wrapper.find('input');

        await input.setValue('-');
        await input.trigger('blur');
        await nextTick();

        const emitted = wrapper.emitted('update:modelValue') ?? [];

        wrapper.unmount();

        return emitted;
    }

    it('clears the value on unparsable input by default (Reka default)', async () => {
        const emitted = await commit(false);

        expect(emitted).toHaveLength(1);
        expect(emitted[0]![0]).toBeUndefined();
    });

    it('keeps the value when enabled', async () => {
        const emitted = await commit(true);

        expect(emitted).toHaveLength(0);
    });
});

describe('Config translations', () => {
    it('reach the text Reka renders on its own', () => {
        const wrapper = mount(VCFormNumber, {
            props: { modelValue: 1 },
            global: { plugins: [plugin({ numberFieldIncrement: 'Erhöhen', numberFieldDecrement: 'Verringern' })] },
        });
        const labels = wrapper.findAll('button').map((button) => button.attributes('aria-label'));

        expect(labels).toEqual(expect.arrayContaining(['Erhöhen', 'Verringern']));
    });

    it('follow a reactive translations ref', async () => {
        const translations = ref<Translations | undefined>({ numberFieldIncrement: 'Erhöhen' });
        const wrapper = mount(VCFormNumber, {
            props: { modelValue: 1 },
            global: { plugins: [plugin(translations)] },
        });
        const label = () => wrapper.findAll('button').map((button) => button.attributes('aria-label'));

        expect(label()).toContain('Erhöhen');

        translations.value = { numberFieldIncrement: 'Augmenter' };
        await nextTick();
        expect(label()).toContain('Augmenter');

        translations.value = undefined;
        await nextTick();
        expect(label()).toContain('Increase');
    });

    it('keep the element root, so v-show still applies', async () => {
        const visible = ref(true);
        const wrapper = mount({
            setup() {
                return () => withDirectives(h(VCFormNumber, { modelValue: 1 }), [[vShow, visible.value]]);
            },
        }, { global: { plugins: [plugin({ numberFieldIncrement: 'Erhöhen' })] } });
        const root = wrapper.findComponent(VCFormNumber).element as HTMLElement;

        expect(root.nodeType).toBe(Node.ELEMENT_NODE);
        expect(root.querySelector('input')).not.toBeNull();

        visible.value = false;
        await nextTick();
        expect(root.style.display).toBe('none');
    });

    it('leave the built-in text alone when unset', () => {
        const wrapper = mount(VCFormNumber, {
            props: { modelValue: 1 },
            global: { plugins: [plugin()] },
        });
        const labels = wrapper.findAll('button').map((button) => button.attributes('aria-label'));

        expect(labels).toEqual(expect.arrayContaining(['Increase', 'Decrease']));
    });
});
