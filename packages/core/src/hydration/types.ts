/**
 * Hands values resolved during a server render to the browser, so a
 * component's first render there matches the server's markup.
 *
 * Provide one on both sides (`@vuecs/nuxt` does) with
 * `provideHydrationStore()`: components only wait for async data on the
 * server when a store can carry the result over.
 */
export type HydrationStore = {
    /**
     * The value stored under `key`, or `undefined`. The server renders what
     * this returns after `set`, so a value the transport changes (e.g. a
     * dropped function) is the same on both sides.
     */
    get: (key: string) => unknown;
    /** Store a value during the server render. Throws when it cannot be serialized. */
    set: (key: string, value: unknown) => void;
};
