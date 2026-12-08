import { assertType, expectTypeOf, test } from 'vitest';
import type { ComponentDefaults } from '@vuecs/core';
import type {
    FormSectionProps,
    FormSwitchRowProps,
    VCFormSection,
    VCFormSelectSearch,
    VCFormSwitchRow,
} from '../../dist';

type SelectSearchProps = InstanceType<typeof VCFormSelectSearch>['$props'];

test('VCFormSelectSearch types the update:search listener and remote props', () => {
    expectTypeOf<SelectSearchProps['onUpdate:search']>()
        .toEqualTypeOf<((term: string) => any) | undefined>();

    assertType<SelectSearchProps['remote']>(true);
    assertType<SelectSearchProps['searchDebounce']>(300);
    assertType<SelectSearchProps['busy']>(false);

    // @ts-expect-error searchDebounce is a number
    assertType<SelectSearchProps['searchDebounce']>('300');
});

test('VCFormSection constrains layout / columns', () => {
    assertType<FormSectionProps>({
        title: 'General',
        layout: 'stacked',
        columns: 1,
    });

    // @ts-expect-error unknown layout
    assertType<FormSectionProps>({ title: 'General', layout: 'grid' });

    // @ts-expect-error only 1 or 2 columns
    assertType<FormSectionProps>({ title: 'General', columns: 3 });

    expectTypeOf<InstanceType<typeof VCFormSection>['$props']['columns']>().not.toBeAny();
});

test('formSection / formSelectSearch defaults are declared on ComponentDefaults', () => {
    assertType<ComponentDefaults>({
        formSection: { layout: 'stacked', columns: 1 },
        formSelectSearch: { busyContent: 'Lädt...' },
    });

    // @ts-expect-error unknown layout in app defaults
    assertType<ComponentDefaults>({ formSection: { layout: 'grid' } });
});

test('VCFormSwitchRow types v-model as boolean', () => {
    assertType<FormSwitchRowProps>({
        label: 'Active',
        modelValue: true,
        hint: 'Hint',
    });

    // `label` is optional: the `#label` slot alone may name the switch (#1866).
    assertType<FormSwitchRowProps>({ modelValue: true });

    expectTypeOf<InstanceType<typeof VCFormSwitchRow>['$props']['onUpdate:modelValue']>()
        .toEqualTypeOf<((value: boolean) => any) | undefined>();
});
