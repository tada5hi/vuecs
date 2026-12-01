import {
    camelize,
    computed,
    getCurrentInstance,
    toRef,
} from 'vue';
import type { ComputedRef } from 'vue';
import { isObject } from '../object';

/**
 * Returns a ComputedRef of props where each key is included only when the
 * caller actually passed it (or the component declares a default for it).
 * Useful for forwarding props from a wrapper to an inner component without
 * leaking `undefined` values that would override the inner component's
 * own defaults.
 *
 * Mirrors reka-ui's `useForwardProps` (MIT, https://github.com/unovue/reka-ui).
 */
export function useForwardProps<T extends Record<string, any>>(props: T): ComputedRef<T> {
    const vm = getCurrentInstance();
    const declaredProps = (vm?.type as { props?: Record<string, { default?: unknown }> })?.props ?? {};

    const defaultProps = Object.keys(declaredProps).reduce<Record<string, unknown>>((prev, curr) => {
        const declared = declaredProps[curr];
        const defaultValue = isObject(declared) ? declared.default : undefined;

        if (defaultValue !== undefined) {
            prev[curr] = defaultValue;
        }

        return prev;
    }, {});

    const refProps = toRef(props);
    const declaredKeys = Object.keys(declaredProps);

    return computed(() => {
        const current = refProps.value as Record<string, unknown>;

        // Read every declared prop so each one is a dependency: a prop with no
        // default that is absent at setup and passed later (a dynamic `v-bind`
        // object) must still reach the inner component (#1815).
        for (const key of declaredKeys) {
            void current[key];
        }

        // `vm.vnode` is the current vnode here: Vue swaps it in before it
        // updates the props this computed depends on.
        const assignedKeys = Object.keys(vm?.vnode.props ?? {}).map((key) => camelize(key));

        return [...new Set([...Object.keys(defaultProps), ...assignedKeys])].reduce<Record<string, unknown>>((prev, curr) => {
            if (current[curr] !== undefined) {
                prev[curr] = current[curr];
            }

            return prev;
        }, {}) as T;
    });
}
