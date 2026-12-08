/**
 * Parse an HTTP `Accept-Language` header into its full preference list,
 * most-preferred first.
 *
 * Honors `q=` weights (default `q=1`), keeps header order for equal
 * weights (stable sort) and drops the `*` wildcard, empty entries and
 * tags weighted `q=0` (RFC 9110: "not acceptable"; an unparsable weight
 * counts as `0`). Returns an empty list for a missing
 * header.
 *
 * Pass the result as `bindLocale()`'s `navigatorLanguage` on the server
 * so `'auto'` resolves from the request (see `@vuecs/nuxt`'s locale
 * plugin).
 */
export function parseAcceptLanguage(header?: string | null): string[] {
    if (!header) {
        return [];
    }

    return header
        .split(',')
        .map((part) => {
            const [tag = '', ...params] = part.trim().split(';');
            // RFC 9110: parameter names are case-insensitive (`Q=0.5`).
            const qParam = params.find((p) => p.trimStart().toLowerCase().startsWith('q='));
            const q = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;

            return { tag: tag.trim(), q: Number.isNaN(q) ? 0 : q };
        })
        .filter((entry) => entry.tag.length > 0 && entry.tag !== '*' && entry.q > 0)
        // Stable sort preserves header order for equal weights.
        .sort((a, b) => b.q - a.q)
        .map((entry) => entry.tag);
}
