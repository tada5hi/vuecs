import { defineConfig } from 'tsdown';
import vue from '@vitejs/plugin-vue';
import { base } from '../../tsdown.base.mjs';

export default defineConfig({
    ...base,
    entry: { index: 'src/index.ts', router: 'src/router/index.ts' },
    plugins: [vue()],
});
