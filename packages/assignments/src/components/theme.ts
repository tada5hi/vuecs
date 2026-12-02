import type { ComponentThemeDefinition } from '@vuecs/core';
import type { AssignDialogThemeClasses, AssignmentsThemeClasses } from '../types';

export const assignmentsThemeDefaults: ComponentThemeDefinition<AssignmentsThemeClasses> = {
    classes: {
        actions: 'vc-assignments-actions',
        rowActions: 'vc-assignments-row-actions',
    },
};

export const assignDialogThemeDefaults: ComponentThemeDefinition<AssignDialogThemeClasses> = {
    classes: {
        content: 'vc-assign-dialog',
        card: 'vc-assign-dialog-card',
        control: 'vc-assign-dialog-control',
    },
};
