import { describe, expect, it } from 'vitest';
import tailwindTheme from '../../src';

type SizeVariant = { root?: string; trigger?: string };

// The trigger, a leaf's spacer and the guide rails are siblings, so they only
// share the size when it is set on their common ancestor (#1883).
describe('treeItem size variants', () => {
    const { treeItem } = tailwindTheme().elements as unknown as {
        treeItem: { variants: { size: Record<string, SizeVariant> } };
    };

    it.each(['xs', 'sm', 'lg'])('sets the trigger size of `%s` on the row root', (size) => {
        const variant = treeItem.variants.size[size];

        expect(variant.root).toContain('--vc-tree-trigger-size');
        expect(variant.trigger ?? '').not.toContain('--vc-tree-trigger-size');
    });
});
