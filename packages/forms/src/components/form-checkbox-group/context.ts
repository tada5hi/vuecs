import type { InjectionKey } from 'vue';
import { inject, provide } from 'vue';
import type { FormCheckboxGroupContext } from './types';

const FORM_CHECKBOX_GROUP_CONTEXT_KEY: InjectionKey<FormCheckboxGroupContext> = Symbol('vcFormCheckboxGroupContext');

export function provideFormCheckboxGroupContext(ctx: FormCheckboxGroupContext): void {
    provide(FORM_CHECKBOX_GROUP_CONTEXT_KEY, ctx);
}

/**
 * Read the surrounding `<VCFormCheckboxGroup>` context; `undefined` when the
 * checkbox is mounted outside a group.
 */
export function injectFormCheckboxGroupContext(): FormCheckboxGroupContext | undefined {
    return inject(FORM_CHECKBOX_GROUP_CONTEXT_KEY, undefined);
}
