<script lang="ts">
import { defineComponent, ref } from 'vue';
import { VCPrimitive } from '../../../../src';

// Compiled by `@vitejs/plugin-vue`, so the slot child's static props
// object (`{ ref: "target", class: "target" }`) is hoisted to module
// scope and shared by every instance and every render of this
// component — the condition upstream reka-ui #3342 guards against.
// Keep the child's text static: dynamic text stops the props hoist.
export default defineComponent({
    components: { VCPrimitive },
    setup() {
        const target = ref<unknown>(null);

        return { target };
    },
});
</script>
<template>
    <VCPrimitive
        as-child
        data-wrapper=""
    >
        <span
            ref="target"
            class="target"
        >static</span>
    </VCPrimitive>
</template>
