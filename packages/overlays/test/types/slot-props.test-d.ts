import { expectTypeOf, test } from 'vitest';
import type VCDrawer from '../../dist/components/drawer/Drawer.vue';
import type { DrawerTriggerSlotProps } from '../../dist';

// Drift guard for #1837. A slot map declared with optional keys reaches
// `SlotsType` as `Props | undefined`, so destructuring the slot props in a
// template fails vue-tsc. Keys must stay required (consumers can still omit
// any slot).

type SlotProps<
    C extends abstract new (...args: any) => any,
    K extends keyof InstanceType<C>['$slots'],
> = Parameters<NonNullable<InstanceType<C>['$slots'][K]>>[0];

test('VCDrawer slot props are not possibly undefined', () => {
    expectTypeOf<SlotProps<typeof VCDrawer, 'default'>>().toEqualTypeOf<Record<string, never>>();
    expectTypeOf<SlotProps<typeof VCDrawer, 'trigger'>>().toEqualTypeOf<DrawerTriggerSlotProps>();
    expectTypeOf<SlotProps<typeof VCDrawer, 'title'>>().toEqualTypeOf<Record<string, never>>();
    expectTypeOf<SlotProps<typeof VCDrawer, 'description'>>().toEqualTypeOf<Record<string, never>>();
    expectTypeOf<SlotProps<typeof VCDrawer, 'footer'>>().toEqualTypeOf<Record<string, never>>();
});
