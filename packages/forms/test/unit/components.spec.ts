// @vitest-environment jsdom
import {
    afterEach,
    beforeAll,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import {
    createSSRApp,
    h,
    nextTick,
    ref,
} from 'vue';
import { renderToString } from 'vue/server-renderer';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { flushPromises, mount } from '@vue/test-utils';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import { default as VCFormCheckbox } from '../../src/components/form-checkbox/FormCheckbox.vue';
import { default as VCFormCheckboxGroup } from '../../src/components/form-checkbox-group/FormCheckboxGroup.vue';
import { default as VCFormGroup } from '../../src/components/form-group/FormGroup.vue';
import { default as VCFormInput } from '../../src/components/form-input/FormInput.vue';
import { default as VCFormNumber } from '../../src/components/form-number/FormNumber.vue';
import { default as VCFormPin } from '../../src/components/form-pin/FormPin.vue';
import { default as VCFormRadio } from '../../src/components/form-radio/FormRadio.vue';
import { default as VCFormRadioGroup } from '../../src/components/form-radio-group/FormRadioGroup.vue';
import { default as VCFormSelect } from '../../src/components/form-select/FormSelect.vue';
import { default as VCFormSlider } from '../../src/components/form-slider/FormSlider.vue';
import { default as VCFormSwitch } from '../../src/components/form-switch/FormSwitch.vue';
import { default as VCFormTags } from '../../src/components/form-tags/FormTags.vue';
import { default as VCFormTextarea } from '../../src/components/form-textarea/FormTextarea.vue';
import { default as VCValidationGroup } from '../../src/components/validation-group/ValidationGroup.vue';
import type { FieldValidation } from '../../src/components/types';

// Reka's `useSize` (used by Slider) constructs a `ResizeObserver`. jsdom does
// not implement it. Reka's `SelectTrigger` calls `target.hasPointerCapture`
// inside its `pointerdown` handler — also missing from jsdom. Both stubs are
// no-ops; their presence is what matters so the call doesn't throw and abort
// Reka's open flow.
beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
        globalThis.ResizeObserver = class {
            observe() {}
            unobserve() {}
            disconnect() {}
        } as unknown as typeof globalThis.ResizeObserver;
    }

    if (typeof Element === 'undefined' || Element.prototype.hasPointerCapture) {
        return;
    }

    Element.prototype.hasPointerCapture = () => false;
    Element.prototype.setPointerCapture = () => {};
    Element.prototype.releasePointerCapture = () => {};
    Element.prototype.scrollIntoView = () => {};
});

const themePlugin = {
    install: (app: any) => {
        installThemeManager(app);
        installDefaultsManager(app);
    },
};

describe('VCFormGroup', () => {
    it('should render a div wrapper', () => {
        const wrapper = mount(VCFormGroup, { global: { plugins: [themePlugin] } });

        expect(wrapper.element.tagName).toBe('DIV');
    });

    it('should render label when labelContent is provided', () => {
        const wrapper = mount(VCFormGroup, {
            props: { labelContent: 'My Label' },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('label').exists()).toBe(true);
        expect(wrapper.find('label').text()).toBe('My Label');
    });

    it('should not render label when label is explicitly false', () => {
        const wrapper = mount(VCFormGroup, {
            props: { label: false, labelContent: 'Hidden' },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('label').exists()).toBe(false);
    });

    it('should render label slot', () => {
        const wrapper = mount(VCFormGroup, {
            global: { plugins: [themePlugin] },
            slots: { label: 'Slot Label' },
        });

        expect(wrapper.text()).toContain('Slot Label');
    });

    it('should render hint when hintContent is provided', () => {
        const wrapper = mount(VCFormGroup, {
            props: { hintContent: 'Help text' },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.text()).toContain('Help text');
    });

    it('should render default slot content', () => {
        const wrapper = mount(VCFormGroup, {
            global: { plugins: [themePlugin] },
            slots: { default: () => h('input', { type: 'text' }) },
        });

        expect(wrapper.find('input').exists()).toBe(true);
    });

    it('should render validation messages', () => {
        const wrapper = mount(VCFormGroup, {
            props: { validationMessages: { required: 'Field is required' } },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.text()).toContain('Field is required');
    });

    it('should apply validation error class on root when messages present', () => {
        const preset = {
            elements: {
                formGroup: {
                    classes: {
                        root: 'form-group',
                        validationError: 'has-error',
                    },
                },
            },
        };
        const wrapper = mount(VCFormGroup, {
            props: { validationMessages: { required: 'Required' } },
            global: {
                plugins: [{
                    install: (app: any) => {
                        installThemeManager(app, { themes: [preset] });
                        installDefaultsManager(app);
                    },
                }],
            },
        });

        expect(wrapper.classes()).toContain('has-error');
    });

    it('should apply validation warning class when severity is warning', () => {
        const preset = {
            elements: {
                formGroup: {
                    classes: {
                        root: 'form-group',
                        validationWarning: 'has-warning',
                        validationError: 'has-error',
                    },
                },
            },
        };
        const wrapper = mount(VCFormGroup, {
            props: {
                validationMessages: { hint: 'Check this' },
                validationSeverity: 'warning',
            },
            global: {
                plugins: [{
                    install: (app: any) => {
                        installThemeManager(app, { themes: [preset] });
                        installDefaultsManager(app);
                    },
                }],
            },
        });

        expect(wrapper.classes()).toContain('has-warning');
        expect(wrapper.classes()).not.toContain('has-error');
    });

    it('should not render validation section when no messages and no validation slot', () => {
        // Content-driven visibility — empty (or absent) `validationMessages` AND
        // no `#validationGroup` / `#validationItem` slot ⇒ no `<VCValidationGroup>`
        // is rendered at all. The previous boolean visibility toggle
        // (`:render-validation`) was removed in favour of this.
        const wrapper = mount(VCFormGroup, {
            props: { hintContent: 'help' },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.text()).toBe('help');
    });

    it('should render validation section when only a validation slot is provided (no messages)', () => {
        // Slot consumers (`#validationGroup`) can render content from sources
        // other than `messages` — the slot's presence is enough to force-render
        // the section.
        const wrapper = mount(VCFormGroup, {
            global: { plugins: [themePlugin] },
            slots: { validationGroup: () => h('span', { class: 'slot-marker' }, 'slot content') },
        });

        expect(wrapper.find('.slot-marker').exists()).toBe(true);
    });

    it('should render in order: label, content, validation, hint', () => {
        const wrapper = mount(VCFormGroup, {
            props: {
                labelContent: 'Label',
                hintContent: 'Hint',
                validationMessages: { req: 'Error' },
            },
            global: { plugins: [themePlugin] },
            slots: { default: () => h('input') },
        });
        const text = wrapper.text();
        const labelPos = text.indexOf('Label');
        const errorPos = text.indexOf('Error');
        const hintPos = text.indexOf('Hint');

        expect(labelPos).toBeLessThan(errorPos);
        expect(errorPos).toBeLessThan(hintPos);
    });

    describe(':validation bundle prop', () => {
        // The canonical bridge usage takes the return value of
        // `@ilingo/validup-vue`'s `useFieldValidation()`, whose shape is
        // `{ severity, messages, issues }` — the third key (`issues`) is the
        // raw `IssueTranslation[]` escape hatch. Vuecs only consumes
        // `severity` + `messages`; the extra key must be tolerated so
        // structural compatibility with the bridge holds without vuecs
        // taking a type-level dep on `@ilingo/validup-vue`.
        it('should ignore extra keys on the bundle object (bridge compatibility)', () => {
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: 'error' as const,
                        messages: [{ key: 'required', value: 'Email is required' }],
                        issues: [{ code: 'required' }],
                    } as any,
                },
                global: { plugins: [themePlugin] },
            });

            expect(wrapper.text()).toContain('Email is required');
        });

        it('should render messages from the bundle', () => {
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: 'error' as const,
                        messages: [{ key: 'required', value: 'Email is required' }],
                    },
                },
                global: { plugins: [themePlugin] },
            });

            expect(wrapper.text()).toContain('Email is required');
        });

        it('should apply error class for bundle severity=error', () => {
            const preset = { elements: { formGroup: { classes: { root: 'fg', validationError: 'is-err' } } } };
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: 'error' as const,
                        messages: [{ key: 'k', value: 'msg' }],
                    },
                },
                global: {
                    plugins: [{
                        install: (app: any) => {
                            installThemeManager(app, { themes: [preset] });
                            installDefaultsManager(app);
                        },
                    }],
                },
            });

            expect(wrapper.classes()).toContain('is-err');
        });

        it('should apply warning class for bundle severity=warning', () => {
            const preset = {
                elements: {
                    formGroup: {
                        classes: {
                            root: 'fg',
                            validationError: 'is-err',
                            validationWarning: 'is-warn',
                        },
                    },
                },
            };
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: 'warning' as const,
                        messages: [{ key: 'k', value: 'msg' }],
                    },
                },
                global: {
                    plugins: [{
                        install: (app: any) => {
                            installThemeManager(app, { themes: [preset] });
                            installDefaultsManager(app);
                        },
                    }],
                },
            });

            expect(wrapper.classes()).toContain('is-warn');
            expect(wrapper.classes()).not.toContain('is-err');
        });

        it('should not apply any severity class when bundle severity is undefined (field pristine)', () => {
            // Legacy path defaults to error for undefined severity; bundle path
            // treats undefined as "field is OK" and applies no class.
            const preset = {
                elements: {
                    formGroup: {
                        classes: {
                            root: 'fg',
                            validationError: 'is-err',
                            validationWarning: 'is-warn',
                        },
                    },
                },
            };
            const wrapper = mount(VCFormGroup, {
                props: { validation: { messages: [{ key: 'k', value: 'msg' }] } },
                global: {
                    plugins: [{
                        install: (app: any) => {
                            installThemeManager(app, { themes: [preset] });
                            installDefaultsManager(app);
                        },
                    }],
                },
            });

            expect(wrapper.classes()).not.toContain('is-err');
            expect(wrapper.classes()).not.toContain('is-warn');
        });

        it('should not apply any severity class for bundle severity=success', () => {
            const preset = {
                elements: {
                    formGroup: {
                        classes: {
                            root: 'fg',
                            validationError: 'is-err',
                            validationWarning: 'is-warn',
                        },
                    },
                },
            };
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: 'success' as const,
                        messages: [{ key: 'k', value: 'msg' }],
                    },
                },
                global: {
                    plugins: [{
                        install: (app: any) => {
                            installThemeManager(app, { themes: [preset] });
                            installDefaultsManager(app);
                        },
                    }],
                },
            });

            expect(wrapper.classes()).not.toContain('is-err');
            expect(wrapper.classes()).not.toContain('is-warn');
        });

        it('should take precedence over :validation-severity and :validation-messages', () => {
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: 'error' as const,
                        messages: [{ key: 'bundle', value: 'bundle wins' }],
                    },
                    validationSeverity: 'warning' as const,
                    validationMessages: { legacy: 'legacy loses' },
                },
                global: { plugins: [themePlugin] },
            });

            expect(wrapper.text()).toContain('bundle wins');
            expect(wrapper.text()).not.toContain('legacy loses');
        });

        it('should fall through to legacy props when :validation is null', () => {
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: null,
                    validationMessages: { req: 'legacy msg' },
                },
                global: { plugins: [themePlugin] },
            });

            expect(wrapper.text()).toContain('legacy msg');
        });

        it('should not render validation section when bundle messages are empty', () => {
            // Bundle with empty `messages` ⇒ no section (content-driven
            // visibility). Matches the typical "field is pristine / valid"
            // case from `@ilingo/validup-vue`'s `useFieldValidation`, which
            // returns `{ severity: undefined, messages: [], issues: [] }`.
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: undefined,
                        messages: [],
                    },
                    hintContent: 'help',
                },
                global: { plugins: [themePlugin] },
            });

            expect(wrapper.text()).toBe('help');
        });
    });

    describe('severity context propagation', () => {
        // Theme with severity variants that paint a unique class on the
        // input's root — used as a fingerprint to verify the FormGroup's
        // severity flows down to the input.
        const severityPreset = {
            elements: {
                formInput: {
                    classes: { root: 'base-input' },
                    variants: {
                        severity: {
                            error: { root: 'severity-error-class' },
                            warning: { root: 'severity-warning-class' },
                        },
                    },
                },
            },
        };

        const buildPlugin = () => ({
            install: (app: any) => {
                installThemeManager(app, { themes: [severityPreset] });
                installDefaultsManager(app);
            },
        });

        it('should propagate error severity from FormGroup to child input', () => {
            const wrapper = mount(VCFormGroup, {
                props: {
                    // Array-style `messages` matches the canonical
                    // `FieldValidation` contract — what `@ilingo/validup-vue`'s
                    // `useFieldValidation()` produces in real-world usage.
                    validation: {
                        severity: 'error',
                        messages: [{ key: 'required', value: 'Required' }],
                    },
                },
                global: { plugins: [buildPlugin()] },
                slots: { default: () => h(VCFormInput) },
            });

            expect(wrapper.find('input').classes()).toContain('severity-error-class');
        });

        it('should propagate warning severity from FormGroup to child input', () => {
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: 'warning',
                        messages: [{ key: 'soft', value: 'Heads up' }],
                    },
                },
                global: { plugins: [buildPlugin()] },
                slots: { default: () => h(VCFormInput) },
            });

            expect(wrapper.find('input').classes()).toContain('severity-warning-class');
        });

        it('should not apply any severity class when bundle severity is undefined (pristine)', () => {
            const wrapper = mount(VCFormGroup, {
                props: {
                    // No severity + empty `messages` array — the FieldValidation
                    // bundle's "pristine / success" state. The input picks up no
                    // inherited severity.
                    validation: { severity: undefined, messages: [] },
                },
                global: { plugins: [buildPlugin()] },
                slots: { default: () => h(VCFormInput) },
            });
            const inputClasses = wrapper.find('input').classes();

            expect(inputClasses).not.toContain('severity-error-class');
            expect(inputClasses).not.toContain('severity-warning-class');
        });

        it('should not inherit severity when input is mounted outside a FormGroup', () => {
            const wrapper = mount(VCFormInput, { global: { plugins: [buildPlugin()] } });
            const inputClasses = wrapper.find('input').classes();

            expect(inputClasses).toContain('base-input');
            expect(inputClasses).not.toContain('severity-error-class');
            expect(inputClasses).not.toContain('severity-warning-class');
        });

        it('should let per-instance themeVariant.severity override the inherited one', () => {
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: 'error',
                        messages: [{ key: 'e', value: 'parent says error' }],
                    },
                },
                global: { plugins: [buildPlugin()] },
                slots: {
                    // Per-instance forces 'warning' — should win over the
                    // FormGroup's 'error' context per the documented
                    // "per-instance wins" contract.
                    default: () => h(VCFormInput, { themeVariant: { severity: 'warning' } }),
                },
            });
            const inputClasses = wrapper.find('input').classes();

            expect(inputClasses).toContain('severity-warning-class');
            expect(inputClasses).not.toContain('severity-error-class');
        });

        it('should treat per-instance themeVariant.severity: undefined as an explicit opt-out', () => {
            // Documented escape hatch — passing `severity: undefined`
            // explicitly (any key, even with undefined value) opts the
            // input out of inheriting the FormGroup's severity. Pins
            // down the `'severity' in own` check; switching to
            // `own.severity !== undefined` would silently regress this.
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: 'error',
                        messages: [{ key: 'e', value: 'parent says error' }],
                    },
                },
                global: { plugins: [buildPlugin()] },
                slots: { default: () => h(VCFormInput, { themeVariant: { severity: undefined } }) },
            });
            const inputClasses = wrapper.find('input').classes();

            expect(inputClasses).not.toContain('severity-error-class');
            expect(inputClasses).not.toContain('severity-warning-class');
        });

        it('should fall back to error severity for legacy :validation-messages with no explicit :validation-severity', () => {
            // FormGroup's render-side `validationClass` computation falls
            // back to the error class when consumers use the legacy props
            // path with non-empty `validationMessages` but no
            // `validationSeverity`. The context mirrors that fallback so
            // the child input border tracks the (red) FormGroup root
            // instead of staying neutral.
            const wrapper = mount(VCFormGroup, {
                props: { validationMessages: { required: 'Required' } },
                global: { plugins: [buildPlugin()] },
                slots: { default: () => h(VCFormInput) },
            });

            expect(wrapper.find('input').classes()).toContain('severity-error-class');
        });

        it('should propagate severity from the legacy :validation-severity prop', () => {
            // Consumers still on the deprecated pre-bundle API should
            // see the same context-driven input border colouring as
            // bundle consumers — the context's getter falls through to
            // `validationSeverity` when `:validation` is not set.
            const wrapper = mount(VCFormGroup, {
                props: {
                    validationSeverity: 'error',
                    validationMessages: { required: 'Required' },
                },
                global: { plugins: [buildPlugin()] },
                slots: { default: () => h(VCFormInput) },
            });

            expect(wrapper.find('input').classes()).toContain('severity-error-class');
        });

        it('should forward-compat \'success\' severity even though shipping themes have no class for it today', () => {
            // The context union includes 'success'. Themes can declare
            // a `severity.success` variant; the helper plumbs it through.
            // Light up a custom green class to verify the wiring.
            const successPreset = {
                elements: {
                    formInput: {
                        classes: { root: 'base-input' },
                        variants: { severity: { success: { root: 'severity-success-class' } } },
                    },
                },
            };
            const wrapper = mount(VCFormGroup, {
                props: {
                    validation: {
                        severity: 'success',
                        messages: [{ key: 'ok', value: 'looks good' }],
                    },
                },
                global: {
                    plugins: [{
                        install: (app: any) => {
                            installThemeManager(app, { themes: [successPreset] });
                            installDefaultsManager(app);
                        },
                    }],
                },
                slots: { default: () => h(VCFormInput) },
            });

            expect(wrapper.find('input').classes()).toContain('severity-success-class');
        });

        it('should react to FormGroup :validation changes after mount', async () => {
            // Mounting with a pristine bundle, then mutating the bundle's
            // severity, should re-render the child input with the new
            // class — the context's function-valued severity getter
            // tracks Vue's reactive deps through `useComponentTheme`.
            const validation = ref<FieldValidation | null>({
                severity: undefined,
                messages: [],
            });
            const wrapper = mount(VCFormGroup, {
                props: { validation: validation.value },
                global: { plugins: [buildPlugin()] },
                slots: { default: () => h(VCFormInput) },
            });

            // Initial state — pristine, no severity class.
            expect(wrapper.find('input').classes()).not.toContain('severity-error-class');
            expect(wrapper.find('input').classes()).not.toContain('severity-warning-class');

            // Mutate the bundle in place (the underlying reactive that
            // `useFieldValidation` produces does this on every $errors
            // change — verifying the reactive chain).
            validation.value = { severity: 'error', messages: [{ key: 'f', value: 'failed' }] };
            await wrapper.setProps({ validation: validation.value });
            await nextTick();
            expect(wrapper.find('input').classes()).toContain('severity-error-class');

            // And again — error → warning.
            validation.value = { severity: 'warning', messages: [{ key: 'p', value: 'pending' }] };
            await wrapper.setProps({ validation: validation.value });
            await nextTick();
            expect(wrapper.find('input').classes()).toContain('severity-warning-class');
            expect(wrapper.find('input').classes()).not.toContain('severity-error-class');
        });

        it('should let an inner FormGroup override an outer one (nested groups)', () => {
            // Stacked `<VCFormGroup>`s — the inner provider wins because
            // Vue's `provide` shadows the outer key. Unusual layout but
            // worth nailing down behaviour.
            const Outer = {
                template: `
                    <VCFormGroup :validation="{ severity: 'error', messages: [{ key: 'e', value: 'outer' }] }">
                        <VCFormGroup :validation="{ severity: 'warning', messages: [{ key: 'w', value: 'inner' }] }">
                            <VCFormInput />
                        </VCFormGroup>
                    </VCFormGroup>
                `,
                components: { VCFormGroup, VCFormInput },
            };
            const wrapper = mount(Outer, { global: { plugins: [buildPlugin()] } });

            expect(wrapper.find('input').classes()).toContain('severity-warning-class');
            expect(wrapper.find('input').classes()).not.toContain('severity-error-class');
        });
    });
});

describe('VCFormInput', () => {
    it('should render an input element', () => {
        const wrapper = mount(VCFormInput, { global: { plugins: [themePlugin] } });

        expect(wrapper.find('input').exists()).toBe(true);
    });

    it('should set input type', () => {
        const wrapper = mount(VCFormInput, {
            props: { type: 'email' },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('input').attributes('type')).toBe('email');
    });

    it('should emit update:modelValue on input', async () => {
        const wrapper = mount(VCFormInput, {
            props: { modelValue: '' },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('input').setValue('hello');
        expect(wrapper.emitted('update:modelValue')).toBeTruthy();
        expect(wrapper.emitted('update:modelValue')![0]).toEqual(['hello']);
    });

    it('should wrap in group div when group is true', () => {
        const wrapper = mount(VCFormInput, {
            props: { group: true },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.element.tagName).toBe('DIV');
        expect(wrapper.find('input').exists()).toBe(true);
    });

    it('should debounce update:modelValue when debounce prop is set', async () => {
        vi.useFakeTimers();

        try {
            const wrapper = mount(VCFormInput, {
                props: { modelValue: '', debounce: 200 },
                global: { plugins: [themePlugin] },
            });

            await wrapper.find('input').setValue('h');
            await wrapper.find('input').setValue('he');
            await wrapper.find('input').setValue('hey');

            expect(wrapper.emitted('update:modelValue')).toBeFalsy();

            await vi.advanceTimersByTimeAsync(200);

            const emitted = wrapper.emitted('update:modelValue')!;

            expect(emitted.length).toBe(1);
            expect(emitted[0]).toEqual(['hey']);
        } finally {
            vi.useRealTimers();
        }
    });

    it('should keep input value responsive while debounced', async () => {
        vi.useFakeTimers();

        try {
            const wrapper = mount(VCFormInput, {
                props: { modelValue: '', debounce: 200 },
                global: { plugins: [themePlugin] },
            });

            await wrapper.find('input').setValue('typed');
            // The displayed input value updates immediately regardless of debounce
            expect((wrapper.find('input').element as HTMLInputElement).value).toBe('typed');
        } finally {
            vi.useRealTimers();
        }
    });

    it('should keep a typed or bound value out of the value attribute', async () => {
        const wrapper = mount(VCFormInput, {
            props: { modelValue: 'bound-secret', type: 'password' },
            global: { plugins: [themePlugin] },
        });
        const input = wrapper.find('input');

        // the DOM property carries the value; the markup never does (a password stays out of outerHTML)
        expect((input.element as HTMLInputElement).value).toBe('bound-secret');
        expect(input.attributes('value')).toBeUndefined();

        await input.setValue('typed-secret');
        await wrapper.setProps({ modelValue: 'typed-secret' });

        expect((input.element as HTMLInputElement).value).toBe('typed-secret');
        expect(wrapper.html()).not.toContain('secret');

        await wrapper.setProps({ modelValue: 'reset' });

        expect((input.element as HTMLInputElement).value).toBe('reset');

        await wrapper.setProps({ modelValue: null });

        expect((input.element as HTMLInputElement).value).toBe('');
    });

    it.each(['hidden', 'checkbox', 'submit'])('should keep the value of a type="%s" input, whose value is its attribute', async (type) => {
        const wrapper = mount(VCFormInput, {
            props: { modelValue: '123', type },
            global: { plugins: [themePlugin] },
        });
        const input = wrapper.find('input').element as HTMLInputElement;

        expect(input.value).toBe('123');

        await wrapper.setProps({ modelValue: '456' });

        expect(input.value).toBe('456');
    });
});

describe('VCFormCheckbox', () => {
    it('should render a Reka checkbox button (role="checkbox")', () => {
        const wrapper = mount(VCFormCheckbox, { global: { plugins: [themePlugin] } });

        expect(wrapper.find('button[role="checkbox"]').exists()).toBe(true);
    });

    it('should emit boolean toggle on click', async () => {
        const wrapper = mount(VCFormCheckbox, {
            props: { modelValue: false },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('button[role="checkbox"]').trigger('click');
        expect(wrapper.emitted('update:modelValue')).toBeTruthy();
        expect(wrapper.emitted('update:modelValue')![0]).toEqual([true]);
    });

    it('should render label with stable id linking to the checkbox button', () => {
        const wrapper = mount(VCFormCheckbox, {
            props: { label: true, labelContent: 'Check me' },
            global: { plugins: [themePlugin] },
        });
        const label = wrapper.find('label');
        const button = wrapper.find('button[role="checkbox"]');

        expect(label.exists()).toBe(true);
        expect(label.text()).toBe('Check me');
        expect(label.attributes('for')).toBe(button.attributes('id'));
    });

    it('should support indeterminate modelValue', () => {
        const wrapper = mount(VCFormCheckbox, {
            props: { modelValue: 'indeterminate' as const },
            global: { plugins: [themePlugin] },
        });
        const btn = wrapper.find('button[role="checkbox"]');

        expect(btn.attributes('data-state')).toBe('indeterminate');
    });

    it('should respect disabled prop', () => {
        const wrapper = mount(VCFormCheckbox, {
            props: { disabled: true },
            global: { plugins: [themePlugin] },
        });
        const btn = wrapper.find('button[role="checkbox"]');

        expect(btn.attributes('disabled')).toBeDefined();
    });

    // #1694 — the glyph must not depend on the structural stylesheet, which
    // theme-driven consumers have no reason to import.
    it('should render a built-in check glyph when checked without an indicator slot', () => {
        const wrapper = mount(VCFormCheckbox, {
            props: { modelValue: true },
            global: { plugins: [themePlugin] },
        });
        const glyph = wrapper.find('.vc-form-checkbox-indicator svg.vc-form-checkbox-glyph');

        expect(glyph.exists()).toBe(true);
        expect(glyph.find('path').attributes('d')).toBe('M3.5 8.5l3 3 6-7');
    });

    it('should render a dash glyph while indeterminate', () => {
        const wrapper = mount(VCFormCheckbox, {
            props: { modelValue: 'indeterminate' as const },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('svg.vc-form-checkbox-glyph path').attributes('d')).toBe('M4 8h8');
    });

    it('should not render the built-in glyph while unchecked', () => {
        const wrapper = mount(VCFormCheckbox, {
            props: { modelValue: false },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('svg.vc-form-checkbox-glyph').exists()).toBe(false);
    });

    it('should let an indicator slot replace the built-in glyph', () => {
        const wrapper = mount(VCFormCheckbox, {
            props: { modelValue: true },
            global: { plugins: [themePlugin] },
            slots: { indicator: () => h('i', { class: 'custom-glyph' }) },
        });

        expect(wrapper.find('.custom-glyph').exists()).toBe(true);
        expect(wrapper.find('svg.vc-form-checkbox-glyph').exists()).toBe(false);
    });

    it('should fall back to the built-in glyph when the indicator slot renders nothing', () => {
        const wrapper = mount(VCFormCheckbox, {
            props: { modelValue: true },
            global: { plugins: [themePlugin] },
            slots: { indicator: () => null },
        });

        expect(wrapper.find('svg.vc-form-checkbox-glyph').exists()).toBe(true);
    });

    it('should expose the resolved state on the indicator slot', () => {
        const states: unknown[] = [];

        mount(VCFormCheckbox, {
            props: { modelValue: 'indeterminate' as const },
            global: { plugins: [themePlugin] },
            slots: {
                indicator: (props: { state: unknown }) => {
                    states.push(props.state);

                    return h('i');
                },
            },
        });
        expect(states).toContain('indeterminate');
    });
});

describe('VCFormCheckboxGroup', () => {
    it('should accept array modelValue and emit array updates from child checkboxes', async () => {
        const wrapper = mount(VCFormCheckboxGroup, {
            props: { modelValue: ['a'] },
            global: { plugins: [themePlugin] },
            slots: {
                default: () => [
                    h(VCFormCheckbox, { value: 'a', label: false }),
                    h(VCFormCheckbox, { value: 'b', label: false }),
                ],
            },
        });

        const checkboxes = wrapper.findAll('button[role="checkbox"]');

        expect(checkboxes).toHaveLength(2);

        // Click the unchecked one — group should emit array including its value.
        await checkboxes[1].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toBeTruthy();

        const emitted = wrapper.emitted('update:modelValue')![0][0] as string[];

        expect(emitted).toContain('b');
    });

    it('should default to vertical orientation', () => {
        const wrapper = mount(VCFormCheckboxGroup, {
            props: { modelValue: [] },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.element.getAttribute('data-orientation')).toBe('vertical');
    });
});

describe('VCFormSwitch', () => {
    it('should render a Reka switch button (role="switch")', () => {
        const wrapper = mount(VCFormSwitch, { global: { plugins: [themePlugin] } });

        expect(wrapper.find('button[role="switch"]').exists()).toBe(true);
    });

    it('should emit boolean toggle on click', async () => {
        const wrapper = mount(VCFormSwitch, {
            props: { modelValue: false },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('button[role="switch"]').trigger('click');
        expect(wrapper.emitted('update:modelValue')).toBeTruthy();
        expect(wrapper.emitted('update:modelValue')![0]).toEqual([true]);
    });

    it('should render label linked to the switch by id', () => {
        const wrapper = mount(VCFormSwitch, {
            props: { label: true, labelContent: 'Enable' },
            global: { plugins: [themePlugin] },
        });
        const label = wrapper.find('label');
        const button = wrapper.find('button[role="switch"]');

        expect(label.exists()).toBe(true);
        expect(label.text()).toBe('Enable');
        expect(label.attributes('for')).toBe(button.attributes('id'));
    });
});

describe('VCFormSelect', () => {
    // Reka's Select mounts dropdown contents in a portal under document.body
    // only after open. We `attachTo: document.body` and click the trigger to
    // drive the open flow, then query `document.body` for the portal contents.
    const options = [
        { value: '1', label: 'Option 1' },
        { value: '2', label: 'Option 2' },
    ];

    let activeWrapper: ReturnType<typeof mount> | null = null;

    afterEach(async () => {
        // Reka schedules microtasks (e.g. closing the dropdown after a pick)
        // that try to insertBefore on the teleport target. Unmount + flush
        // before nuking the body so those updates resolve cleanly.
        if (activeWrapper) {
            activeWrapper.unmount();
            activeWrapper = null;
        }

        await nextTick();
        document.body.innerHTML = '';
    });

    const openSelect = async (wrapper: ReturnType<typeof mount>) => {
        activeWrapper = wrapper;

        // Reka's SelectTrigger opens on `pointerdown` (not `click`). Triggering
        // a synthetic `click` doesn't dispatch the pointer events jsdom needs.
        const trigger = wrapper.find('button[role="combobox"]');

        await trigger.trigger('pointerdown');
        await trigger.trigger('pointerup');
        await nextTick();
        await nextTick();
    };

    const closeSelect = async (wrapper: ReturnType<typeof mount>) => {
        // Reka's Select closes on Escape — its keydown handler flips
        // `data-state` to "closed", unmounting the portal content
        // (`unmountOnHide`).
        await wrapper.find('button[role="combobox"]').trigger('keydown', { key: 'Escape' });
        await nextTick();
        await nextTick();
    };

    it('should render a button trigger with role="combobox"', () => {
        const wrapper = mount(VCFormSelect, {
            props: { options },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[role="combobox"]').exists()).toBe(true);
    });

    it('should show placeholder text in the trigger when no value is selected', () => {
        const wrapper = mount(VCFormSelect, {
            props: { options, placeholder: 'Pick one' },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[role="combobox"]').text()).toContain('Pick one');
    });

    it('should show the matching option label in the trigger when modelValue is set', () => {
        const wrapper = mount(VCFormSelect, {
            props: { options, modelValue: '2' },
            global: { plugins: [themePlugin] },
        });

        // The trigger label derives synchronously from `options` — it must
        // not depend on Reka's mount-time textContent registration.
        expect(wrapper.find('button[role="combobox"]').text()).toContain('Option 2');
    });

    it('should update the trigger label when the selected option label changes after mount', async () => {
        // Regression: labels that resolve asynchronously (i18n) previously
        // stayed stale in the closed trigger until the dropdown was opened,
        // because Reka snapshots each item's textContent once in onMounted.
        const wrapper = mount(VCFormSelect, {
            props: { options: [{ value: '1', label: 'form.key' }], modelValue: '1' },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[role="combobox"]').text()).toContain('form.key');
        await wrapper.setProps({ options: [{ value: '1', label: 'Translated' }] });
        expect(wrapper.find('button[role="combobox"]').text()).toContain('Translated');
    });

    it('should show the label of an option nested inside a group in the trigger', () => {
        const wrapper = mount(VCFormSelect, {
            props: {
                options: [
                    {
                        label: 'Europe',
                        options: [{ value: 'de', label: 'Germany' }],
                    },
                ],
                modelValue: 'de',
            },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('button[role="combobox"]').text()).toContain('Germany');
    });

    it('should respect the disabled prop on the trigger', () => {
        const wrapper = mount(VCFormSelect, {
            props: { options, disabled: true },
            global: { plugins: [themePlugin] },
        });
        const trigger = wrapper.find('button[role="combobox"]');

        expect(trigger.attributes('disabled')).toBeDefined();
    });

    it('should render every option as a SelectItem when opened', async () => {
        const wrapper = mount(VCFormSelect, {
            props: { options },
            global: { plugins: [themePlugin] },
            attachTo: document.body,
        });

        await openSelect(wrapper);

        const items = document.body.querySelectorAll('[role="option"]');

        expect(items.length).toBe(2);
        expect(items[0].textContent).toContain('Option 1');
        expect(items[1].textContent).toContain('Option 2');
    });

    it('should render groups with their label and options', async () => {
        const grouped = [
            {
                label: 'Americas',
                options: [
                    { value: 'us', label: 'United States' },
                    { value: 'br', label: 'Brazil' },
                ],
            },
            {
                label: 'Europe',
                options: [
                    { value: 'de', label: 'Germany' },
                ],
            },
        ];
        const wrapper = mount(VCFormSelect, {
            props: { options: grouped },
            global: { plugins: [themePlugin] },
            attachTo: document.body,
        });

        await openSelect(wrapper);

        const text = document.body.textContent || '';

        expect(text).toContain('Americas');
        expect(text).toContain('Europe');

        const items = document.body.querySelectorAll('[role="option"]');

        expect(items.length).toBe(3);
    });

    it('should mark options inside a disabled group as disabled', async () => {
        const grouped = [
            {
                label: 'Disabled',
                disabled: true,
                options: [
                    { value: 'a', label: 'A' },
                    { value: 'b', label: 'B' },
                ],
            },
        ];
        const wrapper = mount(VCFormSelect, {
            props: { options: grouped },
            global: { plugins: [themePlugin] },
            attachTo: document.body,
        });

        await openSelect(wrapper);

        const items = document.body.querySelectorAll('[role="option"]');

        expect(items.length).toBe(2);
        items.forEach((item) => {
            expect(item.getAttribute('data-disabled')).not.toBeNull();
        });
    });

    it('should respect the disabled flag on individual options', async () => {
        const wrapper = mount(VCFormSelect, {
            props: {
                options: [
                    { value: 'a', label: 'A' },
                    {
                        value: 'b',
                        label: 'B',
                        disabled: true,
                    },
                ],
            },
            global: { plugins: [themePlugin] },
            attachTo: document.body,
        });

        await openSelect(wrapper);

        const items = document.body.querySelectorAll('[role="option"]');

        expect(items[0].getAttribute('data-disabled')).toBeNull();
        expect(items[1].getAttribute('data-disabled')).not.toBeNull();
    });

    it('should emit update:modelValue when an option is picked', async () => {
        const wrapper = mount(VCFormSelect, {
            props: { options },
            global: { plugins: [themePlugin] },
            attachTo: document.body,
        });

        await openSelect(wrapper);

        const items = document.body.querySelectorAll<HTMLElement>('[role="option"]');

        // Reka SelectItem selects on `pointerup` (not `click`). Dispatch a real
        // PointerEvent so Reka's handler accepts it; selection runs in a
        // microtask so we need to await a few ticks.
        items[1].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        items[1].dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
        await nextTick();
        await nextTick();

        const emitted = wrapper.emitted('update:modelValue');

        expect(emitted).toBeTruthy();
        expect(emitted![0]).toEqual(['2']);
    });

    // Behavioral contract: options must survive a close → reopen cycle. Reka's
    // SelectContent uses `unmountOnHide`, so it unmounts on close and remounts
    // on reopen; the outer VCFormSelect render does NOT re-run on toggle (open
    // state lives inside Reka's SelectRoot), so the viewport slot rebuilds its
    // option VNodes per mount (`() => renderItems()`) instead of capturing a
    // pre-built array — matching the VCNavItem flyout doctrine (commit
    // b08706d7). NOTE: Vue 3.5 defensively clones reused VNodes, so this
    // asserts the user-visible contract but does not by itself fail against a
    // captured array.
    it('should re-render every option after close + reopen (unmountOnHide)', async () => {
        const wrapper = mount(VCFormSelect, {
            props: { options },
            global: { plugins: [themePlugin] },
            attachTo: document.body,
        });

        await openSelect(wrapper);
        expect(document.body.querySelectorAll('[role="option"]').length).toBe(2);

        await closeSelect(wrapper);
        // Closed: Reka unmounts the portal content.
        expect(document.body.querySelectorAll('[role="option"]').length).toBe(0);

        // Reopen: the options must come back — not an empty panel.
        await openSelect(wrapper);

        const items = document.body.querySelectorAll('[role="option"]');

        expect(items.length).toBe(2);
        expect(items[0].textContent).toContain('Option 1');
        expect(items[1].textContent).toContain('Option 2');
    });
});

describe('VCFormTextarea', () => {
    it('should render a textarea', () => {
        const wrapper = mount(VCFormTextarea, { global: { plugins: [themePlugin] } });

        expect(wrapper.find('textarea').exists()).toBe(true);
    });

    it('should emit update:modelValue on input', async () => {
        const wrapper = mount(VCFormTextarea, {
            props: { modelValue: '' },
            global: { plugins: [themePlugin] },
        });

        await wrapper.find('textarea').setValue('text');
        expect(wrapper.emitted('update:modelValue')![0]).toEqual(['text']);
    });

    it('should keep a typed or bound value out of the value attribute', async () => {
        const wrapper = mount(VCFormTextarea, {
            props: { modelValue: 'bound-secret' },
            global: { plugins: [themePlugin] },
        });
        const area = wrapper.find('textarea');

        expect((area.element as HTMLTextAreaElement).value).toBe('bound-secret');
        expect(area.attributes('value')).toBeUndefined();

        await area.setValue('typed\nsecret');
        await wrapper.setProps({ modelValue: 'typed\nsecret' });

        expect((area.element as HTMLTextAreaElement).value).toBe('typed\nsecret');
        expect(wrapper.html()).not.toContain('secret');

        await wrapper.setProps({ modelValue: null });

        expect((area.element as HTMLTextAreaElement).value).toBe('');
    });
});

describe('text control values', () => {
    it.each([
        ['VCFormInput', VCFormInput, 'input'],
        ['VCFormTextarea', VCFormTextarea, 'textarea'],
    ] as const)('%s lets a forwarded value win over the model, as a DOM property only', async (_name, component, tag) => {
        const wrapper = mount(component, {
            attrs: { value: 'forwarded' },
            global: { plugins: [themePlugin] },
        });
        const element = wrapper.find(tag).element as HTMLInputElement;

        expect(element.value).toBe('forwarded');
        expect(element.getAttribute('value')).toBeNull();

        await wrapper.setProps({ modelValue: 'model' });

        expect(element.value).toBe('forwarded');
        expect(wrapper.html()).not.toContain('forwarded');
    });

    it.each([
        ['VCFormInput', VCFormInput, 'input'],
        ['VCFormTextarea', VCFormTextarea, 'textarea'],
    ] as const)('%s drops the server-rendered value once hydrated', async (_name, component, tag) => {
        const model = ref<string | null>('initial');
        const render = () => h(component, { modelValue: model.value });
        const server = createSSRApp(render);

        server.use(themePlugin);

        const container = document.createElement('div');

        container.innerHTML = await renderToString(server);
        document.body.append(container);

        const client = createSSRApp(render);

        client.use(themePlugin);
        client.mount(container);

        const element = container.querySelector(tag) as HTMLInputElement;

        expect(element.value).toBe('initial');
        expect(container.innerHTML).not.toContain('initial');

        model.value = null;
        await nextTick();

        expect(element.value).toBe('');
        // a native form reset would bring a stale default back
        expect(element.defaultValue).toBe('');

        client.unmount();
        container.remove();
    });
});

describe('text control values on the server', () => {
    it('should render the initial value into the markup, as v-model does', async () => {
        const input = createSSRApp(() => h(VCFormInput, { modelValue: 'initial' }));
        const area = createSSRApp(() => h(VCFormTextarea, { modelValue: 'initial' }));

        input.use(themePlugin);
        area.use(themePlugin);

        expect(await renderToString(input)).toContain('value="initial"');
        expect(await renderToString(area)).toContain('>initial</textarea>');
    });
});

describe('VCFormRadioGroup + VCFormRadio', () => {
    it('should render a Reka RadioGroup root with role="radiogroup"', () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: { modelValue: 'a' },
            global: { plugins: [themePlugin] },
            slots: {
                default: () => [
                    h(VCFormRadio, { value: 'a', label: false }),
                    h(VCFormRadio, { value: 'b', label: false }),
                ],
            },
        });

        expect(wrapper.find('[role="radiogroup"]').exists()).toBe(true);

        const radios = wrapper.findAll('button[role="radio"]');

        expect(radios).toHaveLength(2);
    });

    it('should emit selected value on click', async () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: { modelValue: undefined },
            global: { plugins: [themePlugin] },
            slots: {
                default: () => [
                    h(VCFormRadio, { value: 'a', label: false }),
                    h(VCFormRadio, { value: 'b', label: false }),
                ],
            },
        });
        const radios = wrapper.findAll('button[role="radio"]');

        await radios[1].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toBeTruthy();
        expect(wrapper.emitted('update:modelValue')![0]).toEqual(['b']);
    });

    it('should render options[] shorthand as VCFormRadio children', () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: {
                modelValue: undefined,
                options: [
                    { value: 'sm', label: 'Small' },
                    { value: 'md', label: 'Medium' },
                    { value: 'lg', label: 'Large' },
                ],
            },
            global: { plugins: [themePlugin] },
        });
        const radios = wrapper.findAll('button[role="radio"]');

        expect(radios).toHaveLength(3);
        expect(wrapper.text()).toContain('Small');
        expect(wrapper.text()).toContain('Medium');
        expect(wrapper.text()).toContain('Large');
    });
});

describe('VCFormRadioGroup same-value updates', () => {
    it('should not emit when the already-checked radio is clicked', async () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: { modelValue: 'a' },
            global: { plugins: [themePlugin] },
            slots: {
                default: () => [
                    h(VCFormRadio, { value: 'a', label: false }),
                    h(VCFormRadio, { value: 'b', label: false }),
                ],
            },
        });
        const radios = wrapper.findAll('button[role="radio"]');

        await radios[0].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toBeUndefined();

        await radios[1].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([['b']]);
    });

    it('should emit again after the parent resets the model to undefined', async () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: { modelValue: undefined },
            global: { plugins: [themePlugin] },
            slots: {
                default: () => [
                    h(VCFormRadio, { value: 'a', label: false }),
                    h(VCFormRadio, { value: 'b', label: false }),
                ],
            },
        });
        const radios = wrapper.findAll('button[role="radio"]');

        await radios[1].trigger('click');
        await wrapper.setProps({ modelValue: 'b' });
        await wrapper.setProps({ modelValue: undefined });
        await radios[1].trigger('click');

        expect(wrapper.emitted('update:modelValue')).toEqual([['b'], ['b']]);
    });

    it('should emit again when a controlling parent rejects the change', async () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: { modelValue: 'a' },
            global: { plugins: [themePlugin] },
            slots: {
                default: () => [
                    h(VCFormRadio, { value: 'a', label: false }),
                    h(VCFormRadio, { value: 'b', label: false }),
                ],
            },
        });
        const radios = wrapper.findAll('button[role="radio"]');

        await radios[1].trigger('click');
        await radios[1].trigger('click');

        expect(wrapper.emitted('update:modelValue')).toEqual([['b'], ['b']]);
        expect(radios[0].attributes('data-state')).toBe('checked');
    });

    it('should treat a structurally equal object value as already checked (Reka equality)', async () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: { modelValue: { id: 1 } },
            global: { plugins: [themePlugin] },
            slots: {
                default: () => [
                    h(VCFormRadio, { value: { id: 1 }, label: false }),
                    h(VCFormRadio, { value: { id: 2 }, label: false }),
                ],
            },
        });
        const radios = wrapper.findAll('button[role="radio"]');

        expect(radios[0].attributes('data-state')).toBe('checked');

        await radios[0].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toBeUndefined();

        await radios[1].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([[{ id: 2 }]]);
    });

    it('should not re-emit the same value when uncontrolled', async () => {
        const wrapper = mount(VCFormRadioGroup, {
            global: { plugins: [themePlugin] },
            slots: {
                default: () => [
                    h(VCFormRadio, { value: 'a', label: false }),
                    h(VCFormRadio, { value: 'b', label: false }),
                ],
            },
        });
        const radios = wrapper.findAll('button[role="radio"]');

        await radios[1].trigger('click');
        await radios[1].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([['b']]);
    });
});

describe('VCFormRadioGroup segmented', () => {
    const segmentedTheme = {
        install: (app: any) => {
            installThemeManager(app, {
                themes: [{
                    elements: {
                        formRadio: {
                            classes: {
                                segment: 'seg',
                                segmentActive: 'seg-on',
                            },
                            variants: { size: { sm: { segment: 'seg-sm' } } },
                        },
                        formRadioGroup: { classes: { segmented: 'bar' } },
                    },
                }],
            });
            installDefaultsManager(app);
        },
    };

    const options = [
        { value: 'list', label: 'List' },
        { value: 'grid', label: 'Grid' },
        {
            value: 'table',
            label: 'Table',
            disabled: true,
        },
        { value: 'cards', label: 'Cards' },
    ];

    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('should render options as radio buttons containing their label', () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: {
                modelValue: 'list',
                options,
                segmented: true,
            },
            global: { plugins: [segmentedTheme] },
        });
        const radios = wrapper.findAll('button[role="radio"]');

        expect(radios.map((r) => r.text())).toEqual(['List', 'Grid', 'Table', 'Cards']);
        expect(wrapper.find('label').exists()).toBe(false);
        expect(wrapper.find('.vc-form-radio-indicator').exists()).toBe(false);
        expect(wrapper.find('.vc-form-radio-wrapper').exists()).toBe(false);
        expect(radios[0].classes()).toContain('seg');
        expect(radios[0].classes()).not.toContain('vc-form-radio');
    });

    it('should render default-slot VCFormRadio children as segments', () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: { modelValue: 'b', segmented: true },
            global: { plugins: [segmentedTheme] },
            slots: {
                default: () => [
                    h(VCFormRadio, { value: 'a', labelContent: 'Alpha' }),
                    h(VCFormRadio, { value: 'b' }, { label: () => 'Beta' }),
                ],
            },
        });
        const radios = wrapper.findAll('button[role="radio"]');

        expect(radios.map((r) => r.text())).toEqual(['Alpha', 'Beta']);
        expect(wrapper.find('label').exists()).toBe(false);
        expect(radios[1].attributes('data-state')).toBe('checked');
    });

    it('should give only the checked segment a structural selected style without a theme', () => {
        const style = document.createElement('style');

        style.textContent = readFileSync(resolve(__dirname, '../../assets/form-radio.css'), 'utf8');
        document.head.appendChild(style);

        try {
            const wrapper = mount(VCFormRadioGroup, {
                props: {
                    modelValue: 'grid',
                    options,
                    segmented: true,
                },
                attachTo: document.body,
                global: {
                    plugins: [{
                        install: (app: any) => {
                            installThemeManager(app);
                            installDefaultsManager(app);
                        },
                    }],
                },
            });
            const radios = wrapper.findAll('button[role="radio"]');
            const checked = getComputedStyle(radios[1].element);
            const unchecked = getComputedStyle(radios[0].element);

            expect(radios[1].attributes('data-state')).toBe('checked');
            expect(checked.borderColor).not.toBe('');
            expect(checked.color).not.toBe(unchecked.color);
            expect(checked.borderColor).not.toBe(unchecked.borderColor);

            wrapper.unmount();
        } finally {
            style.remove();
        }
    });

    it('should mark only the checked segment active and follow model changes', async () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: {
                modelValue: 'grid',
                options,
                segmented: true,
            },
            global: { plugins: [segmentedTheme] },
        });
        let radios = wrapper.findAll('button[role="radio"]');

        expect(radios[1].classes()).toContain('seg-on');
        expect(radios[0].classes()).not.toContain('seg-on');

        await wrapper.setProps({ modelValue: 'cards' });
        radios = wrapper.findAll('button[role="radio"]');
        expect(radios[3].classes()).toContain('seg-on');
        expect(radios[1].classes()).not.toContain('seg-on');
    });

    it('should apply the segmented root class and inherit size', () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: {
                modelValue: 'list',
                options,
                segmented: true,
                themeVariant: { size: 'sm' },
            },
            global: { plugins: [segmentedTheme] },
        });
        const root = wrapper.find('[role="radiogroup"]');

        expect(root.classes()).toContain('bar');
        expect(root.attributes('data-segmented')).toBeDefined();
        expect(wrapper.find('button[role="radio"]').classes()).toContain('seg-sm');
    });

    it('should not apply the segmented root class when not segmented', () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: { modelValue: 'list', options },
            global: { plugins: [segmentedTheme] },
        });

        expect(wrapper.find('[role="radiogroup"]').classes()).not.toContain('bar');
        expect(wrapper.find('[role="radiogroup"]').attributes('data-segmented')).toBeUndefined();
        expect(wrapper.find('label').exists()).toBe(true);
    });

    it('should resolve the non-segmented root exactly as before (themeClass replaces)', () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: {
                modelValue: 'list',
                options,
                themeClass: { root: 'my-row' },
                themeVariant: { size: 'sm' },
            },
            global: { plugins: [segmentedTheme] },
        });

        expect(wrapper.find('[role="radiogroup"]').attributes('class')).toBe('my-row');
        // The group's size only reaches items when segmented.
        expect(wrapper.find('button[role="radio"]').classes()).not.toContain('seg-sm');
    });

    it('should emit once on change and nothing for the checked segment', async () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: {
                modelValue: 'list',
                options,
                segmented: true,
            },
            global: { plugins: [segmentedTheme] },
        });
        const radios = wrapper.findAll('button[role="radio"]');

        await radios[0].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toBeUndefined();

        await radios[1].trigger('click');
        expect(wrapper.emitted('update:modelValue')).toEqual([['grid']]);
    });

    it('should emit nothing when a disabled segment is clicked', async () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: {
                modelValue: 'list',
                options,
                segmented: true,
            },
            global: { plugins: [segmentedTheme] },
        });
        const disabled = wrapper.findAll('button[role="radio"]')[2];

        expect(disabled.attributes('disabled')).toBeDefined();
        disabled.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await nextTick();
        expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('should move focus and selection with ArrowRight, skipping disabled segments', async () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: {
                modelValue: 'grid',
                options,
                segmented: true,
                'onUpdate:modelValue': (value: unknown) => wrapper.setProps({ modelValue: value as string }),
            },
            global: { plugins: [segmentedTheme] },
            attachTo: document.body,
        });

        // Reka's RovingFocusItem binds its keydown listener in a post-flush watcher.
        await nextTick();

        const radios = wrapper.findAll('button[role="radio"]');

        (radios[1].element as HTMLElement).focus();
        radios[1].element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        await new Promise((resolve) => {
            setTimeout(resolve, 10);
        });
        await nextTick();

        expect(document.activeElement).toBe(radios[3].element);
        expect(wrapper.emitted('update:modelValue')).toEqual([['cards']]);

        wrapper.unmount();
        await nextTick();
    });

    it('should forward aria-label to the radiogroup root', () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: {
                modelValue: 'list',
                options,
                segmented: true,
            },
            attrs: { 'aria-label': 'View mode' },
            global: { plugins: [segmentedTheme] },
        });
        const root = wrapper.find('[role="radiogroup"]');

        expect(root.attributes('aria-label')).toBe('View mode');
        expect(root.attributes('data-orientation')).toBe('horizontal');
    });
});

describe('VCFormRadioGroup orientation', () => {
    const options = [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
    ];

    const pressArrow = async (orientation: 'vertical' | 'horizontal' | undefined, key: string) => {
        const wrapper = mount(VCFormRadioGroup, {
            props: {
                modelValue: 'a',
                options,
                orientation,
            },
            global: { plugins: [themePlugin] },
            attachTo: document.body,
        });

        // Reka's RovingFocusItem binds its keydown listener in a post-flush watcher.
        await nextTick();

        const radio = wrapper.find('button[role="radio"]').element as HTMLElement;

        radio.focus();
        radio.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        await new Promise((resolve) => {
            setTimeout(resolve, 10);
        });

        const emitted = wrapper.emitted('update:modelValue');

        wrapper.unmount();
        await nextTick();

        return emitted;
    };

    it('leaves the orientation unset by default', () => {
        const wrapper = mount(VCFormRadioGroup, {
            props: { modelValue: 'a', options },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.attributes('data-orientation')).toBeUndefined();
        expect(wrapper.attributes('aria-orientation')).toBeUndefined();
    });

    it.each(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])('moves the selection with %s when unset', async (key) => {
        expect(await pressArrow(undefined, key)).toEqual([['b']]);
    });

    it.each([
        ['vertical', 'ArrowDown', 'ArrowRight'],
        ['horizontal', 'ArrowRight', 'ArrowDown'],
    ] as const)('moves the selection along one axis when `%s`', async (orientation, along, across) => {
        expect(await pressArrow(orientation, along)).toEqual([['b']]);
        expect(await pressArrow(orientation, across)).toBeUndefined();
    });
});

describe('VCFormCheckboxGroup options + segmented', () => {
    const segmentedTheme = {
        install: (app: any) => {
            installThemeManager(app, {
                themes: [{
                    elements: {
                        formCheckbox: {
                            classes: {
                                segment: 'seg',
                                segmentActive: 'seg-on',
                                segmentIndeterminate: 'seg-mixed',
                            },
                            variants: { size: { sm: { segment: 'seg-sm' } } },
                        },
                        formCheckboxGroup: { classes: { segmented: 'bar' } },
                    },
                }],
            });
            installDefaultsManager(app);
        },
    };

    const options = [
        { value: 'read', label: 'Read' },
        { value: 'write', label: 'Write' },
        {
            value: 'admin',
            label: 'Admin',
            disabled: true,
        },
    ];

    it('should render one labelled checkbox per option when not segmented', () => {
        const wrapper = mount(VCFormCheckboxGroup, {
            props: { modelValue: ['write'], options },
            global: { plugins: [segmentedTheme] },
        });
        const boxes = wrapper.findAll('button[role="checkbox"]');

        expect(boxes).toHaveLength(3);
        expect(wrapper.findAll('label').map((l) => l.text())).toEqual(['Read', 'Write', 'Admin']);
        expect(boxes[1].attributes('data-state')).toBe('checked');
        expect(boxes[2].attributes('disabled')).toBeDefined();
        expect(wrapper.classes()).not.toContain('bar');
        expect(wrapper.attributes('data-segmented')).toBeUndefined();
    });

    it('should render segmented options as toggle buttons containing their label', () => {
        const wrapper = mount(VCFormCheckboxGroup, {
            props: {
                modelValue: ['read', 'write'],
                options,
                segmented: true,
            },
            attrs: { 'aria-label': 'Permissions' },
            global: { plugins: [segmentedTheme] },
        });
        const boxes = wrapper.findAll('button[role="checkbox"]');

        expect(boxes.map((b) => b.text())).toEqual(['Read', 'Write', 'Admin']);
        expect(wrapper.find('label').exists()).toBe(false);
        expect(wrapper.find('.vc-form-checkbox-indicator').exists()).toBe(false);
        expect(boxes[0].classes()).toEqual(expect.arrayContaining(['seg', 'seg-on']));
        expect(boxes[1].classes()).toContain('seg-on');
        expect(boxes[2].classes()).not.toContain('seg-on');
        expect(boxes[0].classes()).not.toContain('vc-form-checkbox');
        expect(wrapper.classes()).toContain('bar');
        expect(wrapper.attributes('data-segmented')).toBeDefined();
        expect(wrapper.attributes('data-orientation')).toBe('horizontal');
        expect(wrapper.attributes('aria-label')).toBe('Permissions');
    });

    it('should toggle values and follow model changes', async () => {
        const wrapper = mount(VCFormCheckboxGroup, {
            props: {
                modelValue: ['read'],
                options,
                segmented: true,
            },
            global: { plugins: [segmentedTheme] },
        });
        let boxes = wrapper.findAll('button[role="checkbox"]');

        await boxes[1].trigger('click');
        expect(wrapper.emitted('update:modelValue')![0][0]).toEqual(['read', 'write']);

        await boxes[0].trigger('click');
        expect(wrapper.emitted('update:modelValue')![1][0]).toEqual([]);

        await wrapper.setProps({ modelValue: ['write'] });
        boxes = wrapper.findAll('button[role="checkbox"]');
        expect(boxes[0].classes()).not.toContain('seg-on');
        expect(boxes[1].classes()).toContain('seg-on');
    });

    it('should inherit the group size only when segmented', () => {
        const segmented = mount(VCFormCheckboxGroup, {
            props: {
                modelValue: [],
                options,
                segmented: true,
                themeVariant: { size: 'sm' },
            },
            global: { plugins: [segmentedTheme] },
        });

        expect(segmented.find('button[role="checkbox"]').classes()).toContain('seg-sm');
    });

    it('should render default-slot VCFormCheckbox children as segments', () => {
        const wrapper = mount(VCFormCheckboxGroup, {
            props: { modelValue: ['b'], segmented: true },
            global: { plugins: [segmentedTheme] },
            slots: {
                default: () => [
                    h(VCFormCheckbox, { value: 'a', labelContent: 'Alpha' }),
                    h(VCFormCheckbox, { value: 'b' }, { label: () => 'Beta' }),
                ],
            },
        });
        const boxes = wrapper.findAll('button[role="checkbox"]');

        expect(boxes.map((b) => b.text())).toEqual(['Alpha', 'Beta']);
        expect(boxes[1].attributes('data-state')).toBe('checked');
    });

    it('should keep a parent segment as the select-all box', async () => {
        const wrapper = mount(VCFormCheckboxGroup, {
            props: {
                modelValue: ['a'],
                allValues: ['a', 'b'],
                segmented: true,
            },
            global: { plugins: [segmentedTheme] },
            slots: {
                default: () => [
                    h(VCFormCheckbox, { parent: true, labelContent: 'All' }),
                    h(VCFormCheckbox, { value: 'a', labelContent: 'A' }),
                    h(VCFormCheckbox, { value: 'b', labelContent: 'B' }),
                ],
            },
        });
        const parent = wrapper.findAll('button[role="checkbox"]')[0];

        expect(parent.attributes('aria-checked')).toBe('mixed');
        expect(parent.classes()).toContain('seg-mixed');
        expect(parent.classes()).not.toContain('seg-on');

        await parent.trigger('click');

        expect(wrapper.emitted('update:modelValue')![0][0]).toEqual(['a', 'b']);

        await wrapper.setProps({ modelValue: ['a', 'b'] });
        expect(wrapper.findAll('button[role="checkbox"]')[0].classes()).toEqual(expect.arrayContaining(['seg', 'seg-on']));
        expect(wrapper.findAll('button[role="checkbox"]')[0].classes()).not.toContain('seg-mixed');
    });

    it('should key options apart whose values share a string form', async () => {
        const objectValue = { id: 1 };
        const wrapper = mount(VCFormCheckboxGroup, {
            props: {
                modelValue: [1],
                options: [
                    { value: 1, label: 'One' },
                    { value: '1', label: 'One (text)' },
                    { value: objectValue, label: 'Object' },
                ],
            },
            global: { plugins: [segmentedTheme] },
        });
        const keys = wrapper.findAllComponents(VCFormCheckbox).map((item) => item.vm.$.vnode.key);

        expect(new Set(keys).size).toBe(3);

        await wrapper.setProps({ options: [{ value: '1', label: 'One (text)' }, { value: 1, label: 'One' }] });

        expect(wrapper.findAll('label').map((l) => l.text())).toEqual(['One (text)', 'One']);
        expect(wrapper.findAll('button[role="checkbox"]').map((b) => b.attributes('data-state'))).toEqual(['unchecked', 'checked']);
    });
});

describe('VCFormPin', () => {
    // Reka renders an extra `aria-hidden` <input> for native form submission
    // alongside the visible cells. Skip it.
    const visibleCells = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('input').filter(
        (w) => w.attributes('aria-hidden') !== 'true',
    );

    it('should render `length` cell inputs', () => {
        const wrapper = mount(VCFormPin, {
            props: { length: 4 },
            global: { plugins: [themePlugin] },
        });

        expect(visibleCells(wrapper)).toHaveLength(4);
    });

    it('should respect type="number" inputmode', () => {
        const wrapper = mount(VCFormPin, {
            props: { length: 6, type: 'number' },
            global: { plugins: [themePlugin] },
        });
        const cells = visibleCells(wrapper);

        expect(cells[0].attributes('inputmode')).toBe('numeric');
    });

    describe('requireComplete', () => {
        const mountInForm = (props: Record<string, unknown>) => {
            const onSubmit = vi.fn((event: Event) => event.preventDefault());
            const wrapper = mount({
                render: () => h('form', { onSubmit }, [h(VCFormPin, {
                    length: 4, 
                    name: 'pin', 
                    ...props, 
                })]), 
            }, {
                attachTo: document.body,
                global: { plugins: [themePlugin] },
            });
            const form = wrapper.element as HTMLFormElement;
            const hidden = wrapper.find('input[aria-hidden="true"]').element as HTMLInputElement;

            return {
                wrapper,
                form,
                hidden,
                onSubmit,
            };
        };

        afterEach(() => {
            document.body.innerHTML = '';
        });

        it('defaults to false and forwards to Reka', () => {
            const wrapper = mount(VCFormPin, { global: { plugins: [themePlugin] } });
            const root = wrapper.findComponent({ name: 'PinInputRoot' });

            expect(wrapper.props('requireComplete')).toBe(false);
            expect(root.props('requireComplete')).toBe(false);
            wrapper.unmount();
        });

        it('blocks submitting a partially filled required PIN', async () => {
            const {
                wrapper,
                form,
                hidden,
                onSubmit,
            } = mountInForm({
                modelValue: ['1', '2'],
                required: true,
                requireComplete: true,
            });

            await flushPromises();

            expect(hidden.value).toBe('12');
            expect(hidden.validity.valid).toBe(false);
            expect(form.checkValidity()).toBe(false);

            form.requestSubmit();
            expect(onSubmit).not.toHaveBeenCalled();

            wrapper.unmount();
            await nextTick();
        });

        it('submits once every cell is filled', async () => {
            const {
                wrapper,
                form,
                hidden,
                onSubmit,
            } = mountInForm({
                modelValue: ['1', '2', '3', '4'],
                required: true,
                requireComplete: true,
            });

            await flushPromises();

            expect(hidden.validity.valid).toBe(true);

            form.requestSubmit();
            expect(onSubmit).toHaveBeenCalledTimes(1);

            wrapper.unmount();
            await nextTick();
        });

        it('keeps the default: a partial required PIN still submits without requireComplete', async () => {
            const {
                wrapper,
                form,
                onSubmit,
            } = mountInForm({
                modelValue: ['1', '2'],
                required: true,
            });

            await flushPromises();

            form.requestSubmit();
            expect(onSubmit).toHaveBeenCalledTimes(1);

            wrapper.unmount();
            await nextTick();
        });
    });
});

describe('VCFormSlider', () => {
    it('should render with one thumb for scalar modelValue', () => {
        const wrapper = mount(VCFormSlider, {
            props: {
                modelValue: 50,
                min: 0,
                max: 100,
            },
            global: { plugins: [themePlugin] },
        });
        const thumbs = wrapper.findAll('[role="slider"]');

        expect(thumbs).toHaveLength(1);
    });

    it('should render with two thumbs for [a, b] modelValue', () => {
        const wrapper = mount(VCFormSlider, {
            props: {
                modelValue: [20, 80],
                min: 0,
                max: 100,
            },
            global: { plugins: [themePlugin] },
        });
        const thumbs = wrapper.findAll('[role="slider"]');

        expect(thumbs).toHaveLength(2);
    });
});

describe('VCFormNumber', () => {
    it('should render input + decrement + increment by default', () => {
        const wrapper = mount(VCFormNumber, {
            props: { modelValue: 5 },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('input').exists()).toBe(true);

        const buttons = wrapper.findAll('button');

        expect(buttons).toHaveLength(2);
    });

    it('should hide steppers when steppers=false', () => {
        const wrapper = mount(VCFormNumber, {
            props: { modelValue: 5, steppers: false },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.find('input').exists()).toBe(true);
        expect(wrapper.findAll('button')).toHaveLength(0);
    });
});

describe('VCFormTags', () => {
    it('should render initial tags + an input cell', () => {
        const wrapper = mount(VCFormTags, {
            props: { modelValue: ['vue', 'reka'] },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.text()).toContain('vue');
        expect(wrapper.text()).toContain('reka');
        expect(wrapper.find('input').exists()).toBe(true);
    });
});

describe('VCValidationGroup', () => {
    it('should render validation messages', () => {
        const wrapper = mount(VCValidationGroup, {
            props: { messages: { required: 'This field is required' } },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.text()).toContain('This field is required');
    });

    it('should render array-style messages', () => {
        const wrapper = mount(VCValidationGroup, {
            props: { messages: [{ key: 'min', value: 'Too short' }] },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.text()).toContain('Too short');
    });

    it('should render nothing when messages is empty', () => {
        const wrapper = mount(VCValidationGroup, {
            props: { messages: {} },
            global: { plugins: [themePlugin] },
        });

        expect(wrapper.text()).toBe('');
    });

    it('should colour each message via the severity variant', () => {
        // The `:severity` prop is folded into `themeVariant.severity`
        // by `useThemeProps`. With a theme that declares matching
        // `severity` variants on `validationGroup.item`, each rendered
        // message picks up the matching colour — so warning messages
        // turn amber instead of inheriting the base 'red' colour that
        // was applied unconditionally before.
        const preset = {
            elements: {
                validationGroup: {
                    classes: { item: 'msg-base' },
                    variants: {
                        severity: {
                            error: { item: 'msg-error' },
                            warning: { item: 'msg-warning' },
                            success: { item: 'msg-success' },
                        },
                    },
                },
            },
        };
        const buildPlugin = () => ({
            install: (app: any) => {
                installThemeManager(app, { themes: [preset] });
                installDefaultsManager(app);
            },
        });
        const warningWrapper = mount(VCValidationGroup, {
            props: {
                severity: 'warning',
                messages: [{ key: 'p', value: 'pending' }],
            },
            global: { plugins: [buildPlugin()] },
        });
        const item = warningWrapper.find('div');

        expect(item.classes()).toContain('msg-warning');
        expect(item.classes()).not.toContain('msg-error');

        const errorWrapper = mount(VCValidationGroup, {
            props: {
                severity: 'error',
                messages: [{ key: 'f', value: 'failed' }],
            },
            global: { plugins: [buildPlugin()] },
        });

        expect(errorWrapper.find('div').classes()).toContain('msg-error');
    });
});
