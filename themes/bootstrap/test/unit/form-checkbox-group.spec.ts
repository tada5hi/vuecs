import { describe, expect, it } from 'vitest';
import { ThemeManager } from '@vuecs/core';
import { formCheckboxGroupThemeDefaults, formCheckboxThemeDefaults } from '@vuecs/forms';
import bootstrapTheme from '../../src';

// The segmented checkbox group mirrors the segmented radio group: a button
// group root and outline buttons that turn `.active` when checked.
describe('formCheckboxGroup', () => {
    it('should resolve the stacked root and the segmented bar separately', () => {
        const manager = new ThemeManager({ themes: [bootstrapTheme()] });
        const resolved = manager.resolve('formCheckboxGroup', formCheckboxGroupThemeDefaults);

        expect(resolved.root).toBe('vc-form-checkbox-group d-flex flex-column gap-2');
        expect(resolved.segmented).toBe('vc-form-checkbox-group btn-group');
    });

    it('should resolve the segment classes with the size variant', () => {
        const manager = new ThemeManager({ themes: [bootstrapTheme()] });

        expect(manager.resolve('formCheckbox', formCheckboxThemeDefaults).segment)
            .toBe('vc-form-checkbox-segment btn btn-outline-primary');
        expect(manager.resolve('formCheckbox', formCheckboxThemeDefaults).segmentActive)
            .toBe('vc-form-checkbox-segment-active active');
        expect(manager.resolve('formCheckbox', formCheckboxThemeDefaults, undefined, { size: 'sm' }).segment)
            .toBe('vc-form-checkbox-segment btn btn-outline-primary btn-sm');
    });
});
