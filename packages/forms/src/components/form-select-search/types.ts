import type { FormOption } from '../../types/types';

export type FormSelectSearchSelectedSlotProps = {
    items: FormOption[];
    toggle: (option: FormOption) => void;
};

export type FormSelectSearchEntrySlotProps = {
    entry: FormOption;
    active: boolean;
};

export type FormSelectSearchBusySlotProps = {
    /** Resolved `busy` theme class. */
    class: string;
};

export type FormSelectSearchDefaults = {
    /** Text of the busy indicator. */
    busyContent: string;
    /** Label of the `clearable` ("unset") entry. */
    clearLabel: string;
};
