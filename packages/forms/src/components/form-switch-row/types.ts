export type FormSwitchRowThemeClasses = {
    row: string;
    label: string;
    hint: string;
};

export type FormSwitchRowLabelSlotProps = {
    /** Id of the switch the label names. */
    for: string;
};

export type FormSwitchRowHintSlotProps = {
    /** Id of the hint element (the switch's `aria-describedby`). */
    id: string;
};

export type FormSwitchRowSlots = {
    /** Replaces the `label` text inside the `<label>`. */
    label: FormSwitchRowLabelSlotProps;
    /** Replaces the `hint` text inside the hint element. */
    hint: FormSwitchRowHintSlotProps;
};
