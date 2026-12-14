// @vitest-environment jsdom
import {
    beforeAll,
    describe,
    expect,
    it,
} from 'vitest';
import type { Component } from 'vue';
import {
    createSSRApp,
    defineComponent,
    h,
    nextTick,
    ref,
} from 'vue';
import { renderToString } from 'vue/server-renderer';
import { mount } from '@vue/test-utils';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import { default as VCFormCheckbox } from '../../src/components/form-checkbox/FormCheckbox.vue';
import { default as VCFormCheckboxGroup } from '../../src/components/form-checkbox-group/FormCheckboxGroup.vue';
import { default as VCFormDateRange } from '../../src/components/form-date-range/FormDateRange.vue';
import { default as VCFormGroup } from '../../src/components/form-group/FormGroup.vue';
import { default as VCFormInput } from '../../src/components/form-input/FormInput.vue';
import { default as VCFormNumber } from '../../src/components/form-number/FormNumber.vue';
import { default as VCFormPin } from '../../src/components/form-pin/FormPin.vue';
import { default as VCFormRadio } from '../../src/components/form-radio/FormRadio.vue';
import { default as VCFormRadioGroup } from '../../src/components/form-radio-group/FormRadioGroup.vue';
import { default as VCFormSelect } from '../../src/components/form-select/FormSelect.vue';
import { default as VCFormSelectSearch } from '../../src/components/form-select-search/FormSelectSearch.vue';
import { default as VCFormSwitch } from '../../src/components/form-switch/FormSwitch.vue';
import { default as VCFormTags } from '../../src/components/form-tags/FormTags.vue';
import { default as VCFormTextarea } from '../../src/components/form-textarea/FormTextarea.vue';

beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
        globalThis.ResizeObserver = class {
            observe() {}

            unobserve() {}

            disconnect() {}
        } as unknown as typeof globalThis.ResizeObserver;
    }
});

const themePlugin = {
    install: (app: Parameters<typeof installThemeManager>[0]) => {
        installThemeManager(app);
        installDefaultsManager(app);
    },
};

type GroupProps = Record<string, unknown>;

function mountInGroup(
    control: () => ReturnType<typeof h>,
    groupProps: GroupProps = { labelContent: 'Name' },
    groupSlots: Record<string, () => unknown> = {},
) {
    return mount(VCFormGroup, {
        props: groupProps,
        slots: { default: control, ...groupSlots },
        global: { plugins: [themePlugin] },
        attachTo: document.body,
    });
}

describe('VCFormGroup label association', () => {
    it('points the label at the control id the input adopts', () => {
        const wrapper = mountInGroup(() => h(VCFormInput));
        const label = wrapper.get('label');
        const input = wrapper.get('input');

        expect(label.attributes('for')).toBeTruthy();
        expect(input.attributes('id')).toBe(label.attributes('for'));
        expect(label.attributes('id')).toBeTruthy();

        wrapper.unmount();
    });

    it('uses the `for` prop as the control id', () => {
        const wrapper = mountInGroup(() => h(VCFormInput), { labelContent: 'Name', for: 'my-input' });

        expect(wrapper.get('label').attributes('for')).toBe('my-input');
        expect(wrapper.get('input').attributes('id')).toBe('my-input');

        wrapper.unmount();
    });

    it('a caller-given control id wins over the group id', () => {
        const wrapper = mountInGroup(() => h(VCFormInput, { id: 'own' }));

        expect(wrapper.get('input').attributes('id')).toBe('own');

        wrapper.unmount();
    });

    it('omits `for` when the label tag is not a label', () => {
        const wrapper = mountInGroup(() => h(VCFormInput), { labelContent: 'Name', labelTag: 'span' });
        const span = wrapper.get('span');

        expect(span.attributes('for')).toBeUndefined();
        expect(span.attributes('id')).toBeTruthy();

        wrapper.unmount();
    });

    it('labels the input (label.control resolves to it)', () => {
        const wrapper = mountInGroup(() => h(VCFormInput));
        const label = wrapper.get('label').element as globalThis.HTMLLabelElement;

        // jsdom does not move focus on label activation; `control` is the
        // DOM's own resolution of `<label for>`.
        expect(label.control).toBe(wrapper.get('input').element);

        wrapper.unmount();
    });

    it('renders matching ids during SSR', async () => {
        const app = createSSRApp({ render: () => h(VCFormGroup, { labelContent: 'Name', hintContent: 'Help' }, { default: () => h(VCFormInput) }) });

        app.use(themePlugin);

        const html = await renderToString(app);
        const forAttr = /for="([^"]+)"/.exec(html)?.[1];

        expect(forAttr).toBeTruthy();
        expect(html).toMatch(new RegExp(`<input[^>]*id="${forAttr}"`));
        expect(html).toContain(`aria-describedby="${forAttr!.replace(/-control$/, '-hint')}"`);
    });
});

describe('VCFormGroup aria-describedby', () => {
    it('describes the control by the hint', () => {
        const wrapper = mountInGroup(() => h(VCFormInput), { labelContent: 'Name', hintContent: 'Help' });
        const hint = wrapper.findAll('div').find((d) => d.text() === 'Help')!;

        expect(hint.attributes('id')).toBeTruthy();
        expect(wrapper.get('input').attributes('aria-describedby')).toBe(hint.attributes('id'));

        wrapper.unmount();
    });

    it('describes the control by the hint and the validation messages', () => {
        const wrapper = mountInGroup(() => h(VCFormInput), {
            labelContent: 'Name',
            hintContent: 'Help',
            validation: { severity: 'error', messages: [{ key: 'required', value: 'Required' }] },
        });
        const describedBy = wrapper.get('input').attributes('aria-describedby')!.split(' ');

        expect(describedBy).toHaveLength(2);

        for (const id of describedBy) {
            expect(wrapper.find(`[id="${id}"]`).exists()).toBe(true);
        }

        const validation = wrapper.get(`[id="${describedBy[0]}"]`);

        expect(validation.text()).toContain('Required');

        wrapper.unmount();
    });

    it('sets no aria-describedby without hint or messages', () => {
        const wrapper = mountInGroup(() => h(VCFormInput));

        expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined();

        wrapper.unmount();
    });

    it('keeps a caller-given aria-describedby first', () => {
        const wrapper = mountInGroup(
            () => h(VCFormInput, { 'aria-describedby': 'own' }),
            { labelContent: 'Name', hintContent: 'Help' },
        );
        const ids = wrapper.get('input').attributes('aria-describedby')!.split(' ');

        expect(ids[0]).toBe('own');
        expect(ids).toHaveLength(2);

        wrapper.unmount();
    });
});

describe('slot-driven ids stay in sync', () => {
    it('describes the control by a #hint slot that appears and disappears later', async () => {
        const show = ref(false);
        const wrapper = mount(defineComponent({
            setup() {
                return () => h(VCFormGroup, { labelContent: 'Name' }, {
                    default: () => h(VCFormInput),
                    ...(show.value ? { hint: () => 'Help' } : {}),
                });
            },
        }), { global: { plugins: [themePlugin] }, attachTo: document.body });

        expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined();

        show.value = true;
        await nextTick();

        const hintId = wrapper.get('input').attributes('aria-describedby');

        expect(hintId).toMatch(/-hint$/);
        expect(document.getElementById(hintId!)?.textContent).toBe('Help');

        show.value = false;
        await nextTick();

        expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined();

        wrapper.unmount();
    });
});

describe('single-field controls adopt the group control id', () => {
    const cases: [string, () => ReturnType<typeof h>, string][] = [
        ['VCFormTextarea', () => h(VCFormTextarea), 'textarea'],
        ['VCFormSelect', () => h(VCFormSelect, { options: [{ value: 'a', label: 'A' }] }), 'button[role="combobox"]'],
        ['VCFormSelectSearch', () => h(VCFormSelectSearch, { options: [{ value: 'a', label: 'A' }] }), 'input[role="combobox"]'],
        ['VCFormNumber', () => h(VCFormNumber), 'input'],
        ['VCFormTags', () => h(VCFormTags), 'input'],
        ['VCFormSwitch', () => h(VCFormSwitch, { label: false }), 'button[role="switch"]'],
        ['VCFormCheckbox', () => h(VCFormCheckbox, { label: false }), 'button[role="checkbox"]'],
        ['VCFormDateRange', () => h(VCFormDateRange, { presets: [] }), 'input'],
    ];

    for (const [name, render, selector] of cases) {
        it(`${name}: label points at the control, control is described by the hint`, () => {
            const wrapper = mountInGroup(render, { labelContent: 'Name', hintContent: 'Help' });
            const label = wrapper.get('label');
            const control = wrapper.get(selector);

            expect(control.attributes('id')).toBe(label.attributes('for'));
            expect(control.attributes('aria-describedby')).toContain(
                label.attributes('for')!.replace(/-control$/, '-hint'),
            );

            wrapper.unmount();
        });
    }

    it('VCFormDateRange: a caller id lands on the start input only, so the group label resolves to it', () => {
        const wrapper = mountInGroup(
            () => h(VCFormDateRange, { id: 'period', presets: [] }),
            { labelContent: 'Period', for: 'period' },
        );
        const label = wrapper.findAll('label').find((l) => l.text() === 'Period')!;

        expect(document.querySelectorAll('[id="period"]')).toHaveLength(1);
        expect((label.element as HTMLLabelElement).control).toBe(wrapper.get('input').element);

        wrapper.unmount();
    });

    it('VCFormSwitch: an `id` prop wins', () => {
        const wrapper = mountInGroup(() => h(VCFormSwitch, { id: 'own', label: false }));

        expect(wrapper.get('button[role="switch"]').attributes('id')).toBe('own');

        wrapper.unmount();
    });

    it('VCFormPin: the label targets the pin root, which forwards focus to the first cell', () => {
        const wrapper = mountInGroup(() => h(VCFormPin, { length: 3 }), { labelContent: 'Code', hintContent: 'Help' });
        const label = wrapper.get('label');
        const target = wrapper.get(`[id="${label.attributes('for')}"]`);

        expect(target.element.tagName).toBe('INPUT');

        const root = wrapper.get('[role="group"]');

        expect(root.attributes('aria-labelledby')).toBe(label.attributes('id'));
        expect(root.attributes('aria-describedby')).toBeTruthy();

        wrapper.unmount();
    });
});

describe('multi-control groups', () => {
    it('VCFormRadioGroup is labelled by the group label and no radio takes the control id', () => {
        const wrapper = mountInGroup(() => h(VCFormRadioGroup, {
            options: [
                { value: 'a', label: 'A' },
                { value: 'b', label: 'B' },
            ],
        }), { labelContent: 'Pick', hintContent: 'Help' });
        const label = wrapper.findAll('label')[0]!;
        const root = wrapper.get('[role="radiogroup"]');

        expect(root.attributes('aria-labelledby')).toBe(label.attributes('id'));
        expect(root.attributes('aria-describedby')).toBeTruthy();

        const controlId = label.attributes('for');

        expect(wrapper.find(`[id="${controlId}"]`).exists()).toBe(false);

        for (const radio of wrapper.findAll('button[role="radio"]')) {
            expect(radio.attributes('aria-describedby')).toBeUndefined();
        }

        wrapper.unmount();
    });

    it('VCFormRadioGroup keeps a caller-given aria-labelledby', () => {
        const wrapper = mountInGroup(() => h(VCFormRadioGroup, {
            'aria-labelledby': 'own',
            options: [{ value: 'a', label: 'A' }],
        }));

        expect(wrapper.get('[role="radiogroup"]').attributes('aria-labelledby')).toBe('own');

        wrapper.unmount();
    });

    it('VCFormCheckboxGroup is labelled by the group label and no checkbox takes the control id', () => {
        const wrapper = mountInGroup(() => h(VCFormCheckboxGroup, {
            options: [
                { value: 'a', label: 'A' },
                { value: 'b', label: 'B' },
            ],
        }), { labelContent: 'Pick' });
        const label = wrapper.findAll('label')[0]!;
        const root = wrapper.get('.vc-form-checkbox-group');

        expect(root.attributes('aria-labelledby')).toBe(label.attributes('id'));
        expect(wrapper.find(`[id="${label.attributes('for')}"]`).exists()).toBe(false);

        wrapper.unmount();
    });

    it('without a group label, sets no aria-labelledby', () => {
        const wrapper = mountInGroup(() => h(VCFormRadioGroup, { options: [{ value: 'a', label: 'A' }] }), {});

        expect(wrapper.get('[role="radiogroup"]').attributes('aria-labelledby')).toBeUndefined();

        wrapper.unmount();
    });
});

describe('controls outside a group', () => {
    it('render without group ids', () => {
        const wrapper = mount(VCFormInput as Component, { global: { plugins: [themePlugin] } });

        expect(wrapper.get('input').attributes('id')).toBeUndefined();
        expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined();
    });

    it('VCFormRadio renders without aria-describedby', () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: { options: [{ value: 'a', label: 'A' }] },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.get('button[role="radio"]').attributes('aria-describedby')).toBeUndefined();
        expect(VCFormRadio).toBeTruthy();
    });
});
