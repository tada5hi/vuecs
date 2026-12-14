import type { ValidationSeverity } from '../constants';

/**
 * Context shared from `<VCFormGroup>` to its descendant form-input
 * children (`<VCFormInput>`, `<VCFormTextarea>`, `<VCFormSelect>`, …)
 * so the resolved validation severity propagates down without the
 * consumer wiring `:theme-variant="{ severity }"` on every input.
 *
 * Children read the context and fold the inherited severity into
 * their own `themeVariant`, lighting up each theme's `severity` variant
 * (red border for `error`, amber for `warning`, green for `success`
 * once themes declare it). Per-instance values on a child still win —
 * pass `:theme-variant="{ severity: 'error' }"` to override the
 * inherited one, or `:theme-variant="{ severity: undefined }"` to
 * explicitly opt out of inheritance for a single input.
 *
 * Optional — children render with their default border when mounted
 * outside `<VCFormGroup>` (ad-hoc usage, unit tests, custom layouts).
 *
 * Nested `<VCFormGroup>`s: the inner provider wins, so an input
 * mounted inside two stacked groups sees the inner group's severity.
 *
 * The severity getter is a function (not a plain value) so reads track
 * Vue's reactive deps: when the parent's `:validation` bundle updates,
 * descendants re-render automatically through `useComponentTheme`'s
 * computed wrapper.
 */
export type FormGroupContext = {
    severity: () => `${ValidationSeverity}` | 'success' | undefined;
    /**
     * Id the group's label points at (`<label for>`). A single-field
     * control adopts it when the caller gave the control no id of its own.
     * `undefined` inside a multi-control group (`<VCFormRadioGroup>`,
     * `<VCFormCheckboxGroup>`), whose items must not share one id.
     *
     * Optional so a third-party provider that only shares `severity`
     * keeps type-checking.
     */
    controlId?: () => string | undefined;
    /** Id of the rendered group label; `undefined` when no label renders. */
    labelId?: () => string | undefined;
    /**
     * Space-separated ids of the rendered hint and validation messages,
     * for the control's `aria-describedby`; `undefined` when neither renders.
     */
    describedBy?: () => string | undefined;
};

/** `id` + `aria-describedby` a single-field control takes from its `<VCFormGroup>`. */
export type FormGroupControlAttrs = {
    id?: string;
    'aria-describedby'?: string;
};

/** `aria-labelledby` + `aria-describedby` a multi-control group's root takes from its `<VCFormGroup>`. */
export type FormGroupLabelledAttrs = {
    'aria-labelledby'?: string;
    'aria-describedby'?: string;
};
