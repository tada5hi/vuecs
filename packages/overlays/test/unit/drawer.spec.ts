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
import { mount } from '@vue/test-utils';
import vuecsOverlays, { VCDrawer } from '../../src';

function buildApp(props: Record<string, unknown> = {}, pluginOptions: Record<string, unknown> = {}) {
    const open = ref(false);
    const updates: boolean[] = [];

    const App = defineComponent({
        setup() {
            return () => h(VCDrawer, {
                open: open.value,
                title: 'Filters',
                ...props,
                'onUpdate:open': (v: boolean) => {
                    updates.push(v);
                    open.value = v;
                },
            }, {
                trigger: ({ open: openDrawer }: { open: () => void }) => h(
                    'button',
                    { 'data-testid': 'trigger', onClick: openDrawer },
                    'Open',
                ),
                default: () => h('p', { 'data-testid': 'body' }, 'Body'),
            });
        },
    });

    const wrapper = mount(App, {
        global: { plugins: [[vuecsOverlays, pluginOptions]] },
        attachTo: document.body,
    });

    return {
        wrapper, 
        open, 
        updates, 
    };
}

const dialog = () => document.body.querySelector('[role="dialog"]') as HTMLElement | null;

async function settle() {
    await nextTick();
    await nextTick();
}

describe('<VCDrawer>', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('renders nothing while closed', async () => {
        buildApp();
        await nextTick();

        expect(dialog()).toBeNull();
        expect(document.body.querySelector('[data-testid="trigger"]')).not.toBeNull();
    });

    it('opens from the trigger slot and labels the dialog with the title', async () => {
        const { updates } = buildApp();

        (document.body.querySelector('[data-testid="trigger"]') as HTMLElement).click();
        await settle();

        const el = dialog();

        expect(el).not.toBeNull();
        expect(updates).toEqual([true]);

        const titleId = el!.getAttribute('aria-labelledby');

        expect(titleId).toBeTruthy();
        expect(document.getElementById(titleId!)?.textContent).toBe('Filters');
        expect(document.body.querySelector('[data-testid="body"]')).not.toBeNull();
    });

    it('closes on Escape and emits update:open false', async () => {
        const { open, updates } = buildApp();

        open.value = true;
        await settle();

        dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await settle();

        expect(updates).toContain(false);
        expect(open.value).toBe(false);
    });

    it('closes on the close button', async () => {
        const { open } = buildApp();

        open.value = true;
        await settle();

        const close = document.body.querySelector('.vc-drawer-close') as HTMLElement;

        expect(close.getAttribute('aria-label')).toBe('Close');
        close.click();
        await settle();

        expect(open.value).toBe(false);
    });

    it('returns focus to the trigger when it closes', async () => {
        const { open } = buildApp();

        await nextTick();

        const trigger = document.body.querySelector('[data-testid="trigger"]') as HTMLElement;

        trigger.focus();
        open.value = true;
        await settle();
        expect(document.activeElement).not.toBe(trigger);

        open.value = false;
        await new Promise((resolve) => {
            setTimeout(resolve, 20); 
        });
        await nextTick();

        expect(document.activeElement).toBe(trigger);
    });

    it('places the content on its side', async () => {
        const { open } = buildApp({ side: 'left' });

        open.value = true;
        await settle();

        expect(dialog()!.getAttribute('data-side')).toBe('left');
    });

    it('defaults to the right side', async () => {
        const { open } = buildApp();

        open.value = true;
        await settle();

        expect(dialog()!.getAttribute('data-side')).toBe('right');
    });

    it('reads closeLabel from the defaults', async () => {
        const { open } = buildApp({}, { defaults: { drawer: { closeLabel: 'Schliessen' } } });

        open.value = true;
        await settle();

        expect(document.body.querySelector('.vc-drawer-close')!.getAttribute('aria-label')).toBe('Schliessen');
    });

    it('prefers the closeLabel prop over the defaults', async () => {
        const { open } = buildApp({ closeLabel: 'Dismiss' });

        open.value = true;
        await settle();

        expect(document.body.querySelector('.vc-drawer-close')!.getAttribute('aria-label')).toBe('Dismiss');
    });
});
