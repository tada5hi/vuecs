import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [vue()],
    test: {
        include: ['test/unit/**/*.{test,spec}.{js,ts}'],
        typecheck: {
            // Drift guard for the structural `PaginationStore` binding: a
            // `@vuecs/filters` `FilterStore` must stay assignable. Consumes
            // the BUILT `dist` declarations of both packages.
            enabled: true,
            checker: 'vue-tsc',
            // strictNullChecks ON so the assertions don't pass vacuously.
            tsconfig: './test/tsconfig.json',
            include: ['test/types/**/*.test-d.ts'],
            ignoreSourceErrors: true,
        },
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{ts,tsx,js,jsx}'],
            thresholds: {
                branches: 80,
                functions: 80,
                lines: 80,
                statements: 80,
            },
        },
    },
});
