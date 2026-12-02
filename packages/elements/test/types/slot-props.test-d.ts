import { expectTypeOf, test } from 'vitest';
import type VCAlert from '../../dist/components/alert/Alert.vue';
import type VCEmptyState from '../../dist/components/empty-state/EmptyState.vue';
import type VCStatCard from '../../dist/components/stat-card/StatCard.vue';
import type {
    AlertIconSlotProps,
    EmptyStateActionSlotProps,
    EmptyStateIconSlotProps,
    StatCardLabelSlotProps,
    StatCardSubtitleSlotProps,
    StatCardValueSlotProps,
} from '../../dist';

// Drift guard for #1837. A slot map declared with optional keys
// (`value?: StatCardValueSlotProps`) reaches `SlotsType` as
// `StatCardValueSlotProps | undefined`, so `<template #value="{ value }">`
// fails vue-tsc. Keys must stay required (consumers can still omit any slot).

type SlotProps<
    C extends abstract new (...args: any) => any,
    K extends keyof InstanceType<C>['$slots'],
> = Parameters<NonNullable<InstanceType<C>['$slots'][K]>>[0];

test('VCStatCard slot props are not possibly undefined', () => {
    expectTypeOf<SlotProps<typeof VCStatCard, 'label'>>().toEqualTypeOf<StatCardLabelSlotProps>();
    expectTypeOf<SlotProps<typeof VCStatCard, 'value'>>().toEqualTypeOf<StatCardValueSlotProps>();
    expectTypeOf<SlotProps<typeof VCStatCard, 'subtitle'>>().toEqualTypeOf<StatCardSubtitleSlotProps>();
    expectTypeOf<SlotProps<typeof VCStatCard, 'timestamp'>>().toEqualTypeOf<Record<string, never>>();
});

test('VCEmptyState slot props are not possibly undefined', () => {
    expectTypeOf<SlotProps<typeof VCEmptyState, 'default'>>().toEqualTypeOf<Record<string, never>>();
    expectTypeOf<SlotProps<typeof VCEmptyState, 'icon'>>().toEqualTypeOf<EmptyStateIconSlotProps>();
    expectTypeOf<SlotProps<typeof VCEmptyState, 'title'>>().toEqualTypeOf<Record<string, never>>();
    expectTypeOf<SlotProps<typeof VCEmptyState, 'action'>>().toEqualTypeOf<EmptyStateActionSlotProps>();
});

test('VCAlert slot props are not possibly undefined', () => {
    expectTypeOf<SlotProps<typeof VCAlert, 'default'>>().toEqualTypeOf<Record<string, never>>();
    expectTypeOf<SlotProps<typeof VCAlert, 'icon'>>().toEqualTypeOf<AlertIconSlotProps>();
    expectTypeOf<SlotProps<typeof VCAlert, 'actions'>>().toEqualTypeOf<Record<string, never>>();
});
