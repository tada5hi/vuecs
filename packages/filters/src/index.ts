import type { App, Component, Plugin } from 'vue';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import type { Options } from './types';
import {
    VCFilterChoice,
    VCFilterField,
    VCFilterLayout,
    VCFilterPanel,
    VCFilterSearch,
    VCFilterSelect,
} from './components';

import '../assets/index.css';
import './vue';

export * from './components';
export * from './constants';
export { joinFilterValues, splitFilterValues } from './helpers';
export * from './state';
export * from './store';
export * from './types';

export function install(app: App, options: Options = {}): void {
    installThemeManager(app, options);
    installDefaultsManager(app, options);

    app.component('VCFilterChoice', VCFilterChoice as Component);
    app.component('VCFilterField', VCFilterField as Component);
    app.component('VCFilterLayout', VCFilterLayout as Component);
    app.component('VCFilterPanel', VCFilterPanel as Component);
    app.component('VCFilterSearch', VCFilterSearch as Component);
    app.component('VCFilterSelect', VCFilterSelect as Component);
}

export default { install } satisfies Plugin<[Options?]>;
