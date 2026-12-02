<script lang="ts">
import { VCAssignments } from '@vuecs/assignments';
import { VCButton } from '@vuecs/button';
import type { AssignmentAdapter, AssignmentPage, AssignmentQuery } from '@vuecs/assignments';
import { defineComponent, ref } from 'vue';

type Role = {
    id: string; 
    name: string; 
    description: string 
};
type UserRole = {
    id: string;
    role: Role;
    grantedAt: string;
};

const toUserRole = (role: Role, grantedAt = new Date().toISOString().slice(0, 10)) : UserRole => ({
    id: `user-${role.id}`,
    role,
    grantedAt,
});

const ROLES: Role[] = [
    'admin', 
    'auditor', 
    'billing', 
    'developer', 
    'editor', 
    'guest', 
    'maintainer',
    'moderator', 
    'operator', 
    'owner', 
    'publisher', 
    'reporter', 
    'reviewer', 
    'support', 
    'viewer',
].map((name) => ({
    id: name, 
    name, 
    description: `Grants the ${name} permissions.`, 
}));

const wait = () => new Promise((resolve) => {
    setTimeout(resolve, 250); 
});

function paginate<T>(items: T[], query: AssignmentQuery, text: (item: T) => string) : AssignmentPage<T> {
    const search = (query.search ?? '').toLowerCase();
    let matches = items.filter((item) => text(item).includes(search));

    if (query.sort?.[0]?.direction === 'desc') {
        matches = [...matches].reverse();
    }

    return { data: matches.slice(query.offset, query.offset + query.limit), total: matches.length };
}

/*
 * An in-memory adapter standing in for an HTTP client: the user holds the
 * roles in `assigned`. A real adapter calls its API in each method.
 */
function createAdapter() : AssignmentAdapter<UserRole, Role> {
    const assigned = new Map<string, UserRole>(ROLES.slice(0, 3).map((role, index) => [role.id, toUserRole(role, `2026-0${index + 1}-15`)]));

    return {
        async listAssigned(query) {
            await wait();

            return paginate(assigned.values().toArray(), query, (row) => row.role.name);
        },
        async listCandidates(query) {
            await wait();

            return paginate(ROLES, query, (role) => role.name);
        },
        async resolveAssigned(candidates) {
            return new Set(candidates.filter((role) => assigned.has(role.id)).map((role) => role.id));
        },
        async assign(role) {
            await wait();
            assigned.set(role.id, toUserRole(role));
        },
        async unassign(row) {
            await wait();
            assigned.delete(row.role.id);
        },
        candidateKey: (role) => role.id,
        rowKey: (row) => row.id,
    };
}

export default defineComponent({
    components: { VCAssignments, VCButton },
    props: {
        canAssign: { type: Boolean, default: true },
        canUnassign: { type: Boolean, default: true },
        canSearch: { type: Boolean, default: true },
    },
    setup() {
        const adapter = createAdapter();
        const log = ref<string[]>([]);

        const push = (line: string) => {
            log.value = [line, ...log.value].slice(0, 3);
        };

        return {
            adapter,
            log,
            push,
        };
    },
});
</script>

<template>
    <div class="flex flex-col gap-3">
        <VCAssignments
            :adapter="adapter"
            title="Roles"
            description="Roles granted to Ada Lovelace."
            sort-key="name"
            :limit="5"
            :can-assign="canAssign"
            :can-unassign="canUnassign"
            :can-search="canSearch"
            :columns="[{ key: 'grantedAt', label: 'Granted' }]"
            @assigned="(role) => push(`assigned ${role.name}`)"
            @unassigned="(row) => push(`removed ${row.role.name}`)"
            @failed="(error) => push(`failed: ${String(error)}`)"
        >
            <template #row="{ row }">
                <div class="flex flex-col">
                    <span class="font-medium">{{ row.role.name }}</span>
                    <span class="text-xs text-fg-muted">{{ row.role.description }}</span>
                </div>
            </template>
            <template #row-actions="{ row }">
                <VCButton
                    size="sm"
                    variant="ghost"
                    @click="push(`edit ${row.role.name}`)"
                >
                    Edit
                </VCButton>
            </template>
            <template #candidate="{ candidate }">
                {{ candidate.name }}
            </template>
        </VCAssignments>
        <ul class="text-xs text-fg-muted">
            <li
                v-for="line in log"
                :key="line"
            >
                {{ line }}
            </li>
        </ul>
    </div>
</template>
