import { expectTypeOf, test } from 'vitest';
import type VCFilterField from '../../dist/components/filter-field/FilterField.vue';
import type VCFilterLayout from '../../dist/components/filter-layout/FilterLayout.vue';
import type VCFilterPanel from '../../dist/components/filter-panel/FilterPanel.vue';
import type { FilterFieldDefaultSlotProps, FilterLayoutToggleSlotProps } from '../../dist';

// Drift guard for #1837. A slot map declared with optional keys reaches
// `SlotsType` as `Props | undefined`, so destructuring the slot props in a
// template fails vue-tsc. Keys must stay required (consumers can still omit
// any slot).

type SlotProps<
    C extends abstract new (...args: any) => any,
    K extends keyof InstanceType<C>['$slots'],
> = Parameters<NonNullable<InstanceType<C>['$slots'][K]>>[0];

test('VCFilterField slot props are not possibly undefined', () => {
    expectTypeOf<SlotProps<typeof VCFilterField, 'default'>>().toEqualTypeOf<FilterFieldDefaultSlotProps>();
});

test('VCFilterLayout slot props are not possibly undefined', () => {
    expectTypeOf<SlotProps<typeof VCFilterLayout, 'default'>>().toEqualTypeOf<Record<string, never>>();
    expectTypeOf<SlotProps<typeof VCFilterLayout, 'filters'>>().toEqualTypeOf<Record<string, never>>();
    expectTypeOf<SlotProps<typeof VCFilterLayout, 'toggle'>>().toEqualTypeOf<FilterLayoutToggleSlotProps>();
});

test('VCFilterPanel slot props are not possibly undefined', () => {
    expectTypeOf<SlotProps<typeof VCFilterPanel, 'default'>>().toEqualTypeOf<Record<string, never>>();
});
