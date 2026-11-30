import type {
    ActiveLoad,
    AsyncSourceCore,
    DataLoadOutcome,
    DataMutationOptions,
    DataMutationSettledStatus,
    DataMutationStatusLiteral,
    DataSourceMetaInput,
    LoadControllerOptions,
} from './types';
import { createMerger } from 'smob';
import {
    computed,
    getCurrentInstance,
    onMounted,
    ref,
    shallowReactive,
    shallowRef,
} from 'vue';

import { DataLoadStatus, DataMutationStatus } from './constants';

/**
 * Patch semantics for `@vuecs/data` — the single merger both the record and
 * the collection container use. Internal: deliberately NOT re-exported from
 * the package barrel.
 *
 * Call it patch-first (`mergePatch({}, patch, current)`) so the patch is the
 * left/higher-priority source. Effective semantics:
 *
 * - **deep merge, patch wins** on conflicting keys (`priority: 'left'`);
 * - **arrays REPLACE** rather than concatenate (`array: false`), so repeated
 *   realtime patches can't grow a list without bound;
 * - **inputs are cloned** (`clone: true`), so the result shares no nested
 *   reference with the caller's patch or with the record it replaced, and the
 *   caller's patch is never mutated in place;
 * - **explicitly-`undefined` patch keys are ignored** — pass `null` to clear,
 *   mirroring the repo-wide "only `undefined` falls through; `null`
 *   deliberately clears" doctrine.
 *
 * The `strategy` below reads oddly on purpose. smob consults it **only for
 * keys the target already owns**, and hands it the *source* (lower-priority)
 * value — so in a patch-first call the patch has already been folded into the
 * accumulator by the time the strategy runs, and an explicitly-`undefined`
 * patch key surfaces as `target[key] === undefined`, not as `value ===
 * undefined`. Writing the source value back and returning the target marks the
 * key handled (a non-`undefined` return means "skip the default merge");
 * returning `undefined` falls through to smob's default behaviour.
 *
 * ## Structured-clone constraint
 *
 * `clone: true` routes both inputs through `structuredClone`, so **the patch
 * and the record must be structured-cloneable**:
 *
 * - **function-valued fields throw** (`DataCloneError`) — they were merely
 *   reference-copied before this merger;
 * - **class instances are flattened** to plain objects; their methods and
 *   prototype are lost. `Date` / `RegExp` / `Map` / `Set` / nested plain
 *   objects and arrays all survive intact;
 * - **top-level reactive proxies are unwrapped with `toRaw` at the call
 *   sites** (a bare `reactive()` object would otherwise throw
 *   `DataCloneError`). A proxy nested *inside* a raw object is not unwrapped
 *   and still throws — hold raw entities in your source of truth;
 * - clone cost is **O(record size) per merge**, paid on every `merge()` /
 *   merged `update()`. Fine for entity-shaped rows; consider batching if a
 *   record is very large and patched at high frequency.
 */
export const mergePatch = createMerger({
    priority: 'left',
    array: false,
    clone: true,
    strategy: (target, key, value) => {
        if (target[key] === undefined) {
            target[key] = value;

            return target;
        }

        return undefined;
    },
});

export function createAsyncSourceCore() : AsyncSourceCore {
    const busyCount = ref(0);
    const busy = computed(() => busyCount.value > 0);
    const error = ref<unknown>(undefined);

    // `token` identifies the newest `run`; `active` is the token of the run
    // that is still executing, if that run started last. `loading` is true
    // only while both agree — so `supersede()` (bumping `token`) turns it off
    // at once, and a superseded run settling never touches it.
    //
    // Both live in ONE shallowRef that is replaced in a single assignment, so
    // starting a run publishes the new token and the active run as one
    // reactive change: `loading` never drops to false during the handover
    // (a `flush: 'sync'` watcher on `isEmpty` could otherwise start a nested
    // load in that window and break latest-wins).
    const state = shallowRef<{ token: number, active: number | undefined }>({ token: 0, active: undefined });
    const loading = computed(() => state.value.active !== undefined && state.value.active === state.value.token);

    const run = async <R>(work: () => Promise<R>, apply: (result: R) => void) : Promise<DataLoadOutcome> => {
        const current = state.value.token + 1;

        state.value = { token: current, active: current };
        busyCount.value += 1;
        error.value = undefined;

        try {
            const result = await work();

            if (current !== state.value.token) {
                return { status: DataLoadStatus.SUPERSEDED };
            }

            apply(result);

            return { status: DataLoadStatus.APPLIED };
        } catch (e) {
            if (current !== state.value.token) {
                return { status: DataLoadStatus.SUPERSEDED };
            }

            error.value = e;

            return { status: DataLoadStatus.FAILED, error: e };
        } finally {
            busyCount.value -= 1;

            if (state.value.active === current) {
                state.value = { token: state.value.token, active: undefined };
            }
        }
    };

    const supersede = () => {
        state.value = { token: state.value.token + 1, active: state.value.active };
    };

    const mutate = async <R>(fn: () => Promise<R>) : Promise<R> => {
        busyCount.value += 1;

        try {
            return await fn();
        } catch (e) {
            error.value = e;

            throw e;
        } finally {
            busyCount.value -= 1;
        }
    };

    const scheduleAutoLoad = (fire: () => Promise<unknown>) => {
        if (getCurrentInstance()) {
            onMounted(() => {
                fire();
            });

            return;
        }

        // `globalThis.process` is the safe lookup in browser
        // ESM builds where `process` isn't a global; raw
        // `process.env.NODE_ENV` would throw ReferenceError.
        if ((globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !== 'production') {
            // eslint-disable-next-line no-console
            console.warn('[vuecs] autoLoad requires a component setup context; call load() manually.');
        }
    };

    return {
        busy,
        loading,
        error,
        run,
        supersede,
        mutate,
        scheduleAutoLoad,
    };
}

/**
 * Reactive meta bag + the two write forms: object = shallow top-level
 * merge; updater fn = wholesale replace (removed keys deleted).
 */
export function createMetaBag<Meta extends object>(initial?: Meta) {
    const meta = shallowReactive({ ...(initial ?? {}) }) as Meta;

    const snapshot = () : Meta => ({ ...meta });

    /**
     * Pure: what `next` turns `base` into, without touching the bag.
     * Object = shallow top-level merge; updater fn = wholesale replace.
     */
    const resolve = (base: Meta, next?: DataSourceMetaInput<Meta>) : Meta => {
        if (!next) {
            return { ...base };
        }

        if (typeof next === 'function') {
            return { ...next({ ...base }) };
        }

        return { ...base, ...next };
    };

    /** Make the bag equal `next` — keys absent from it are deleted. */
    const replace = (next: Meta) => {
        for (const key of Object.keys(meta)) {
            if (!(key in next)) {
                delete (meta as Record<string, unknown>)[key];
            }
        }

        Object.assign(meta, next);
    };

    const applyInput = (next?: DataSourceMetaInput<Meta>) => {
        if (!next) {
            return;
        }

        replace(resolve(snapshot(), next));
    };

    const patch = (partial?: Partial<Meta>) => {
        if (!partial) {
            return;
        }

        Object.assign(meta, partial);
    };

    return {
        meta,
        resolve,
        replace,
        applyInput,
        patch,
        snapshot,
    };
}

/**
 * Make `target` equal `source` IN PLACE: keys absent from `source` are
 * deleted, the rest assigned. Used by `deep: true` sources so a held
 * record / row keeps its identity (and its reactive proxy) across updates.
 */
export function assignInPlace(target: Record<string, any>, source: Record<string, any>) {
    for (const key of Object.keys(target)) {
        if (!(key in source)) {
            delete target[key];
        }
    }

    Object.assign(target, source);
}

/**
 * The load + mutation-ordering machinery both containers share.
 *
 * - **Meta commits on success.** `load(next)` resolves `next` onto a
 *   *draft* — based on the latest pending draft, so back-to-back calls
 *   compose exactly as they did when meta committed eagerly — and hands
 *   that draft to the loader. The bag only becomes the draft when the call
 *   applies; a failed or superseded call leaves `meta` at the last request
 *   that actually succeeded.
 * - **Per-call input** is forwarded to the loader untouched.
 * - **D12 buffering.** Mutators arriving while a load is in flight are
 *   buffered and drained FIFO after every in-flight load settles (winner
 *   applied via the token guard; drain also fires on load error — realtime
 *   events must never be silently clobbered by a wholesale response
 *   assignment). Accepted v1 limitation: unbounded while a load never
 *   settles.
 * - **Immediate writes** drain the buffer (earlier writes stay earlier),
 *   supersede every in-flight load, then apply — so no older response can
 *   clobber them.
 */
export function createLoadController<Meta extends object, Input, R>(
    options: LoadControllerOptions<Meta, Input, R>,
) {
    const { core, bag } = options;

    let inFlight = 0;
    let buffered : Array<() => void> = [];
    let pendingDraft : Meta | undefined;
    let active : ActiveLoad<Input> | undefined;

    // A buffered op runs inside the load's promise chain (or ahead of an
    // immediate write), where a throw would reject a `load()` that promises
    // never to reject and drop every op queued behind it. Each op is
    // isolated instead; a failure lands in the shared `error` ref, the same
    // place a failed load reports to.
    const drain = () => {
        const ops = buffered;

        buffered = [];

        for (const op of ops) {
            try {
                op();
            } catch (e) {
                core.error.value = e;
            }
        }
    };

    const start = (
        next: DataSourceMetaInput<Meta> | undefined,
        input: Input | undefined,
        append: boolean,
    ) : Promise<DataLoadOutcome> => {
        const draft = bag.resolve(pendingDraft ?? bag.snapshot(), next);

        // An append's draft is the page request, never the base for the
        // next call: a `refresh()` / filter load superseding a pending
        // `loadMore()` must start from the query, not from its page offset.
        if (!append) {
            pendingDraft = draft;
        }

        inFlight += 1;

        const promise : Promise<DataLoadOutcome> = core.run(
            () => options.fetch({ ...draft }, input),
            (result) => {
                // An appended page describes the rows it added, not the
                // query — `meta` keeps the query, so a later `load()` /
                // `refresh()` restarts from it and meta-reading hooks
                // (`insertPosition`, `capacity`, `accept`) keep seeing it.
                if (!append) {
                    bag.replace(draft);
                }

                options.apply(result, input, append);
            },
        ).then((outcome) => {
            inFlight -= 1;

            if (active?.promise === promise) {
                active = undefined;
                pendingDraft = undefined;
            }

            if (inFlight === 0) {
                drain();
            }

            return outcome;
        });

        active = { promise, input };

        return promise;
    };

    const load = (next?: DataSourceMetaInput<Meta>, input?: Input) => start(next, input, false);

    /** `load()` whose result is appended — it commits no meta (see `start`). */
    const append = (next?: DataSourceMetaInput<Meta>, input?: Input) => start(next, input, true);

    const settle = (apply: () => boolean, opts?: DataMutationOptions) : DataMutationSettledStatus => {
        const status = apply() ? DataMutationStatus.APPLIED : DataMutationStatus.NOOP;

        opts?.onSettled?.(status);

        return status;
    };

    /** `apply` returns whether it changed state (`false` = no-op). */
    const enqueueOrApply = (apply: () => boolean, opts?: DataMutationOptions) : DataMutationStatusLiteral => {
        if (opts?.immediate) {
            drain();

            if (inFlight > 0) {
                core.supersede();
                active = undefined;
                pendingDraft = undefined;
            }

            return settle(apply, opts);
        }

        if (inFlight > 0) {
            buffered.push(() => {
                settle(apply, opts);
            });

            return DataMutationStatus.BUFFERED;
        }

        return settle(apply, opts);
    };

    return {
        load,
        append,
        enqueueOrApply,
        /** The latest in-flight load, if any (superseded loads excluded). */
        active: () => active,
    };
}
