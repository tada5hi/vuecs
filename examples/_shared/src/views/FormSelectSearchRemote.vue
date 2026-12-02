<script setup lang="ts">
import type { FormOption } from '@vuecs/forms';
import { VCFormSelectSearch } from '@vuecs/forms';
import { ref } from 'vue';

// Stands in for a paginated API: 5000 users, at most 20 matches per request.
const users: FormOption<number>[] = Array.from({ length: 5000 }, (_, index) => ({
    value: index + 1,
    label: `User ${index + 1}`,
}));

const value = ref<number | null | undefined>(42);
const matches = ref<FormOption<number>[]>(users.slice(41, 42));
const busy = ref(false);

let request = 0;

const search = (term: string) => {
    const current = ++request;

    busy.value = true;

    setTimeout(() => {
        if (current !== request) {
            return;
        }

        const needle = term.trim().toLowerCase();

        matches.value = users
            .filter((user) => user.label.toLowerCase().includes(needle))
            .slice(0, 20);
        busy.value = false;
    }, 400);
};
</script>

<template>
    <div style="max-width: 24rem;">
        <VCFormSelectSearch
            v-model="value"
            :options="matches"
            :busy="busy"
            remote
            placeholder="Type to search users…"
            @update:search="search"
        />
        <p style="font-size: 0.875rem; color: var(--vc-color-fg-muted); margin: 0.5rem 0 0;">
            Bound: <code>value={{ value }}</code>
        </p>
    </div>
</template>
