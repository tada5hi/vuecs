import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        include: ['test/unit/**/*.{test,spec}.{js,ts}'],
        coverage: {
            provider: 'v8',
            // Nuxt plugins / composables import `#imports` and run inside a Nuxt app;
            // the pure runtime helpers are what unit tests cover.
            include: ['src/runtime/utils/**/*.ts'],
            thresholds: {
                branches: 80,
                functions: 80,
                lines: 80,
                statements: 80,
            },
        },
    },
});
