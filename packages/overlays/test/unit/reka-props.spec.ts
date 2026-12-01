// @vitest-environment jsdom
import {
    afterEach,
    describe,
    expect,
    it,
} from 'vitest';
import {
    defineComponent,
    h,
    nextTick,
    ref,
} from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { PopoverContent, ToastProvider } from 'reka-ui';
import vuecsOverlays, {
    VCPopover,
    VCPopoverContent,
    VCPopoverTrigger,
    VCToastProvider,
} from '../../src';

function buildPopover(open: ReturnType<typeof ref<boolean>>, rootProps: Record<string, unknown>, contentProps: Record<string, unknown> = {}) {
    return mount(defineComponent({
        setup() {
            return () => h(VCPopover, {
                ...rootProps,
                open: open.value,
                'onUpdate:open': (v: boolean) => {
                    open.value = v;
                },
            }, {
                default: () => [
                    h(VCPopoverTrigger, null, () => 'Open'),
                    h(VCPopoverContent, {
                        inline: true,
                        'data-testid': 'content',
                        ...contentProps,
                    }, () => 'Body'),
                ],
            });
        },
    }), {
        global: { plugins: [[vuecsOverlays, {}]] },
        attachTo: document.body,
    });
}

describe('forwarded reka-ui overlay props', () => {
    afterEach(async () => {
        await nextTick();
        document.body.innerHTML = '';
    });

    it('unmounts popover content on close by default', async () => {
        const open = ref(true);
        const wrapper = buildPopover(open, {});

        await flushPromises();
        expect(document.querySelector('[data-testid="content"]')).not.toBeNull();

        open.value = false;
        await flushPromises();
        expect(document.querySelector('[data-testid="content"]')).toBeNull();
        wrapper.unmount();
    });

    it('keeps popover content mounted on close with unmountOnHide=false', async () => {
        const open = ref(true);
        const wrapper = buildPopover(open, { unmountOnHide: false });

        await flushPromises();

        open.value = false;
        await flushPromises();
        expect(document.querySelector('[data-testid="content"]')).not.toBeNull();
        wrapper.unmount();
    });

    it('forwards fallbackAxisSideDirection to the Reka content', async () => {
        const open = ref(true);
        const wrapper = buildPopover(open, {}, { fallbackAxisSideDirection: 'start' });

        await flushPromises();
        expect(wrapper.findComponent(PopoverContent).props('fallbackAxisSideDirection')).toBe('start');
        wrapper.unmount();
    });

    it('leaves the toast label to the toastLabel translation unless set', () => {
        const unset = mount(VCToastProvider, { global: { plugins: [[vuecsOverlays, {}]] } });

        expect(unset.findComponent(ToastProvider).props('label')).toBeUndefined();

        const set = mount(VCToastProvider, {
            props: { label: 'Hinweis' },
            global: { plugins: [[vuecsOverlays, {}]] },
        });

        expect(set.findComponent(ToastProvider).props('label')).toBe('Hinweis');
    });

    it('forwards a toast label added after mount', async () => {
        const extra = ref<Record<string, unknown>>({});
        const wrapper = mount(defineComponent({
            setup() {
                return () => h(VCToastProvider, extra.value);
            },
        }), { global: { plugins: [[vuecsOverlays, {}]] } });

        expect(wrapper.findComponent(ToastProvider).props('label')).toBeUndefined();

        extra.value = { label: 'Hinweis' };
        await nextTick();
        expect(wrapper.findComponent(ToastProvider).props('label')).toBe('Hinweis');
    });

    it('forwards the toast pause switches to Reka', () => {
        const wrapper = mount(VCToastProvider, {
            props: { disableHoverPause: true, disableWindowBlurPause: true },
            global: { plugins: [[vuecsOverlays, {}]] },
        });
        const provider = wrapper.findComponent(ToastProvider);

        expect(provider.props('disableHoverPause')).toBe(true);
        expect(provider.props('disableWindowBlurPause')).toBe(true);
    });
});
