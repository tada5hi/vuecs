import { expectTypeOf, test } from 'vitest';
import type { NavItemProps, NavItemsProps, NavigationThemeClasses } from '../../dist';

// A package that registers `VCNavItems` and emits declarations has to name
// this type, so it must come from the package root (#1885, TS2883).
test('NavigationThemeClasses is exported from the package root', () => {
    expectTypeOf<NavigationThemeClasses['group']>().toEqualTypeOf<string>();
    expectTypeOf<NonNullable<NonNullable<NavItemsProps['themeClass']>['group']>>().not.toBeAny();
    expectTypeOf<NavItemProps['themeClass']>().toEqualTypeOf<NavItemsProps['themeClass']>();
});
