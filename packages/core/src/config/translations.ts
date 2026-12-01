import { defineComponent, reactive } from 'vue';
import type { SetupContext } from 'vue';
import { useConfig } from './composable';
import type { TranslationsProviderOptions } from './types';

type ProviderSetup = (props: Record<string, unknown>, ctx: SetupContext) => unknown;

/**
 * Defines a component that feeds `Config['translations']` to a headless
 * library's config provider. Each component package that wraps reka-ui
 * defines one (`defineTranslationsProvider({ provider: ConfigProvider,
 * inject: injectConfigProviderContext })`) and renders it around the Reka
 * root whose parts render built-in text.
 *
 * It runs the provider's `setup()` (which provides the context) but renders
 * its own single child directly instead of the provider's template, which
 * wraps the slot in a Fragment. The wrapped component therefore keeps an
 * element root, so `$el`, `v-show` and `<Transition>` keep working, and the
 * tree never changes shape when translations come and go.
 *
 * A nested reka-ui `ConfigProvider` resets `dir`, `locale`, `nonce`, … to
 * its own defaults instead of inheriting them, so the outer context's values
 * are passed through (falling back to the same values reka-ui uses with no
 * provider). Translation keys left out fall back to the outer provider, then
 * to the library's built-in text.
 */
export function defineTranslationsProvider(options: TranslationsProviderOptions) {
    const { setup } = options.provider as { setup?: ProviderSetup };

    if (typeof setup !== 'function') {
        throw new TypeError('defineTranslationsProvider: `provider` must be a component with a setup() function.');
    }

    return defineComponent({
        name: 'VCTranslationsProvider',
        setup(_props, ctx) {
            const translations = useConfig('translations');
            const outer = options.inject(null);

            // Getters keep every value reactive: the provider's setup reads
            // them through `toRefs` / a getter.
            const providerProps = reactive({
                get dir() {
                    return outer?.dir?.value ?? 'ltr';
                },
                get locale() {
                    return outer?.locale?.value ?? 'en';
                },
                get scrollBody() {
                    return outer?.scrollBody?.value ?? true;
                },
                get nonce() {
                    return outer?.nonce?.value;
                },
                get teleportTo() {
                    return outer?.teleportTo?.value;
                },
                useId: outer?.useId,
                get translations() {
                    return translations.value;
                },
            });

            setup(providerProps, ctx);

            return () => {
                const children = ctx.slots.default?.();

                // A single child stays the component's root element.
                return children && children.length === 1 ? children[0] : children;
            };
        },
    });
}
