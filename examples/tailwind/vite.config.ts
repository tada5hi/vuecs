import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [vue(), tailwindcss()],
    server: {
        port: 5180,
        // 'extended' also checks every module against the fs allowlist before
        // plugin load hooks run (vite 8.4+). The default workspace-root allowlist
        // still covers examples/_shared and the linked workspace packages.
        fs: { strict: 'extended' },
    },
});
