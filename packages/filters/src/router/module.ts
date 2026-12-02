import { computed } from 'vue';
import type { LocationQueryRaw, RouteLocationNormalized, Router } from 'vue-router';
import { START_LOCATION } from 'vue-router';
import type { FilterStore, FilterStorePatch } from '../types';

/** The writes waiting for the next navigation, one batch per router. */
const pendingPatches = new WeakMap<Router, FilterStorePatch>();

/**
 * The query of the navigation this module requested and is still waiting
 * on, with the path it was requested for.
 */
const requestedQueries = new WeakMap<Router, { path: string, query: LocationQueryRaw }>();

/**
 * The navigation to another path in flight on a router, if any. A write
 * flushed then would replace the outgoing route and cancel the navigation
 * the visitor asked for, and it has no reader on the next page anyway, so
 * it is dropped (#1819).
 */
const leavingNavigations = new WeakMap<Router, RouteLocationNormalized>();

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

    router.beforeEach((to, from) => {
        // The initial navigation leaves no page the visitor is on.
        if (from !== START_LOCATION && to.path !== from.path) {
            leavingNavigations.set(router, to);
        } else {
            leavingNavigations.delete(router);
        }
    });

    // Runs for completed, aborted and cancelled navigations alike. Only
    // the navigation that set the mark clears it: a superseded navigation
    // settles (cancelled) while the newer one may still be in flight.
    const settle = (to: RouteLocationNormalized) => {
        if (leavingNavigations.get(router) === to) {
            leavingNavigations.delete(router);
        }
    };

    router.afterEach(settle);
    // An unexpected error (a thrown guard, a rejected lazy component)
    // skips `afterEach` and settles through `onError` instead. Any
    // listener there ends vue-router's own console report of such errors.
    router.onError((_error, to) => settle(to));
}

function flush(router: Router): void {
    const patch = pendingPatches.get(router) ?? {};

    pendingPatches.delete(router);

    if (leavingNavigations.has(router)) {
        return;
    }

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

    const cleanup = () => {
        if (requestedQueries.get(router) === entry) {
            requestedQueries.delete(router);
        }
    };

    router.replace({ query, hash: current.hash }).then(cleanup, cleanup);
}

/**
 * Every writer of a page's query goes through here, so writes made in one
 * tick become one navigation and a write made while a navigation is
 * pending builds on it: two independent `router.replace` calls each spread
 * the query they read, and the second drops the first one's key.
 */
function writeRouteQuery(router: Router, patch: FilterStorePatch): void {
    if (leavingNavigations.has(router)) {
        return;
    }

    let pending = pendingPatches.get(router);

    if (!pending) {
        pending = {};
        pendingPatches.set(router, pending);
        queueMicrotask(() => flush(router));
    }

    Object.assign(pending, patch);
}

/**
 * A filter store held in the route query. Stores created for one router
 * share one write batch.
 */
export function createRouteFilterStore(router: Router): FilterStore {
    trackNavigation(router);

    const values = computed<Record<string, string>>(() => {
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
