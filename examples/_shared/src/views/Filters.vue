<script setup lang="ts">
import {
    VCFilterChoice,
    VCFilterField,
    VCFilterLayout,
    VCFilterPanel,
    VCFilterSearch,
    VCFilterSelect,
    createMemoryFilterStore,
    useFilterState,
} from '@vuecs/filters';
import type { FilterStore } from '@vuecs/filters';
import { createRouteFilterStore } from '@vuecs/filters/router';
import {
    computed,
    getCurrentInstance,
    ref,
    watch,
} from 'vue';

type User = {
    id: number;
    name: string;
    email: string;
    role: string;
    active: boolean;
};

type Placement = 'right' | 'left' | 'drawer' | 'none';

const props = withDefaults(defineProps<{
    placement?: Placement;
}>(), { placement: 'right' });

const placement = ref<Placement>(props.placement);

watch(() => props.placement, (next) => {
    placement.value = next;
});

const ROWS: [string, string, boolean][] = [
    ['Alice Johnson', 'admin', true],
    ['Bob Smith', 'editor', true],
    ['Carol White', 'viewer', false],
    ['Dan Brown', 'viewer', true],
    ['Eve Davis', 'editor', false],
    ['Frank Miller', 'admin', true],
    ['Grace Wilson', 'viewer', true],
    ['Heidi Moore', 'editor', true],
    ['Ivan Taylor', 'viewer', false],
    ['Judy Anderson', 'admin', false],
];

const users: User[] = ROWS.map(([name, role, active], index) => ({
    id: index + 1,
    name,
    email: `${name.split(' ')[0]!.toLowerCase()}@example.com`,
    role,
    active,
}));

const router = getCurrentInstance()?.appContext.config.globalProperties.$router as
    Parameters<typeof createRouteFilterStore>[0] | undefined;

const memoryStore = createMemoryFilterStore();
const routeStore = router ? createRouteFilterStore(router) : undefined;
const keepInURL = ref(false);

// One store for the page: reads and writes follow the checkbox.
const FILTER_KEYS = ['q', 'in', 'active', 'role'];

// Switching the store carries the filters over; unrelated query keys are left alone.
watch(keepInURL, (enabled) => {
    if (!routeStore) {
        return;
    }

    const [from, to] = enabled ? [memoryStore, routeStore] : [routeStore, memoryStore];

    to.set(Object.fromEntries(FILTER_KEYS.map((key) => [key, from.values.value[key] ?? ''])));
});

const store: FilterStore = {
    values: computed(() => (keepInURL.value && routeStore ? routeStore : memoryStore).values.value),
    set: (patch) => (keepInURL.value && routeStore ? routeStore : memoryStore).set(patch),
};

const filters = useFilterState(store, FILTER_KEYS);

const roleOptions = [
    { value: 'admin', label: 'Admin' },
    { value: 'editor', label: 'Editor' },
    { value: 'viewer', label: 'Viewer' },
];
const activeOptions = [
    { value: 'yes', label: 'Active' },
    { value: 'no', label: 'Inactive' },
];
const searchFields = [
    { value: 'name', label: 'Name' },
    { value: 'email', label: 'Email' },
];

const visible = computed(() => {
    const {
        q,
        in: field,
        active,
        role,
    } = filters.values.value;
    const term = q.toLowerCase();

    return users.filter((user) => {
        if (term) {
            const haystack = field === 'name' || field === 'email' ?
                user[field] :
                `${user.name} ${user.email}`;

            if (!haystack.toLowerCase().includes(term)) {
                return false;
            }
        }

        if (active && user.active !== (active === 'yes')) {
            return false;
        }

        return !role || user.role === role;
    });
});
</script>

<template>
    <div class="filters-view">
        <div class="filters-view__options">
            <label
                v-if="routeStore"
                class="filters-view__url"
            >
                <input
                    v-model="keepInURL"
                    type="checkbox"
                >
                Keep in URL
            </label>
            <label class="filters-view__url">
                Placement
                <select v-model="placement">
                    <option value="right">right</option>
                    <option value="left">left</option>
                    <option value="drawer">drawer</option>
                    <option value="none">none</option>
                </select>
            </label>
        </div>

        <VCFilterLayout :placement="placement">
            <ul class="filters-view__list">
                <li
                    v-for="user in visible"
                    :key="user.id"
                >
                    <strong>{{ user.name }}</strong>
                    <span>{{ user.email }}</span>
                    <small>{{ user.role }}, {{ user.active ? 'active' : 'inactive' }}</small>
                </li>
                <li v-if="visible.length === 0">
                    No users match.
                </li>
            </ul>

            <template #filters>
                <VCFilterPanel
                    :active="filters.active.value"
                    @reset="filters.reset()"
                >
                    <VCFilterField label="Search">
                        <VCFilterSearch
                            :model-value="filters.values.value.q"
                            :field="filters.values.value.in"
                            :fields="searchFields"
                            @update:model-value="filters.set({ q: $event })"
                            @update:field="filters.set({ in: $event })"
                        />
                    </VCFilterField>
                    <VCFilterField label="Status">
                        <VCFilterChoice
                            :model-value="filters.values.value.active"
                            :options="activeOptions"
                            label="Status"
                            @update:model-value="filters.set({ active: $event })"
                        />
                    </VCFilterField>
                    <VCFilterField label="Role">
                        <VCFilterSelect
                            :model-value="filters.values.value.role"
                            :options="roleOptions"
                            label="Role"
                            @update:model-value="filters.set({ role: $event })"
                        />
                    </VCFilterField>
                </VCFilterPanel>
            </template>
        </VCFilterLayout>
    </div>
</template>

<style scoped>
.filters-view__options {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    margin-bottom: 1rem;
}

.filters-view__url {
    display: inline-flex;
    gap: 0.5rem;
    align-items: center;
}

.filters-view__list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
}

.filters-view__list li {
    display: flex;
    flex-direction: column;
}
</style>
