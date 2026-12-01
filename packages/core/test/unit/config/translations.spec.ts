// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
    defineComponent,
    h,
    inject,
    nextTick,
    onMounted,
    provide,
    ref,
    toRefs,
} from 'vue';
import type { InjectionKey, Ref } from 'vue';
import { mount } from '@vue/test-utils';
import {
    VCConfigProvider,
    defineTranslationsProvider,
} from '../../../src';
import type { Translations, TranslationsProviderContext } from '../../../src';

// Test-local augmentation (reka-wrapping packages extend it with reka-ui's keys).
declare module '../../../src/config/types' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface Translations {
        numberFieldIncrement?: string;
    }
}

type FakeContext = TranslationsProviderContext & { translations: Ref<Translations | undefined> };

// Stand-in for reka-ui's ConfigProvider: its setup() provides a context from its props.
const CONTEXT: InjectionKey<FakeContext> = Symbol('ctx');

const FakeProvider = defineComponent({
    props: {
        dir: { type: String, default: 'ltr' },
        nonce: { type: String, default: undefined },
        translations: { type: Object, default: undefined },
    },
    setup(props) {
        const {
            dir,
            nonce,
            translations,
        } = toRefs(props);

        provide(CONTEXT, {
            dir,
            nonce,
            translations: translations as Ref<Translations | undefined>,
        });

        return () => null;
    },
});

const TranslationsProvider = defineTranslationsProvider({
    provider: FakeProvider,
    inject: () => inject(CONTEXT, null),
});

let mounts = 0;

const Child = defineComponent({
    setup() {
        const ctx = inject(CONTEXT)!;

        onMounted(() => {
            mounts++;
        });

        return () => h('p', {
            'data-dir': ctx.dir!.value,
            'data-nonce': (ctx.nonce!.value as string | undefined) ?? '',
            'data-translations': JSON.stringify(ctx.translations.value ?? null),
        }, 'x');
    },
});

function mountWith(translations: Ref<Translations | undefined>, outer?: TranslationsProviderContext) {
    const Outer = defineComponent({
        setup(_, { slots }) {
            if (outer) {
                provide(CONTEXT, { translations: ref(undefined), ...outer });
            }

            return () => slots.default?.();
        },
    });

    mounts = 0;

    return mount(defineComponent({
        setup() {
            const inner = () => h(TranslationsProvider, null, { default: () => h(Child) });

            return () => h(VCConfigProvider, { config: { translations } }, { default: () => h(Outer, null, { default: inner }) });
        },
    }));
}

describe('defineTranslationsProvider', () => {
    it('provides the configured translations and keeps the child as its element root', () => {
        const wrapper = mountWith(ref({ numberFieldIncrement: 'Erhöhen' }));
        const provider = wrapper.findComponent(TranslationsProvider);

        expect(provider.element.tagName).toBe('P');
        expect(JSON.parse(provider.attributes('data-translations')!)).toEqual({ numberFieldIncrement: 'Erhöhen' });
    });

    it('falls back to the no-provider defaults without an outer context', () => {
        const wrapper = mountWith(ref(undefined));

        expect(wrapper.find('p').attributes('data-dir')).toBe('ltr');
        expect(wrapper.find('p').attributes('data-translations')).toBe('null');
    });

    it('passes the outer provider context through instead of resetting it', async () => {
        const dir = ref('rtl');
        const wrapper = mountWith(ref({ numberFieldIncrement: 'Erhöhen' }), { dir, nonce: ref('abc') });
        const p = () => wrapper.find('p');

        expect(p().attributes('data-dir')).toBe('rtl');
        expect(p().attributes('data-nonce')).toBe('abc');

        dir.value = 'ltr';
        await nextTick();
        expect(p().attributes('data-dir')).toBe('ltr');
    });

    it('follows translation changes without remounting the child', async () => {
        const translations = ref<Translations | undefined>(undefined);
        const wrapper = mountWith(translations);

        translations.value = { numberFieldIncrement: 'Erhöhen' };
        await nextTick();
        expect(JSON.parse(wrapper.find('p').attributes('data-translations')!)).toEqual({ numberFieldIncrement: 'Erhöhen' });

        translations.value = undefined;
        await nextTick();
        expect(wrapper.find('p').attributes('data-translations')).toBe('null');
        expect(mounts).toBe(1);
    });

    it('rejects a provider without setup()', () => {
        expect(() => defineTranslationsProvider({
            provider: { render: () => null },
            inject: () => null,
        })).toThrow(TypeError);
    });
});
