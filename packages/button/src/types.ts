import type { CoreOptions } from '@vuecs/core';

import type { buttonProps } from './props';
import type { ExtractPublicPropTypes } from 'vue';

export type Options = CoreOptions;

export type ButtonColor = 'primary' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
export type ButtonVariant = 'solid' | 'soft' | 'outline' | 'ghost' | 'link';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export type ButtonThemeClasses = {
    root: string;
    leading: string;
    trailing: string;
    label: string;
};

export type ButtonSlotProps = {
    loading: boolean;
    disabled: boolean;
};

export type ButtonLoadingSlotProps = {
    /** The resolved loading label (`loadingLabel` prop or `button.loadingLabel` default). */
    label: string;
};

export type ButtonDefaults = {
    /** Visually hidden text announced next to the spinner while loading. */
    loadingLabel: string;
};

export type ButtonProps = ExtractPublicPropTypes<typeof buttonProps>;
