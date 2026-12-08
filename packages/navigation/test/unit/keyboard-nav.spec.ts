// @vitest-environment jsdom
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import {
    defineComponent,
    h,
    nextTick,
} from 'vue';
import type { App } from 'vue';
import { mount } from '@vue/test-utils';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import { VCNavItems } from '../../src';

async function buildApp() {
    const App = defineComponent({
        setup() {
            return () => h(VCNavItems, {
                data: [
                    { name: 'Home', url: '#home' },
                    { name: 'Foo', url: '#foo' },
                    { name: 'Bar', url: '#bar' },
                ],
                path: '#home',
            });
        },
    });

    return mount(App, {
        global: {
            plugins: [{
                install(app: App) {
                    installThemeManager(app, {});
                    installDefaultsManager(app, {});
                },
            }],
        },
        attachTo: document.body,
    });
}

function getLinks(root: Element): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-vc-collection-item]'));
}

describe('VCNavItems keyboard navigation', () => {
    it('marks every rendered link with data-vc-collection-item', async () => {
        const wrapper = await buildApp();

        await nextTick();
        await nextTick();

        expect(getLinks(wrapper.element).length).toBe(3);
    });

    it('moves focus to the next item on ArrowDown', async () => {
        const wrapper = await buildApp();

        await nextTick();
        await nextTick();

        const links = getLinks(wrapper.element);

        expect(links.length).toBe(3);

        links[0].focus();
        expect(document.activeElement).toBe(links[0]);

        links[0].dispatchEvent(new KeyboardEvent('keydown', {
            key: 'ArrowDown',
            bubbles: true,
            cancelable: true,
        }));
        expect(document.activeElement).toBe(links[1]);
    });

    it('Home / End jump to the first / last item', async () => {
        const wrapper = await buildApp();

        await nextTick();
        await nextTick();

        const links = getLinks(wrapper.element);

        links[1].focus();
        links[1].dispatchEvent(new KeyboardEvent('keydown', {
            key: 'End',
            bubbles: true,
            cancelable: true,
        }));
        expect(document.activeElement).toBe(links[2]);

        links[2].dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Home',
            bubbles: true,
            cancelable: true,
        }));
        expect(document.activeElement).toBe(links[0]);
    });

    it('loops from the last item back to the first on ArrowDown', async () => {
        const wrapper = await buildApp();

        await nextTick();
        await nextTick();

        const links = getLinks(wrapper.element);

        links[2].focus();
        links[2].dispatchEvent(new KeyboardEvent('keydown', {
            key: 'ArrowDown',
            bubbles: true,
            cancelable: true,
        }));
        expect(document.activeElement).toBe(links[0]);
    });
});

/*
 * jsdom 31 drops focus from an element made non-focusable by a style
 * change (display: none on itself or an ancestor), but asynchronously:
 * the "focus fixup" runs in jsdom's rendering-update interval (~16ms,
 * after rAF callbacks), not in a microtask, a single macrotask or a
 * single rAF. `vi.waitFor` polls until it lands.
 *
 * jsdom has no `Element.checkVisibility()`, and the arrow-navigation
 * helper treats every item as visible when that API is missing. This
 * suite installs a minimal stand-in (display: none on self or an
 * ancestor) that models what real browsers report, so the "next
 * navigation skips the hidden item" contract is exercised here; real
 * browser coverage stays the authority for hidden-item filtering.
 */
describe('VCNavItems keyboard navigation after the focused item is hidden', () => {
    const hadCheckVisibility = 'checkVisibility' in Element.prototype;

    beforeEach(() => {
        if (!hadCheckVisibility) {
            Object.defineProperty(Element.prototype, 'checkVisibility', {
                configurable: true,
                writable: true,
                value(this: Element) {
                    const ancestors: Element[] = [this];

                    while (ancestors[0].parentElement) {
                        ancestors.unshift(ancestors[0].parentElement);
                    }

                    return ancestors.every((el) => getComputedStyle(el).display !== 'none');
                },
            });
        }
    });

    afterEach(() => {
        if (!hadCheckVisibility) {
            Reflect.deleteProperty(Element.prototype, 'checkVisibility');
        }
    });

    async function assertFocusLossThenSkip(hide: (link: HTMLElement) => void) {
        const wrapper = await buildApp();

        await nextTick();
        await nextTick();

        const links = getLinks(wrapper.element);

        expect(links.length).toBe(3);

        links[1].focus();
        expect(document.activeElement).toBe(links[1]);

        hide(links[1]);

        await vi.waitFor(() => {
            expect(document.activeElement).not.toBe(links[1]);
        });
        expect(document.activeElement).toBe(document.body);

        // Re-enter the list on a visible item; the next ArrowDown must skip
        // the hidden item and land on the next visible, eligible link.
        links[0].focus();
        expect(document.activeElement).toBe(links[0]);

        links[0].dispatchEvent(new KeyboardEvent('keydown', {
            key: 'ArrowDown',
            bubbles: true,
            cancelable: true,
        }));
        expect(document.activeElement).toBe(links[2]);

        wrapper.unmount();
    }

    it('drops focus from a link hidden with display: none', async () => {
        await assertFocusLossThenSkip((link) => {
            link.style.display = 'none';
        });
    });

    it('drops focus from a link whose ancestor is hidden with display: none', async () => {
        await assertFocusLossThenSkip((link) => {
            const item = link.closest('li');

            expect(item).not.toBeNull();
            item!.style.display = 'none';
        });
    });
});
