// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import { default as VCFormRadio } from '../../src/components/form-radio/FormRadio.vue';
import { default as VCFormRadioGroup } from '../../src/components/form-radio-group/FormRadioGroup.vue';

const themePlugin = {
    install: (app: Parameters<typeof installThemeManager>[0]) => {
        installThemeManager(app);
        installDefaultsManager(app);
    },
};

function mountRadios(
    radios: () => ReturnType<typeof h>[],
    groupProps: Record<string, unknown> = {},
) {
    return mount(VCFormRadioGroup, {
        props: groupProps,
        slots: { default: radios },
        global: { plugins: [themePlugin] },
        attachTo: document.body,
    });
}

describe('VCFormRadio groupTag', () => {
    it('renders a div wrapper with a sibling label by default', () => {
        const wrapper = mountRadios(() => [h(VCFormRadio, { value: 'a', labelContent: 'A' })]);
        const wrapperEl = wrapper.get('.vc-form-radio-wrapper');

        expect(wrapperEl.element.tagName).toBe('DIV');
        expect(wrapperEl.find('label').exists()).toBe(true);

        wrapper.unmount();
    });

    it('with `label`, the whole wrapper is the label and the text a span', () => {
        const wrapper = mountRadios(() => [h(VCFormRadio, {
            value: 'a',
            labelContent: 'A',
            groupTag: 'label',
        })]);
        const wrapperEl = wrapper.get('.vc-form-radio-wrapper');
        const radio = wrapper.get('button[role="radio"]');

        expect(wrapperEl.element.tagName).toBe('LABEL');
        expect(wrapperEl.attributes('for')).toBe(radio.attributes('id'));
        expect(wrapperEl.findAll('label')).toHaveLength(0);

        const text = wrapperEl.get('.vc-form-radio-label');

        expect(text.element.tagName).toBe('SPAN');
        expect(text.attributes('for')).toBeUndefined();
        expect(text.text()).toBe('A');
        expect((wrapperEl.element as globalThis.HTMLLabelElement).control).toBe(radio.element);

        wrapper.unmount();
    });

    it('selects the radio when the card label is clicked', async () => {
        const wrapper = mountRadios(() => [
            h(VCFormRadio, {
                value: 'a',
                labelContent: 'A',
                groupTag: 'label',
            }),
            h(VCFormRadio, {
                value: 'b',
                labelContent: 'B',
                groupTag: 'label',
            }),
        ]);
        const cards = wrapper.findAll('.vc-form-radio-wrapper');

        await cards[1]!.get('.vc-form-radio-label').trigger('click');
        expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['b']);

        wrapper.unmount();
    });

    it('keeps the label slot as is', () => {
        const wrapper = mountRadios(() => [h(VCFormRadio, { value: 'a', groupTag: 'label' }, { label: ({ class: cls }: { class: string }) => h('strong', { class: cls }, 'Deutsch') })]);

        expect(wrapper.get('label.vc-form-radio-wrapper strong').text()).toBe('Deutsch');

        wrapper.unmount();
    });
});

describe('VCFormRadio card accessible name', () => {
    const description = { description: () => 'Items in German' };

    it('names the radio by the default label text, not the description', () => {
        const wrapper = mountRadios(() => [h(VCFormRadio, {
            value: 'a',
            labelContent: 'A',
            groupTag: 'label',
        }, description)]);
        const radio = wrapper.get('[role="radio"]');
        const labelledBy = radio.attributes('aria-labelledby')!;

        expect(document.getElementById(labelledBy)?.textContent).toBe('A');
        expect(document.getElementById(radio.attributes('aria-describedby')!)?.textContent).toBe('Items in German');

        wrapper.unmount();
    });

    it('names the radio by a #label slot, wrapped to carry the id', () => {
        const wrapper = mountRadios(() => [h(VCFormRadio, { value: 'a', groupTag: 'label' }, {
            ...description,
            label: ({ class: cls }: { class: string }) => h('strong', { class: cls }, 'Deutsch'),
        })]);
        const labelledBy = wrapper.get('[role="radio"]').attributes('aria-labelledby')!;

        expect(document.getElementById(labelledBy)?.textContent).toBe('Deutsch');

        wrapper.unmount();
    });

    it('a caller aria-label or aria-labelledby wins', () => {
        const wrapper = mountRadios(() => [
            h(VCFormRadio, {
                value: 'a',
                groupTag: 'label',
                'aria-label': 'Own',
            }, description),
            h(VCFormRadio, {
                value: 'b',
                groupTag: 'label',
                'aria-labelledby': 'x',
            }, description),
        ]);
        const radios = wrapper.findAll('[role="radio"]');

        expect(radios[0].attributes('aria-labelledby')).toBeUndefined();
        expect(radios[1].attributes('aria-labelledby')).toBe('x');

        wrapper.unmount();
    });

    it('sets no aria-labelledby on a div wrapper', () => {
        const wrapper = mountRadios(() => [h(VCFormRadio, { value: 'a', labelContent: 'A' }, description)]);

        expect(wrapper.get('[role="radio"]').attributes('aria-labelledby')).toBeUndefined();

        wrapper.unmount();
    });
});

describe('VCFormRadio description slot', () => {
    it('renders the description after the label and describes the radio by it', () => {
        const wrapper = mountRadios(() => [h(VCFormRadio, {
            value: 'a',
            labelContent: 'A',
            groupTag: 'label',
        }, { description: () => 'Items in German' })]);
        const radio = wrapper.get('button[role="radio"]');
        const description = wrapper.get('.vc-form-radio-description');

        expect(description.text()).toBe('Items in German');
        expect(description.attributes('id')).toBe(`${radio.attributes('id')}-description`);
        expect(radio.attributes('aria-describedby')).toBe(description.attributes('id'));

        const children = Array.from(wrapper.get('.vc-form-radio-wrapper').element.children);

        expect(children.indexOf(description.element)).toBeGreaterThan(
            children.indexOf(wrapper.get('.vc-form-radio-label').element),
        );

        wrapper.unmount();
    });

    it('passes class and id to the description slot and merges a caller aria-describedby', () => {
        let received: { class: string; id: string } | undefined;
        const wrapper = mountRadios(() => [h(VCFormRadio, { value: 'a', 'aria-describedby': 'own' }, {
            description: (props: { class: string; id: string }) => {
                received = props;

                return 'Hint';
            },
        })]);
        const radio = wrapper.get('button[role="radio"]');

        expect(received?.class).toBe('vc-form-radio-description');
        expect(received?.id).toBe(`${radio.attributes('id')}-description`);
        expect(radio.attributes('aria-describedby')).toBe(`own ${received?.id}`);

        wrapper.unmount();
    });

    it('sets no aria-describedby without a description', () => {
        const wrapper = mountRadios(() => [h(VCFormRadio, { value: 'a' })]);

        expect(wrapper.get('button[role="radio"]').attributes('aria-describedby')).toBeUndefined();

        wrapper.unmount();
    });

    it('segmented mode ignores groupTag and description', () => {
        const wrapper = mountRadios(() => [h(VCFormRadio, {
            value: 'a',
            labelContent: 'A',
            groupTag: 'label',
        }, { description: () => 'Hidden' })], { segmented: true });

        expect(wrapper.find('label').exists()).toBe(false);
        expect(wrapper.text()).not.toContain('Hidden');

        wrapper.unmount();
    });
});
