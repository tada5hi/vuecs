import type { InjectionKey } from 'vue';

/**
 * Registers a listener for the enclosing panel's reset; returns its disposer.
 */
export const FILTER_PANEL_RESET_KEY: InjectionKey<(listener: () => void) => () => void> = Symbol('VCFilterPanelReset');
