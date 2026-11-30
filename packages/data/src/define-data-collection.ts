import { createCollectionMutations, isObject } from '@vuecs/core';
import {
    computed,
    ref,
    shallowRef,
    toRaw,
} from 'vue';
import type { Ref } from 'vue';
import {
    assignInPlace,
    createAsyncSourceCore,
    createLoadController,
    createMetaBag,
    mergePatch,
} from './core';
import type {
    DataBufferedMutationOptions,
    DataCollection,
    DataCollectionDefinition,
    DataCollectionInsertPosition,
    DataCollectionLoadResult,
    DataCollectionSnapshot,
    DataLoadOutcome,
    DataSourceMetaInput,
} from './types';
import { DataLoadStatus } from './constants';

/**
 * Loader-backed collection state container. Structural superset of
 * `@vuecs/list`'s `ListState & ListMutators`, so it binds directly to
 * `<VCList :state>`.
 *
 * Rows are NOT deep-reactive by default (the data ref is a `shallowRef`) —
 * replace a row via `update()` rather than mutating its fields in place, or
 * opt into `deep: true`.
 */
export function defineDataCollection<
    T,
    Meta extends object = Record<string, unknown>,
    Input = unknown,
>(options: DataCollectionDefinition<T, Meta, Input>) : DataCollection<T, Meta, Input> {
    const core = createAsyncSourceCore();
    const bag = createMetaBag<Meta>(options.initialMeta);
    const deep = !!options.deep;

    // `shallowRef` by default: every mutation flow below replaces the array
    // wholesale, so deep reactivity buys nothing and costs plenty — a proxy
    // per row and loader row identity broken
    // (`data[0] !== theRowTheLoaderReturned`). `deep: true` opts into exactly
    // that trade. Every read that feeds the mutation kernel or `dehydrate()`
    // goes through `raw()`, so the array the kernel sees — and every array
    // written back — holds raw rows, never proxies.
    const dataRef = (deep ?
        ref(options.initialData ?? []) :
        shallowRef(options.initialData ?? [])) as Ref<T[]>;
    const totalRef = ref<number | undefined>(undefined);

    const raw = () : T[] => toRaw(dataRef.value);
    // Deep mode stores raw rows (Vue unwraps on write anyway), so an incoming
    // proxy is unwrapped to compare against them. Shallow mode stores exactly
    // what it is handed — a reactive row passed in stays reactive.
    const ingest = (item: T) : T => (deep ? toRaw(item) : item);

    let hydrated = false;

    if (options.hydrate) {
        const snapshot = typeof options.hydrate === 'function' ?
            options.hydrate() :
            options.hydrate;

        if (snapshot) {
            dataRef.value = [...snapshot.data];
            totalRef.value = snapshot.total;
            // The snapshot is authoritative — REPLACE the bag rather than
            // merging onto `initialMeta`, so keys the snapshot dropped
            // don't survive rehydration. The updater form does exactly that.
            bag.applyInput(() => ({ ...snapshot.meta }));
            hydrated = true;
        }
    }

    const data = computed(() => dataRef.value);
    const total = computed(() => (
        typeof totalRef.value === 'number' ? totalRef.value : dataRef.value.length
    ));
    const isEmpty = computed(() => !core.loading.value && total.value === 0);

    const mutations = createCollectionMutations<T>({
        itemId: options.itemId,
        itemKey: options.itemKey,
        flags: {
            mergeOnUpdated: options.mergeOnUpdated,
            dedupCreated: options.dedupCreated,
            filterDeleted: options.filterDeleted,
        },
        // Incoming-first, so `mergePatch`'s left priority makes the incoming
        // item win on conflicting keys — the correct semantic for a
        // loader-owned container (a realtime update must actually update).
        // Arrays REPLACE rather than concatenate, and a key the incoming item
        // sets to `undefined` is skipped (pass `null` to clear) — see
        // `mergePatch`. NB: deliberately differs from defineList's shipped
        // adapter (existing-first), which is preserved untouched in Task 2.
        // `toRaw` unwraps a reactive row (`source.update(rows.value[0])` off a
        // deep ref): the merger deep-clones its inputs and `structuredClone`
        // throws on a Proxy. `toRaw` of a plain object is that same object.
        merge: (target, source) => mergePatch({}, toRaw(source), toRaw(target)),
    });

    // `loadMore()`: a returned row already held replaces it in place (offset
    // pagination shifts when rows are inserted between two requests, so a
    // page can repeat a row); every other row is appended in order.
    // Keyed lookup, so a long infinite-scroll list doesn't pay a scan per
    // appended row; a row without an identity is always appended.
    const appendRows = (current: T[], incoming: T[]) : T[] => {
        const next = current.slice();
        const positions = new Map<string | number, number>();

        next.forEach((row, index) => {
            const key = mutations.getItemKey(row);

            if (typeof key !== 'undefined') {
                positions.set(key, index);
            }
        });

        for (const row of incoming) {
            const key = mutations.getItemKey(row);
            const index = typeof key === 'undefined' ? undefined : positions.get(key);

            if (typeof index === 'number') {
                next[index] = row;
            } else {
                if (typeof key !== 'undefined') {
                    positions.set(key, next.length);
                }

                next.push(row);
            }
        }

        return next;
    };

    const controller = createLoadController<Meta, Input, DataCollectionLoadResult<T, Meta>>({
        core,
        bag,
        fetch: (meta, input) => options.load(meta, input),
        apply: (result, _input, append) => {
            dataRef.value = append ?
                appendRows(raw(), result.data) :
                result.data;

            if (typeof result.total === 'number') {
                totalRef.value = result.total;
            }

            // An appended page's meta patch-back describes that page (e.g.
            // its offset), not the query `meta` keeps — see the controller.
            if (!append) {
                bag.patch(result.meta);
            }
        },
    });

    const { load } = controller;

    const adjustTotal = (delta: number) => {
        if (typeof totalRef.value === 'number') {
            totalRef.value += delta;
        }
    };

    const accepts = (item: T) => !options.accept || options.accept(item, bag.meta);

    // `undefined` = the row belongs on another page (`insertPosition: null`).
    const resolveIndex = (item: T, length: number) : number | undefined => {
        const resolved : DataCollectionInsertPosition | undefined = typeof options.insertPosition === 'function' ?
            options.insertPosition(item, bag.meta) :
            options.insertPosition;

        if (resolved === null) {
            return undefined;
        }

        if (resolved === 'start') {
            return 0;
        }

        if (typeof resolved === 'number') {
            return Math.min(Math.max(0, Math.trunc(resolved)), length);
        }

        return length;
    };

    const resolveCapacity = () : number | undefined => (
        typeof options.capacity === 'function' ?
            options.capacity(bag.meta) :
            options.capacity
    );

    // Insert at the resolved position, then honour `capacity`: an overflow
    // drops ONE tail row, and a row whose own index lies past the cap — or
    // that `insertPosition` placed on another page — is not held at all. The cap never shrinks the list below what is already held
    // — `loadMore()` may have grown it past a page-size cap. Either way the
    // row exists server-side, so `total` counts it; the call is `applied`
    // when rows or `total` changed.
    const create = (item: T, opts?: DataBufferedMutationOptions) => controller.enqueueOrApply(() => {
        const current = raw();
        const incoming = ingest(item);

        // `indexOf` is the kernel's identity lookup, not Array#indexOf — the
        // rule's autofix would call a non-existent `includes`.
        // eslint-disable-next-line unicorn/prefer-includes
        const held = mutations.indexOf(current, incoming) !== -1;

        if (!accepts(incoming) || (mutations.flags.dedupCreated && held)) {
            return false;
        }

        const index = resolveIndex(incoming, current.length);
        const capacity = resolveCapacity();
        const limit = typeof capacity === 'number' ? Math.max(capacity, current.length) : undefined;
        const totalKnown = typeof totalRef.value === 'number';

        adjustTotal(1);

        if (typeof index === 'undefined' || (typeof limit === 'number' && index >= limit)) {
            return totalKnown;
        }

        const next = [...current.slice(0, index), incoming, ...current.slice(index)];

        if (typeof limit === 'number' && next.length > limit) {
            next.pop();
        }

        dataRef.value = next;

        return true;
    }, opts);

    const update = (item: T, opts?: DataBufferedMutationOptions) => controller.enqueueOrApply(() => {
        const current = raw();
        const incoming = ingest(item);
        const next = mutations.applyUpdate(current, incoming);

        if (next === current) {
            return false;
        }

        const index = mutations.indexOf(current, incoming);

        // The row no longer belongs to the result set (e.g. its status left
        // the active filter) — drop it rather than show a stale match.
        if (!accepts(next[index] as T)) {
            dataRef.value = [...current.slice(0, index), ...current.slice(index + 1)];
            adjustTotal(-1);

            return true;
        }

        if (deep) {
            // Keys onto the held row — it keeps its identity (and proxy).
            // Primitive rows have no keys to assign, so they still replace.
            const held = dataRef.value[index];

            if (isObject(held) && isObject(next[index])) {
                assignInPlace(held, next[index] as Record<string, any>);

                return true;
            }
        }

        dataRef.value = next;

        return true;
    }, opts);

    // Derive the total delta from the array lengths rather than hardcoding
    // ±1. A reference-inequality check alone is NOT proof that a row moved:
    // `applyDelete` under default flags returns a FRESH same-length array
    // when the item isn't present (it falls back to a `filter` by reference),
    // so a realtime "deleted" event for an off-page row would otherwise
    // decrement `total` with nothing actually removed — corruption that
    // accumulates over a session. The same length check decides `noop`.
    const del = (item: T, opts?: DataBufferedMutationOptions) => controller.enqueueOrApply(() => {
        const current = raw();
        const next = mutations.applyDelete(current, ingest(item));

        if (next === current) {
            return false;
        }

        const delta = next.length - current.length;

        if (delta === 0) {
            return false;
        }

        dataRef.value = next;
        adjustTotal(delta);

        return true;
    }, opts);

    if (options.autoLoad ?? true) {
        if (!hydrated) {
            core.scheduleAutoLoad(() => load());
        }
    }

    return {
        data,
        busy: core.busy,
        loading: core.loading,
        total,
        meta: bag.meta,
        isEmpty,
        error: core.error,
        findIndex: (item) => mutations.indexOf(raw(), ingest(item)),
        getItemKey: mutations.getItemKey,
        flags: mutations.flags,
        applyCreate: mutations.applyCreate,
        applyUpdate: mutations.applyUpdate,
        applyDelete: mutations.applyDelete,
        create,
        update,
        delete: del,
        // Wrapped so the controller's internal `append` flag stays private.
        load: (next?: DataSourceMetaInput<Meta>, input?: Input) => load(next, input),
        refresh: (input?: Input) => load(undefined, input),
        loadMore: (next?: DataSourceMetaInput<Meta>, input?: Input) : Promise<DataLoadOutcome> => {
            const active = controller.active();

            // This call's page was never requested — report it as not
            // applied once the running load settles, so the caller retries.
            if (active) {
                return active.promise.then(() => ({ status: DataLoadStatus.SUPERSEDED }));
            }

            return load(next, input, true);
        },
        mutate: core.mutate,
        dehydrate: () : DataCollectionSnapshot<T, Meta> => ({
            data: [...raw()],
            total: totalRef.value,
            meta: bag.snapshot(),
        }),
    };
}
