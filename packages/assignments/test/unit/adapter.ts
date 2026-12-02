import { vi } from 'vitest';
import type { AssignmentAdapter, AssignmentPage, AssignmentQuery } from '../../src';

export type Role = { id: string; name: string };
export type RoleAssignment = { id: string; role: Role };

export type Deferred<T> = {
    promise: Promise<T>;
    resolve: (value: T) => void;
    reject: (error: unknown) => void;
};

export function defer<T>() : Deferred<T> {
    return Promise.withResolvers<T>();
}

function page<T>(items: T[], query: AssignmentQuery, text: (item: T) => string) : AssignmentPage<T> {
    const filtered = query.search ?
        items.filter((item) => text(item).toLowerCase().includes((query.search as string).toLowerCase())) :
        items;

    const sorted = query.sort && query.sort.length > 0 && query.sort[0]?.direction === 'desc' ?
        [...filtered].reverse() :
        filtered;

    return {
        data: sorted.slice(query.offset, query.offset + query.limit),
        total: filtered.length,
    };
}

/**
 * In-memory adapter: `roleCount` roles, the first `assignedCount` of them
 * assigned. Every method is a `vi.fn` so specs can assert calls and swap
 * implementations (`mockImplementationOnce`).
 */
export function createAdapter(options: { roleCount?: number; assignedCount?: number } = {}) {
    const roles: Role[] = Array.from({ length: options.roleCount ?? 12 }, (_, index) => ({
        id: `r${index + 1}`,
        name: `Role ${index + 1}`,
    }));

    const assigned = new Map<string, RoleAssignment>();

    roles.slice(0, options.assignedCount ?? 3).forEach((role) => {
        assigned.set(role.id, { id: `a-${role.id}`, role });
    });

    const adapter = {
        listAssigned: vi.fn(async (query: AssignmentQuery) => page(
            assigned.values().toArray(),
            query,
            (row) => row.role.name,
        )),
        listCandidates: vi.fn(async (query: AssignmentQuery) => page(roles, query, (role) => role.name)),
        resolveAssigned: vi.fn(async (candidates: Role[]) => new Set(candidates
            .filter((candidate) => assigned.has(candidate.id))
            .map((candidate) => candidate.id))),
        assign: vi.fn(async (candidate: Role) => {
            assigned.set(candidate.id, { id: `a-${candidate.id}`, role: candidate });
        }),
        unassign: vi.fn(async (row: RoleAssignment) => {
            assigned.delete(row.role.id);
        }),
        candidateKey: (candidate: Role) => candidate.id,
        rowKey: (row: RoleAssignment) => row.id,
    } satisfies AssignmentAdapter<RoleAssignment, Role>;

    return {
        adapter, 
        assigned, 
        roles, 
    };
}
