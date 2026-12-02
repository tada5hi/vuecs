/** Where a `<VCFormSection>` puts its heading: beside the fields when wide, or always above them. */
export type FormSectionLayout = 'aside' | 'stacked';

/** Field columns of a `<VCFormSection>` when there is room. */
export type FormSectionColumns = 1 | 2;

/** Behavioral defaults of `<VCFormSection>` (`app.use(vuecs, { defaults: { formSection } })`). */
export type FormSectionDefaults = {
    layout: FormSectionLayout;
    columns: FormSectionColumns;
};

export type FormSectionThemeClasses = {
    root: string;
    head: string;
    title: string;
    description: string;
    body: string;
};

/** `<VCFormSection>`'s slots. None of them receive slot props. */
export type FormSectionSlots = {
    /** The section's fields. */
    default: Record<string, never>;
    /** Replaces the `title` text inside the heading element. */
    title: Record<string, never>;
    /** Replaces the `description` text. */
    description: Record<string, never>;
};
