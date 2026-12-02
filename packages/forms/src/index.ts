import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import type { App, Plugin } from 'vue';

import '../assets/form-checkbox.css';
import '../assets/form-checkbox-group.css';
import '../assets/form-date-range.css';
import '../assets/form-input.css';
import '../assets/form-number.css';
import '../assets/form-pin.css';
import '../assets/form-radio.css';
import '../assets/form-section.css';
import '../assets/form-select.css';
import '../assets/form-select-search.css';
import '../assets/form-slider.css';
import '../assets/form-switch.css';
import '../assets/form-tags.css';
import './translations';
import './vue';

import {
    VCFormCheckbox,
    VCFormCheckboxGroup,
    VCFormDateRange,
    VCFormGroup,
    VCFormInput,
    VCFormNumber,
    VCFormPin,
    VCFormRadio,
    VCFormRadioGroup,
    VCFormSection,
    VCFormSelect,
    VCFormSelectSearch,
    VCFormSlider,
    VCFormSwitch,
    VCFormSwitchRow,
    VCFormTags,
    VCFormTextarea,
} from './components';
import type { Options } from './types';

export * from './components';
export * from './composables';
export * from './types';
export * from './utils/date-range';

export function install(instance: App, options: Options = {}): void {
    installThemeManager(instance, options);
    installDefaultsManager(instance, options);

    Object.entries({
        VCFormCheckbox,
        VCFormCheckboxGroup,
        VCFormDateRange,
        VCFormGroup,
        VCFormInput,
        VCFormNumber,
        VCFormPin,
        VCFormRadio,
        VCFormRadioGroup,
        VCFormSection,
        VCFormSelect,
        VCFormSelectSearch,
        VCFormSlider,
        VCFormSwitch,
        VCFormSwitchRow,
        VCFormTags,
        VCFormTextarea,
    }).forEach(([componentName, component]) => {
        instance.component(componentName, component);
    });
}

export default { install } satisfies Plugin<[Options?]>;
