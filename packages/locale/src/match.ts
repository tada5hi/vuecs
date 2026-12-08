/**
 * Primary language subtag of a BCP-47 tag, lower-cased
 * (`'de-AT'` → `'de'`, `'zh_Hant_TW'` → `'zh'`).
 */
function primarySubtag(tag: string): string {
    const [primary = ''] = tag.split(/[-_]/);

    return primary.toLowerCase();
}

/**
 * Match an ordered list of preferred locale tags against the locales an
 * app supports. Returns the matching **supported** entry (spelled as
 * declared there), or `undefined` when no preference matches.
 *
 * Preferences are walked in order; the first one that matches wins. For
 * each preference:
 *
 * 1. a case-insensitive exact match against a supported entry wins
 *    (`'de-at'` → `'de-AT'`);
 * 2. otherwise the first supported entry with the same primary language
 *    subtag wins (`'de-AT'` → `'de'`, `'de'` → `'de-DE'`).
 *
 * Pure — `bindLocale()` uses it for its `supported` option; it is also
 * usable on its own (e.g. against a parsed `Accept-Language` list).
 */
export function matchLocale(
    preferred: readonly string[],
    supported: readonly string[],
): string | undefined {
    for (const tag of preferred) {
        if (!tag) {
            continue;
        }

        const lower = tag.toLowerCase();
        const exact = supported.find((entry) => entry.toLowerCase() === lower);

        if (exact) {
            return exact;
        }

        const primary = primarySubtag(tag);
        const partial = supported.find((entry) => primarySubtag(entry) === primary);

        if (partial) {
            return partial;
        }
    }

    return undefined;
}
