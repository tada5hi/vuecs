import { assertType, test } from 'vitest';
import type { Translations } from '@vuecs/core';
// Loads the `@vuecs/core` Translations augmentation from the built declarations.
import type {} from '../../dist';

test('Config translations are keyed and typed by reka-ui messages', () => {
    assertType<Translations>({
        numberFieldIncrement: 'Erhöhen',
        paginationPage: ({ page }) => `Seite ${page}`,
    });

    // @ts-expect-error -- misspelled key
    assertType<Translations>({ numberFieldIncremnt: 'Erhöhen' });

    // @ts-expect-error -- wrong message params
    assertType<Translations>({ paginationPage: ({ index }: { index: string }) => index });
});
