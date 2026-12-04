import { computed } from 'vue';
import type { LocationQueryRaw, RouteLocationNormalized, Router } from 'vue-router';
import { START_LOCATION } from 'vue-router';
import type { FilterStore, FilterStorePatch } from '../types';

type Batch = {
    patch: FilterStorePatch,
    promise: Promise<void>,
    resolve: () => void,
};

/** The writes waiting for the next navigation, one batch per router. */
const pendingBatches = new WeakMap<Router, Batch>();

/**
 * The resolvers of the batches flushed but not yet settled, in flush order.
 * A navigation that settles settles every batch up to its own: a later
 * batch builds on the earlier ones' query.
 */
const settlingBatches = new WeakMap<Router, Array<() => void>>();

/**
 * The query of the navigation this module requested and is still waiting
 * on, with the path it was requested for.
 */
const requestedQueries = new WeakMap<Router, { path: string, query: LocationQueryRaw }>();

/**
 * The navigations to another path in flight on a router. A write flushed
 * then would replace the outgoing route and cancel the navigation the
 * visitor asked for, and it has no reader on the next page anyway, so it
 * is dropped (#1819). One entry per navigation: a superseded navigation can
 * pass the guards after a newer one and settle before it.
 */
const leavingNavigations = new WeakMap<Router, Set<RouteLocationNormalized>>();

function isLeaving(router: Router): boolean {
    return (leavingNavigations.get(router)?.size ?? 0) > 0;
}

/** Routers whose navigation guards are registered, once per router. */
const trackedRouters = new WeakSet<Router>();

/**
 * Marks a navigation as leaving from its `beforeEach` turn on. Guards run
 * in registration order, so an async `beforeEach` registered before the
 * first store delays the mark until it resolves; the lazy loading of the
 * next page's components runs after every `beforeEach` and is covered.
 */
function trackNavigation(router: Router): void {
    if (trackedRouters.has(router)) {
        return;
    }

    trackedRouters.add(router);

    const entries = new Set<RouteLocationNormalized>();

    leavingNavigations.set(router, entries);

    router.beforeEach((to, from) => {
        // The initial navigation leaves no page the visitor is on.
        if (from !== START_LOCATION && to.path !== from.path) {
            entries.add(to);
        }
    });

    // A failed navigation (aborted, cancelled, redirected back to the
    // current page) clears its own entry. A redirect settles under the
    // redirect target; `redirectedFrom` names the navigation that started
    // it.
    const settle = (to: RouteLocationNormalized) => {
        entries.delete(to);

        if (to.redirectedFrom) {
            entries.delete(to.redirectedFrom as RouteLocationNormalized);
        }
    };

    router.afterEach((to, _from, failure) => {
        // A navigation only completes when no newer one is pending, so
        // every other entry belongs to a superseded navigation.
        if (!failure) {
            entries.clear();

            return;
        }

        settle(to);
    });
    // An unexpected error (a thrown guard, a rejected lazy component)
    // skips `afterEach` and settles through `onError` instead. Any
    // listener there ends vue-router's own console report of such errors.
    router.onError((_error, to) => settle(to));
}

function flush(router: Router): void {
    const batch = pendingBatches.get(router);

    pendingBatches.delete(router);

    if (!batch) {
        return;
    }

    if (isLeaving(router)) {
        batch.resolve();

        return;
    }

    const { patch } = batch;

    // Build on the query still on its way, not on the current route: the
    // route only changes once a navigation passed its guards, and a write
    // made in between would otherwise drop the earlier write's keys. Only
    // for the same path: a pending write for a page the visitor has left
    // since must not leak its keys into the page they are on.
    const current = router.currentRoute.value;
    const requested = requestedQueries.get(router);
    const query: LocationQueryRaw = { ...(requested && requested.path === current.path ? requested.query : current.query) };

    for (const [key, value] of Object.entries(patch)) {
        if (value) {
            query[key] = value;
        } else {
            delete query[key];
        }
    }

    const entry = { path: current.path, query };

    requestedQueries.set(router, entry);

    let waiting = settlingBatches.get(router);

    if (!waiting) {
        waiting = [];
        settlingBatches.set(router, waiting);
    }

    waiting.push(batch.resolve);

    const settle = () => {
        // A newer write's navigation was requested since: it carries these
        // keys too, however this one ended (cancelled, aborted, failed),
        // and settles this batch once the route reflects them.
        if (requestedQueries.get(router) !== entry) {
            return;
        }

        requestedQueries.delete(router);

        // Done, or the write is lost (aborted, redirected, failed): settle
        // this batch and every earlier one still waiting.
        const index = waiting.indexOf(batch.resolve);

        for (const resolve of waiting.splice(0, index + 1)) {
            resolve();
        }
    };

    let navigation: Promise<unknown>;

    try {
        navigation = router.replace({ query, hash: current.hash });
    } catch {
        // `replace` resolves the location before it returns a promise, so a
        // value it cannot encode (a lone surrogate) throws here. The write
        // is lost: settle this batch alone, and hand the newest request back
        // to the earlier navigation still on its way, which settles the
        // batches before this one once the route reflects them.
        if (requested) {
            requestedQueries.set(router, requested);
        } else {
            requestedQueries.delete(router);
        }

        waiting.splice(waiting.indexOf(batch.resolve), 1);
        batch.resolve();

        return;
    }

    navigation.then(settle, settle);
}

/**
 * Every writer of a page's query goes through here, so writes made in one
 * tick become one navigation and a write made while a navigation is
 * pending builds on it: two independent `router.replace` calls each spread
 * the query they read, and the second drops the first one's key.
 *
 * Resolves once the route reflects the write, or once the write is lost
 * (dropped while leaving the page, an aborted, redirected or failed
 * navigation). Never rejects.
 */
function writeRouteQuery(router: Router, patch: FilterStorePatch): Promise<void> {
    // An empty patch changes nothing: it joins no batch and starts no navigation.
    if (isLeaving(router) || Object.keys(patch).length === 0) {
        return Promise.resolve();
    }

    let batch = pendingBatches.get(router);

    if (!batch) {
        let resolve: () => void = () => {};
        // Not `Promise.withResolvers`: that raises the browser floor to
        // Baseline 2024 (Safari 17.4) for a one-line convenience.
        // eslint-disable-next-line unicorn/prefer-promise-with-resolvers
        const promise = new Promise<void>((done) => {
            resolve = done;
        });

        batch = {
            patch: Object.create(null),
            promise,
            resolve,
        };
        pendingBatches.set(router, batch);
        queueMicrotask(() => flush(router));
    }

    Object.assign(batch.patch, patch);

    return batch.promise;
}

/**
 * A filter store held in the route query. Stores created for one router
 * share one write batch. `set` resolves once the route reflects the write,
 * or once the write is lost; it never rejects.
 */
export function createRouteFilterStore(router: Router): FilterStore {
    trackNavigation(router);

    const values = computed<Readonly<Record<string, string>>>(() => {
        const record: Record<string, string> = Object.create(null);

        for (const [key, value] of Object.entries(router.currentRoute.value.query)) {
            if (typeof value === 'string' && value !== '') {
                record[key] = value;
            }
        }

        return record;
    });

    return {
        values,
        set: (patch) => writeRouteQuery(router, patch),
    };
}
