import { describe, expect, it } from 'vitest';
import { ThemeManager } from '@vuecs/core';
import { formCheckboxGroupThemeDefaults, formCheckboxThemeDefaults } from '@vuecs/forms';
import bulmaTheme from '../../src';

// The segmented checkbox group mirrors the segmented radio group: an
// addons button bar and buttons that turn primary + selected when checked.
describe('formCheckboxGroup', () => {
    it('should resolve the stacked root and the segmented bar separately', () => {
        const manager = new ThemeManager({ themes: [bulmaTheme()] });
        const resolved = manager.resolve('formCheckboxGroup', formCheckboxGroupThemeDefaults);

        expect(resolved.root).toBe('vc-form-checkbox-group is-flex is-flex-direction-column');
        expect(resolved.segmented).toBe('vc-form-checkbox-group buttons has-addons');
    });

    it('should resolve the segment classes with the size variant', () => {
        const manager = new ThemeManager({ themes: [bulmaTheme()] });

        expect(manager.resolve('formCheckbox', formCheckboxThemeDefaults).segment)
            .toBe('vc-form-checkbox-segment button');
        expect(manager.resolve('formCheckbox', formCheckboxThemeDefaults).segmentActive)
            .toBe('vc-form-checkbox-segment-active is-primary is-selected');
        expect(manager.resolve('formCheckbox', formCheckboxThemeDefaults, undefined, { size: 'sm' }).segment)
            .toBe('vc-form-checkbox-segment button is-small');
    });
});
