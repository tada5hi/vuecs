import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [vue()],
    server: {
        port: 5181,
        // 'extended' also checks every module against the fs allowlist before
        // plugin load hooks run (vite 8.4+). The default workspace-root allowlist
        // still covers examples/_shared and the linked workspace packages.
        fs: { strict: 'extended' },
    },
});
