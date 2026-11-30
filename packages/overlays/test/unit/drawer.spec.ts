// @vitest-environment jsdom
import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import {
    defineComponent,
    h,
    ref,
} from 'vue';
import { mount } from '@vue/test-utils';
import vuecsOverlays, { VCDrawer } from '../../src';

type BuildOptions = {
    props?: Record<string, unknown>,
    pluginOptions?: Record<string, unknown>,
    /** `true`: parent applies `update:open`. `false`: parent ignores it. `'uncontrolled'`: no `open` prop. */
    mode?: boolean | 'uncontrolled',
    slots?: Record<string, () => unknown>,
};

function buildApp(options: BuildOptions = {}) {
    const mode = options.mode ?? true;
    const open = ref(false);
    const updates: boolean[] = [];

    const App = defineComponent({
        setup() {
            return () => h(VCDrawer, {
                ...(mode === 'uncontrolled' ? {} : { open: open.value }),
                title: 'Filters',
                ...options.props,
                'onUpdate:open': (v: boolean) => {
                    updates.push(v);

                    if (mode === true) {
                        open.value = v;
                    }
                },
            }, {
                trigger: ({ open: isOpen }: { open: boolean }) => h(
                    'button',
                    { 'data-testid': 'trigger', 'aria-expanded': String(isOpen) },
                    'Open',
                ),
                default: () => h('p', { 'data-testid': 'body' }, 'Body'),
                ...options.slots,
            });
        },
    });

    const wrapper = mount(App, {
        global: { plugins: [[vuecsOverlays, options.pluginOptions ?? {}]] },
        attachTo: document.body,
    });

    return {
        wrapper,
        open,
        updates,
    };
}

const dialog = () => document.body.querySelector('[role="dialog"]') as HTMLElement | null;
const trigger = () => document.body.querySelector('[data-testid="trigger"]') as HTMLElement;
const closeButton = () => document.body.querySelector('.vc-drawer-close') as HTMLElement;

describe('<VCDrawer>', () => {
    afterEach(() => {
        document.body.innerHTML = '';
        vi.restoreAllMocks();
    });

    it('renders nothing while closed', () => {
        buildApp();

        expect(dialog()).toBeNull();
        expect(trigger()).not.toBeNull();
    });

    it('opens from the trigger slot with a single update:open and labels the dialog with the title', async () => {
        const { updates } = buildApp();

        trigger().click();
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        expect(updates).toEqual([true]);

        const titleId = dialog()!.getAttribute('aria-labelledby');

        expect(titleId).toBeTruthy();
        expect(document.getElementById(titleId!)?.textContent).toBe('Filters');
        expect(document.body.querySelector('[data-testid="body"]')).not.toBeNull();
    });

    it('hands the current open state to the trigger slot', async () => {
        buildApp();
        expect(trigger().getAttribute('aria-expanded')).toBe('false');

        trigger().click();
        await vi.waitFor(() => expect(trigger().getAttribute('aria-expanded')).toBe('true'));
    });

    it('closes on Escape and emits update:open false', async () => {
        const { open, updates } = buildApp();

        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await vi.waitFor(() => expect(open.value).toBe(false));

        expect(updates).toEqual([false]);
    });

    it('closes on the close button', async () => {
        const { open } = buildApp();

        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        expect(closeButton().getAttribute('aria-label')).toBe('Close');
        closeButton().click();

        await vi.waitFor(() => expect(open.value).toBe(false));
        await vi.waitFor(() => expect(dialog()).toBeNull());
    });

    it('returns focus to the trigger when it closes', async () => {
        const { open } = buildApp();

        trigger().focus();
        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());
        expect(document.activeElement).not.toBe(trigger());

        open.value = false;
        await vi.waitFor(() => expect(document.activeElement).toBe(trigger()));
    });

    it('stays closed when a controlled parent ignores update:open', async () => {
        const { updates } = buildApp({ mode: false });

        trigger().click();
        await vi.waitFor(() => expect(updates).toEqual([true]));
        await new Promise((resolve) => {
            setTimeout(resolve, 0); 
        });

        expect(dialog()).toBeNull();
    });

    it('opens and closes without an open prop (uncontrolled)', async () => {
        const { updates } = buildApp({ mode: 'uncontrolled' });

        trigger().click();
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        closeButton().click();
        await vi.waitFor(() => expect(dialog()).toBeNull());

        expect(updates).toEqual([true, false]);
    });

    it('opens initially with defaultOpen', async () => {
        buildApp({ mode: 'uncontrolled', props: { defaultOpen: true } });

        await vi.waitFor(() => expect(dialog()).not.toBeNull());
    });

    it('renders inline instead of portaling', async () => {
        const { wrapper, open } = buildApp({ props: { inline: true } });

        open.value = true;

        await vi.waitFor(() => expect(wrapper.find('[role="dialog"]').exists()).toBe(true));
    });

    it('places the content on its side', async () => {
        const { open } = buildApp({ props: { side: 'left' } });

        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        expect(dialog()!.getAttribute('data-side')).toBe('left');
    });

    it('defaults to the right side', async () => {
        const { open } = buildApp();

        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        expect(dialog()!.getAttribute('data-side')).toBe('right');
    });

    it('renders no title element without a title', async () => {
        const { open } = buildApp({ props: { title: undefined } });

        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        expect(document.body.querySelector('.vc-drawer-title')).toBeNull();
    });

    it('wires the description through aria-describedby', async () => {
        const { open } = buildApp({ props: { description: 'Narrow the list' } });

        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        const id = dialog()!.getAttribute('aria-describedby');

        expect(id).toBeTruthy();
        expect(document.getElementById(id!)?.textContent).toBe('Narrow the list');
    });

    it('accepts the description slot', async () => {
        const { open } = buildApp({ slots: { description: () => 'From slot' } });

        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        expect(document.body.querySelector('.vc-drawer-description')!.textContent).toBe('From slot');
    });

    it('does not warn about a missing description', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const { open } = buildApp();

        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        expect(dialog()!.hasAttribute('aria-describedby')).toBe(false);
        expect(warn).not.toHaveBeenCalled();
    });

    it('reads closeLabel from the defaults', async () => {
        const { open } = buildApp({ pluginOptions: { defaults: { drawer: { closeLabel: 'Schliessen' } } } });

        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        expect(closeButton().getAttribute('aria-label')).toBe('Schliessen');
    });

    it('prefers the closeLabel prop over the defaults', async () => {
        const { open } = buildApp({ props: { closeLabel: 'Dismiss' } });

        open.value = true;
        await vi.waitFor(() => expect(dialog()).not.toBeNull());

        expect(closeButton().getAttribute('aria-label')).toBe('Dismiss');
    });
});
