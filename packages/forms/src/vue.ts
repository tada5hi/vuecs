import type {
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

declare module 'vue' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public name and declaration merging.
    export interface GlobalComponents {
        VCFormCheckbox: typeof VCFormCheckbox,
        VCFormCheckboxGroup: typeof VCFormCheckboxGroup,
        VCFormDateRange: typeof VCFormDateRange,
        VCFormGroup: typeof VCFormGroup,
        VCFormInput: typeof VCFormInput,
        VCFormNumber: typeof VCFormNumber,
        VCFormPin: typeof VCFormPin,
        VCFormRadio: typeof VCFormRadio,
        VCFormRadioGroup: typeof VCFormRadioGroup,
        VCFormSection: typeof VCFormSection,
        VCFormSelect: typeof VCFormSelect,
        VCFormSelectSearch: typeof VCFormSelectSearch,
        VCFormSlider: typeof VCFormSlider,
        VCFormSwitch: typeof VCFormSwitch,
        VCFormSwitchRow: typeof VCFormSwitchRow,
        VCFormTags: typeof VCFormTags,
        VCFormTextarea: typeof VCFormTextarea,
    }
}
