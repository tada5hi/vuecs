import { expectTypeOf, test } from 'vitest';
import type VCTreeItemTrigger from '../../dist/components/TreeItemTrigger.vue';
import type { TreeItemTriggerSlotProps } from '../../dist';

// Drift guard for #1837. A slot map declared with optional keys reaches
// `SlotsType` as `Props | undefined`, so destructuring the slot props in a
// template fails vue-tsc. Keys must stay required (consumers can still omit
// any slot).

type SlotProps<
    C extends abstract new (...args: any) => any,
    K extends keyof InstanceType<C>['$slots'],
> = Parameters<NonNullable<InstanceType<C>['$slots'][K]>>[0];

test('VCTreeItemTrigger slot props are not possibly undefined', () => {
    expectTypeOf<SlotProps<typeof VCTreeItemTrigger, 'default'>>().toEqualTypeOf<TreeItemTriggerSlotProps>();
});
