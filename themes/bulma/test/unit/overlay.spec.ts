import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ThemeManager } from '@vuecs/core';
import { alertDialogThemeDefaults, drawerThemeDefaults, modalThemeDefaults } from '@vuecs/overlays';
import bulmaTheme from '../../src';

const bridge = readFileSync(fileURLToPath(new URL('../../assets/index.css', import.meta.url)), 'utf8');

/** The `z-index` a rule whose selector list names exactly `.<cls>` sets. */
function zIndexOf(cls: string): string | undefined {
    const css = bridge.replace(/\/\*[\s\S]*?\*\//g, '');

    for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
        const names = selectors.split(',').map((sel) => sel.trim());
        const z = body.match(/z-index:\s*([^;]+);/);

        if (z && names.includes(`.${cls}`)) {
            return z[1].trim();
        }
    }

    return undefined;
}

function modalBackgroundRule(): string {
    const match = bridge.match(/(?:^|\n)\.modal-background\s*\{([^}]*)\}/);

    return match ? match[1] : '';
}

// Reka portals the overlay without a surrounding `.modal`, and Bulma
// declares `--bulma-modal-background-background-color` on `.modal` only,
// so a bare `.modal-background` resolved to transparent (#1803).
describe('overlay backdrop', () => {
    it.each([
        ['modal', modalThemeDefaults],
        ['alertDialog', alertDialogThemeDefaults],
        ['drawer', drawerThemeDefaults],
    ] as const)('puts `.modal-background` on the %s overlay', (name, defaults) => {
        const manager = new ThemeManager({ themes: [bulmaTheme()] });
        const overlay = manager.resolve(name, defaults as never).overlay.split(' ');

        expect(overlay).toContain('modal-background');
    });

    it('stacks every backdrop and panel at one z-index, above a `.navbar` (z 30)', () => {
        // One shared level, not backdrop 40 / panel 41: within a level the
        // browser paints in DOM order, and each portal renders its overlay
        // before its content, so a dialog opened from another one (an alert
        // dialog over a modal) dims the first panel at any nesting depth.
        for (const cls of [
            'vc-modal-overlay',
            'vc-modal-content',
            'vc-alert-dialog-overlay',
            'vc-alert-dialog-content',
            'vc-drawer-overlay',
            'vc-drawer-content',
        ]) {
            expect(zIndexOf(cls), cls).toBe('40');
        }

        // Not on `.modal-background` itself: inside a native `.modal` that
        // would paint the backdrop over Bulma's own `.modal-content`.
        expect(modalBackgroundRule()).not.toMatch(/z-index/);
    });

    it('centres the modal and alert-dialog panels', () => {
        // Without this the alert-dialog panel rendered in page flow,
        // below the fold, behind the backdrop.
        const match = bridge.match(/\.vc-modal-content,\s*\.vc-alert-dialog-content\s*\{([^}]*)\}/);

        expect(match).not.toBeNull();
        expect(match![1]).toMatch(/position:\s*fixed/);
        // The individual `translate` property composes with the
        // `vc-overlay-anim` keyframe's `transform`; centring through
        // `transform` was overwritten and the panel slid in off-centre.
        expect(match![1]).toMatch(/(?:^|[;\s])translate:\s*-50%\s+-50%/);
        expect(match![1]).not.toMatch(/transform:/);
    });

    it.each([
        ['modal', modalThemeDefaults],
        ['alertDialog', alertDialogThemeDefaults],
    ] as const)('gives the %s panel a scheme-aware surface, not a fixed white (#1810)', (name, defaults) => {
        const manager = new ThemeManager({ themes: [bulmaTheme()] });
        const content = manager.resolve(name, defaults as never).content.split(' ');

        expect(content).not.toContain('has-background-white');

        const match = bridge.match(/\.vc-modal-content,\s*\.vc-alert-dialog-content\s*\{([^}]*)\}/);

        expect(match![1]).toMatch(/background-color:\s*var\(--bulma-scheme-main\)/);
        expect(match![1]).toMatch(/(?:^|[;\s])color:\s*var\(--bulma-text\)/);
    });

    it('stacks portalled floating content above the panels', () => {
        // Reka's popper wrapper copies the content's z-index; with `auto`
        // a menu or popover opened inside a modal painted behind it.
        // Submenus portal on their own, so they need the level too.
        const match = bridge.match(/((?:\.vc-[a-z-]+-content,\s*)*\.vc-[a-z-]+-content)\s*\{\s*z-index:\s*50;\s*\}/);

        expect(match).not.toBeNull();

        const selectors = match![1].split(/,\s*/);

        expect(selectors.sort()).toEqual([
            '.vc-context-menu-content',
            '.vc-context-menu-sub-content',
            '.vc-dropdown-content',
            '.vc-dropdown-sub-content',
            '.vc-hover-card-content',
            '.vc-popover-content',
            '.vc-tooltip-content',
        ]);
    });

    it('gives a standalone `.modal-background` a colour, with Bulma\'s own variable first', () => {
        const body = modalBackgroundRule();

        expect(body).toMatch(
            /background-color:\s*var\(\s*--bulma-modal-background-background-color,\s*hsla\(var\(--bulma-scheme-h\),\s*var\(--bulma-scheme-s\),\s*var\(--bulma-scheme-invert-l\),\s*0\.86\)\s*\)/,
        );
    });
});
