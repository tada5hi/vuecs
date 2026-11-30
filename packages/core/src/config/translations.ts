import { defineComponent, h } from 'vue';
import { useConfig } from './composable';
import type { TranslationsProviderOptions } from './types';

/**
 * Defines a component that feeds `Config['translations']` to a headless
 * library's config provider. Each component package that wraps reka-ui
 * defines one (`defineTranslationsProvider({ provider: ConfigProvider,
 * inject: injectConfigProviderContext })`) and renders it around the Reka
 * root whose parts render built-in text.
 *
 * While no translations are configured it renders its slot unchanged, so
 * components behave exactly as before. Once some are, it wraps the slot in
 * `provider` with those translations. A nested reka-ui `ConfigProvider`
 * resets `dir`, `locale`, `nonce`, … to its own defaults instead of
 * inheriting them, so the outer context's values are passed through.
 * Translation keys left out still fall back to the outer provider, then to
 * the library's built-in text.
 */
export function defineTranslationsProvider(options: TranslationsProviderOptions) {
    return defineComponent({
        name: 'VCTranslationsProvider',
        setup(_props, { slots }) {
            const translations = useConfig('translations');
            const outer = options.inject(null);

            // Sticky: once this instance has rendered the provider it keeps
            // it, even when `translations` later becomes undefined (the
            // provider then falls back to the outer / built-in text). Only
            // the structure must not flip — a different root vnode type
            // would remount the whole Reka subtree and drop its state.
            let active = false;

            return () => {
                const children = slots.default?.();
                const { value } = translations;

                if (value) {
                    active = true;
                }

                if (!active) {
                    // A single child stays the component's root element (`$el`).
                    return children && children.length === 1 ? children[0] : children;
                }

                const inherited: Record<string, unknown> = {};

                if (outer) {
                    const {
                        dir,
                        locale,
                        scrollBody,
                        nonce,
                        teleportTo,
                        useId,
                    } = outer;

                    inherited.dir = dir?.value;
                    inherited.locale = locale?.value;
                    inherited.scrollBody = scrollBody?.value;
                    inherited.nonce = nonce?.value;
                    inherited.teleportTo = teleportTo?.value;
                    inherited.useId = useId;
                }

                return h(options.provider, { ...inherited, translations: value }, { default: () => children });
            };
        },
    });
}
