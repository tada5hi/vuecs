import { defineTranslationsProvider } from '@vuecs/core';
import { ConfigProvider, injectConfigProviderContext } from 'reka-ui';
import type { Translations as RekaTranslations } from 'reka-ui';

/** Feeds `Config['translations']` to the Reka parts rendered inside it (internal). */
export const TranslationsProvider = defineTranslationsProvider({
    provider: ConfigProvider,
    inject: injectConfigProviderContext,
});

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface Translations extends Partial<RekaTranslations> {}
}
