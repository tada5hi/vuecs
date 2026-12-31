import { navItemsProps } from './props';
import {
    hasNormalizedSlot,
    injectHydrationStore,
    isPromise,
    normalizeSlot,
    useArrowNavigation,
    useComponentTheme,
    useId,
} from '@vuecs/core';
import type { UseComponentThemeProps } from '@vuecs/core';
import type { SlotsType, VNodeArrayChildren, VNodeChild } from 'vue';
import {
    computed,
    defineComponent,
    getCurrentInstance,
    h,
    inject,
    onMounted,
    onServerPrefetch,
    onUnmounted,
    provide,
    ref,
    watch,
    watchEffect,
} from 'vue';
import { NavigationMenuList, NavigationMenuRoot } from 'reka-ui';
import { SlotName } from '../../constants';
import type { NavigationItem, NavigationItemNormalized } from '../../types';
import type { NavigationThemeClasses } from '../../helpers/component/types';
import {
    collectTrail,
    findBestItemMatches,
    flattenWhere,
    normalizeItems,
    resetItemsByTrace,
    resolveSubmenuMode,
} from '../../helpers';
import { NavigationRegistry, tryInjectNavigationRegistry } from '../../registry';
import { VCNavItem } from '../item';
import { NAVIGATION_NODES_KEY, NAVIGATION_SELECT_KEY } from '../select-context';
import type { NavItemsItemSlotProps } from '../types';
import { navigationThemeDefaults } from './theme';

export const VCNavItems = defineComponent({
    name: 'VCNavItems',
    props: navItemsProps,
    slots: Object as SlotsType<{
        item: NavItemsItemSlotProps;
    }>,
    setup(props, { slots, expose }) {
        // Merge the convenience `variant` prop into themeVariant before
        // resolution so themes can drive slot classes off it. Getter keeps
        // it reactive (computed() inside useComponentTheme tracks the read).
        const themeProps: UseComponentThemeProps<NavigationThemeClasses> = {
            get themeClass() {
                return props.themeClass;
            },
            get themeVariant() {
                return {
                    ...(props.themeVariant ?? {}),
                    ...(props.variant !== undefined ? { variant: props.variant } : {}),
                    ...(props.orientation !== undefined ? { orientation: props.orientation } : {}),
                };
            },
        };

        const theme = useComponentTheme('navigation', themeProps, navigationThemeDefaults);

        const rootRef = ref<HTMLUListElement | null>(null);

        const onKeyDown = (event: KeyboardEvent) => {
            useArrowNavigation(
                event,
                event.target as HTMLElement | null,
                rootRef.value,
                {
                    arrowKeyOptions: 'vertical',
                    focus: true,
                    loop: true,
                },
            );
        };

        // Registry is empty-safe: a standalone nav (no plugin installed)
        // falls back to a local empty registry so `registry(id)` still works.
        const registry = tryInjectNavigationRegistry() ?? new NavigationRegistry();

        // Soft vue-router lookup: vue-router installs a reactive `$route`
        // getter on `globalProperties`. Reading it inside a computed tracks
        // route changes without a static `vue-router` import, so router-free
        // apps degrade to `undefined` instead of failing to resolve the
        // module. An explicit `:path` prop always wins.
        const globals = getCurrentInstance()?.appContext.config.globalProperties;
        const currentPath = computed<string | undefined>(() => {
            if (typeof props.path !== 'undefined') {
                return props.path;
            }

            const route = globals?.$route as { path?: string } | undefined;

            return route?.path;
        });

        // Nested submenu detection: a parent `<VCNavItem>` provides its
        // already-scored children via NAVIGATION_NODES_KEY. When this nav
        // has no own `data` and such nodes are present, it is a nested
        // renderer — it skips resolving / scoring / select / registry and
        // just renders the provided subtree. An explicit `data` always
        // wins (treated as a resolving root even when nested in markup).
        const injectedNodes = inject(NAVIGATION_NODES_KEY, null);
        const isNested = computed(() => typeof props.data === 'undefined' && injectedNodes !== null);

        // --- click-driven selection (url-less section switchers) ---
        // A url-less item can't navigate, so a click "selects" it instead:
        // we record its trace and fold it into active-state derivation
        // below, publishing it through the registry like a route change.
        // Only a root nav holds this state and provides the bridge —
        // nested `<VCNavItems>` let the click bubble up to their owning root.
        const selectedTrace = ref<string[] | null>(null);

        if (!isNested.value) {
            provide(NAVIGATION_SELECT_KEY, {
                select: (item) => {
                    selectedTrace.value = item.trace;
                },
            });
            // A real navigation supersedes a prior selection: once the
            // route changes, hand active-state back to path matching.
            watch(currentPath, () => {
                selectedTrace.value = null;
            });
        }

        // --- resolver + reactivity (root mode only; nested bypasses) ---
        const raw = ref<NavigationItem[]>([]);
        // Monotonic run token: overlapping async resolvers can settle out of
        // order, so only the latest invocation is allowed to write `raw.value`
        // — a slower earlier run must not clobber a fresher result.
        let runToken = 0;
        // Items the latest async run resolved with; stays unset for sync data
        // and for a rejected run.
        let resolvedAsync: NavigationItem[] | undefined;

        // While hydrating handed-over items, a result that is already there
        // (e.g. a browser cache hit) waits until the first render matched.
        let hydrating = false;
        let held: NavigationItem[] | undefined;

        const commit = (items: NavigationItem[]) => {
            if (hydrating) {
                held = items;

                return;
            }

            raw.value = items;
        };

        async function run() {
            const token = ++runToken;
            const value = typeof props.data === 'function' ?
                props.data({
                    path: currentPath.value,
                    registry: (id: string) => registry.get(id),
                }) :
                (props.data ?? []);

            if (!isPromise(value)) {
                commit(value ?? []);

                return;
            }

            try {
                const awaited = (await value) ?? [];

                if (token === runToken) {
                    resolvedAsync = awaited;
                    commit(awaited);
                }
            } catch (error) {
                // Without this, a rejected resolver surfaces as an unhandled
                // rejection from the watcher effect. Only the latest run logs.
                if (token === runToken) {
                    // eslint-disable-next-line no-console
                    console.error('[vuecs] <VCNavItems> resolver rejected:', error);
                }
            }
        }

        if (!isNested.value) {
            // SSR handoff: the server awaits an async resolver only when a
            // store can carry its items over — otherwise the browser would
            // start with an empty list against a full server markup.
            const store = typeof props.data === 'function' ? injectHydrationStore() : undefined;
            let pending: Promise<void> | undefined;

            if (store) {
                const key = useId(undefined, 'vc-nav-items');
                const handedOver = store.get(key);

                if (Array.isArray(handedOver)) {
                    raw.value = handedOver;
                    hydrating = true;

                    onMounted(() => {
                        hydrating = false;

                        if (!held) {
                            return;
                        }

                        raw.value = held;
                        held = undefined;
                    });
                }

                // Registered in the browser too, where it never runs: the hook
                // makes the component an async boundary for `useId()`, so a
                // one-sided registration would shift every id below it.
                onServerPrefetch(async () => {
                    // The watcher below already reports a failure.
                    await pending?.catch(() => {});

                    if (!resolvedAsync) {
                        return;
                    }

                    try {
                        store.set(key, resolvedAsync);

                        // Render what the browser will read, not the original.
                        const stored = store.get(key);

                        raw.value = Array.isArray(stored) ? stored : [];
                    } catch (error) {
                        raw.value = [];
                        // eslint-disable-next-line no-console
                        console.error('[vuecs] <VCNavItems> items could not be handed over to the browser:', error);
                    }
                });
            }

            // Auto-track: reactive reads in `run` BEFORE the first await retrigger it.
            watchEffect(() => {
                pending = run();

                // Returned so Vue's error handling sees a synchronous throw.
                return pending;
            });

            // Escape hatch for state read AFTER an await:
            if (props.watch) {
                watch(props.watch, run);
            }
        }

        // Imperative escape hatch:
        expose({ refresh: run });

        // --- normalized + tree-wide scored derivation ---
        const resolved = computed<{ items: NavigationItemNormalized[]; trace: string[] }>(() => {
            if (isNested.value && injectedNodes) {
                return { items: injectedNodes.value, trace: [] };
            }

            const normalized = normalizeItems(raw.value);
            const [match] = findBestItemMatches(normalized, { path: currentPath.value });
            // A click-driven selection (url-less switcher) overrides the
            // path match until the next real navigation clears it.
            const trace = selectedTrace.value ?? (match ? match.trace : []);

            // sets per item: .active (exact) AND .activeWithin (ancestor)
            resetItemsByTrace(normalized, trace);

            return { items: normalized, trace };
        });

        const tree = computed(() => resolved.value.items);
        const active = computed(() => flattenWhere(tree.value, (item) => !!item.active));
        const activeTrail = computed(() => collectTrail(tree.value, resolved.value.trace));

        // --- registry publish (opt-in, lifecycle-bound) ---
        if (props.registry) {
            let unsubscribeFn : (() => void) | undefined;

            const entry = {
                items: tree,
                active,
                activeTrail,
            };

            onMounted(() => {
                if (!props.registryId) {
                    // eslint-disable-next-line no-console
                    console.warn('[vuecs] <VCNavItems registry> requires a `registry-id`.');

                    return;
                }

                unsubscribeFn = registry.register(props.registryId, entry);
            });
            onUnmounted(() => {
                if (!props.registryId || !unsubscribeFn) {
                    return;
                }

                unsubscribeFn();
            });
        }

        const submenuMode = computed(() => resolveSubmenuMode(props.submenu, props.orientation));

        return () => {
            const resolvedTheme = theme.value;
            const vNodes: VNodeArrayChildren = [];

            for (const [i, item] of tree.value.entries()) {
                if (!item.display && !item.displayChildren) {
                    continue;
                }

                let vNode: VNodeChild;

                if (hasNormalizedSlot(SlotName.ITEM, slots)) {
                    vNode = normalizeSlot(SlotName.ITEM, { data: item }, slots);
                } else {
                    vNode = h(
                        VCNavItem,
                        {
                            key: item.trace.join('/') || i,
                            data: item,
                            variant: props.variant,
                            orientation: props.orientation,
                            submenu: submenuMode.value,
                            as: props.itemAs,
                            itemsAs: props.as,
                            themeClass: props.themeClass,
                            themeVariant: props.themeVariant,
                        },
                    );
                }

                vNodes.push(vNode);
            }

            // Dropdown mode wraps the list in Reka's NavigationMenu so group
            // triggers get flyout machinery (hover-grace, edge-aware content,
            // arrow-key nav). Collapse mode stays a plain <ul> and wires our
            // own arrow-navigation on the root.
            if (submenuMode.value === 'dropdown') {
                return h(
                    NavigationMenuRoot,
                    { orientation: 'horizontal' },
                    {
                        default: () => h(
                            NavigationMenuList,
                            { class: resolvedTheme.group || undefined },
                            { default: () => vNodes },
                        ),
                    },
                );
            }

            const isRoot = !isNested.value;

            return h(
                props.as,
                {
                    class: resolvedTheme.group || undefined,
                    ...(isRoot ?
                        { ref: rootRef, onKeydown: onKeyDown } :
                        {}),
                },
                vNodes,
            );
        };
    },
});
