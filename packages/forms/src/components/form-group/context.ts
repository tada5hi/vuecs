import type { FormGroupContext, FormGroupControlAttrs, FormGroupLabelledAttrs } from './types';
import type { ThemeClasses, UseComponentThemeProps } from '@vuecs/core';
import type { InjectionKey } from 'vue';
import { inject, provide } from 'vue';


const FORM_GROUP_CONTEXT_KEY: InjectionKey<FormGroupContext> = Symbol('vcFormGroupContext');

export function provideFormGroupContext(ctx: FormGroupContext): void {
    provide(FORM_GROUP_CONTEXT_KEY, ctx);
}

export function useFormGroupContext(): FormGroupContext | null {
    return inject(FORM_GROUP_CONTEXT_KEY, null);
}

/**
 * Wrap a form-input component's props so that any inherited severity
 * from the surrounding `<VCFormGroup>` flows into `themeVariant.severity`
 * — lighting up the theme's `severity` variant on the input without
 * the consumer wiring it per-instance.
 *
 * Per-instance values win: if the caller's `themeVariant` already has
 * a `severity` key (even one set to `undefined`), the inherited value
 * is ignored. Outside a `<VCFormGroup>` the helper is a pass-through.
 *
 * Pass directly to `useComponentTheme(name, useFormInputThemeProps(props), defaults)`.
 */
export function useFormInputThemeProps<T extends ThemeClasses>(
    props: UseComponentThemeProps<T>,
): UseComponentThemeProps<T> {
    const ctx = useFormGroupContext();

    return {
        get themeClass() {
            return props.themeClass;
        },
        get themeVariant() {
            const own = props.themeVariant;

            // Per-instance severity wins. Skip inheritance entirely when
            // the consumer already set the key — even to an explicit
            // `undefined`, which is the documented "force pristine"
            // escape hatch.
            if (own && 'severity' in own) {
                return own;
            }

            const inherited = ctx?.severity();

            if (inherited === undefined) {
                return own;
            }

            return { ...(own ?? {}), severity: inherited };
        },
    };
}

/**
 * Join id lists (`aria-describedby` / `aria-labelledby` values) into one
 * space-separated string, dropping empty and duplicate entries.
 * `undefined` when nothing remains.
 */
export function mergeIdRefs(...values: unknown[]): string | undefined {
    const ids: string[] = [];

    for (const value of values) {
        if (typeof value !== 'string') {
            continue;
        }

        for (const id of value.split(/\s+/)) {
            if (id && !ids.includes(id)) {
                ids.push(id);
            }
        }
    }

    return ids.length > 0 ? ids.join(' ') : undefined;
}

/**
 * Wire a single-field control to the surrounding `<VCFormGroup>`: the
 * returned getter yields the `id` the group's `<label for>` points at and
 * an `aria-describedby` naming the group's hint and validation messages.
 *
 * Pass the control's own attrs (and, for a control with an `id` prop,
 * that prop as `ownId`). A caller-given id wins over the group id; a
 * caller-given `aria-describedby` comes first, the group's ids follow.
 * Spread the result AFTER the caller attrs in `mergeProps` — it already
 * folds the caller's `aria-describedby` in.
 *
 * Outside a `<VCFormGroup>` (or inside a radio / checkbox group, which
 * clears the control id for its items) the getter returns the caller's
 * own values unchanged.
 */
export function useFormGroupControlAttrs(): (
    attrs?: Record<string, unknown>,
    ownId?: string,
) => FormGroupControlAttrs {
    const ctx = useFormGroupContext();

    return (attrs, ownId) => {
        const output: FormGroupControlAttrs = {};
        const id = ownId ?? (typeof attrs?.id === 'string' ? attrs.id : undefined) ?? ctx?.controlId?.();

        if (id !== undefined) {
            output.id = id;
        }

        const describedBy = mergeIdRefs(attrs?.['aria-describedby'], ctx?.describedBy?.());

        if (describedBy !== undefined) {
            output['aria-describedby'] = describedBy;
        }

        return output;
    };
}

/**
 * Wire a multi-control group (`<VCFormRadioGroup>`, `<VCFormCheckboxGroup>`)
 * to the surrounding `<VCFormGroup>`: its root is labelled by the group's
 * label (unless the caller passed its own `aria-labelledby`) and described
 * by the group's hint and validation messages.
 *
 * Also re-provides the form-group context to the group's items with the
 * control id and descriptions cleared, so no item adopts an id they would
 * all share. Severity still flows through.
 *
 * Call in `setup()`; spread the getter's result AFTER the caller attrs.
 */
export function useFormGroupLabelledAttrs(): (attrs?: Record<string, unknown>) => FormGroupLabelledAttrs {
    const ctx = useFormGroupContext();

    if (ctx) {
        provideFormGroupContext({
            severity: () => ctx.severity(),
            controlId: () => undefined,
            labelId: () => undefined,
            describedBy: () => undefined,
        });
    }

    return (attrs = {}) => {
        const output: FormGroupLabelledAttrs = {};
        const labelledBy = mergeIdRefs(attrs['aria-labelledby']) ?? ctx?.labelId?.();

        if (labelledBy !== undefined) {
            output['aria-labelledby'] = labelledBy;
        }

        const describedBy = mergeIdRefs(attrs['aria-describedby'], ctx?.describedBy?.());

        if (describedBy !== undefined) {
            output['aria-describedby'] = describedBy;
        }

        return output;
    };
}
