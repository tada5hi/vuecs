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

// Stand-in for reka-ui's ConfigProvider: records the props it was given.
const CONTEXT: InjectionKey<TranslationsProviderContext> = Symbol('ctx');

const FakeProvider = defineComponent({
    props: {
        dir: { type: String, default: 'ltr' },
        nonce: { type: String, default: undefined },
        translations: { type: Object, default: undefined },
    },
    setup(props, { slots }) {
        return () => h('section', {
            'data-dir': props.dir,
            'data-nonce': props.nonce ?? '',
            'data-translations': JSON.stringify(props.translations ?? null),
        }, slots.default?.());
    },
});

const TranslationsProvider = defineTranslationsProvider({
    provider: FakeProvider,
    inject: () => inject(CONTEXT, null),
});

let mounts = 0;

const Child = defineComponent({
    setup() {
        onMounted(() => {
            mounts++;
        });

        return () => h('p', { id: 'child' }, 'x');
    },
});

function mountWith(translations: Ref<Translations | undefined>, outer?: TranslationsProviderContext) {
    const Outer = defineComponent({
        setup(_, { slots }) {
            if (outer) {
                provide(CONTEXT, outer);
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
    it('renders the child as-is while no translations are configured', () => {
        const wrapper = mountWith(ref(undefined));

        expect(wrapper.find('section').exists()).toBe(false);
        // The single child stays the provider's root element (`$el`).
        expect(wrapper.findComponent(TranslationsProvider).element.tagName).toBe('P');
    });

    it('wraps the child in the provider with the configured translations', () => {
        const wrapper = mountWith(ref({ numberFieldIncrement: 'Erhöhen' }));
        const section = wrapper.find('section');

        expect(section.exists()).toBe(true);
        expect(JSON.parse(section.attributes('data-translations')!)).toEqual({ numberFieldIncrement: 'Erhöhen' });
        expect(section.find('#child').exists()).toBe(true);
    });

    it('passes the outer provider context through instead of resetting it', () => {
        const wrapper = mountWith(
            ref({ numberFieldIncrement: 'Erhöhen' }),
            { dir: ref('rtl'), nonce: ref('abc') },
        );
        const section = wrapper.find('section');

        expect(section.attributes('data-dir')).toBe('rtl');
        expect(section.attributes('data-nonce')).toBe('abc');
    });

    it('keeps the provider (no remount) when translations are swapped or cleared', async () => {
        const translations = ref<Translations | undefined>({});
        const wrapper = mountWith(translations);

        expect(wrapper.find('section').exists()).toBe(true);

        translations.value = { numberFieldIncrement: 'Erhöhen' };
        await nextTick();
        translations.value = undefined;
        await nextTick();

        expect(wrapper.find('section').exists()).toBe(true);
        expect(wrapper.find('section').attributes('data-translations')).toBe('null');
        expect(mounts).toBe(1);
    });
});
