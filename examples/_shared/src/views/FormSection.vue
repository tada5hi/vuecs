<script setup lang="ts">
import type { FormSectionColumns, FormSectionLayout } from '@vuecs/forms';
import {
    VCFormGroup,
    VCFormInput,
    VCFormSection,
    VCFormSwitchRow,
    VCFormTextarea,
} from '@vuecs/forms';
import { ref } from 'vue';

defineProps<{
    layout?: FormSectionLayout;
    columns?: FormSectionColumns;
}>();

const name = ref('admin');
const displayName = ref('Administrator');
const email = ref('admin@example.com');
const bio = ref('');
const active = ref(true);
const locked = ref(false);
</script>

<template>
    <div style="display: flex; flex-direction: column; gap: 2rem;">
        <VCFormSection
            title="General"
            description="Name and display name."
            :layout="layout"
            :columns="columns"
        >
            <VCFormGroup label-content="Name">
                <VCFormInput v-model="name" />
            </VCFormGroup>
            <VCFormGroup label-content="Display name">
                <VCFormInput v-model="displayName" />
            </VCFormGroup>
            <VCFormGroup label-content="Email">
                <VCFormInput v-model="email" />
            </VCFormGroup>
            <VCFormGroup
                class="vc-form-section-full"
                label-content="Bio"
            >
                <VCFormTextarea v-model="bio" />
            </VCFormGroup>
        </VCFormSection>

        <VCFormSection
            title="Status"
            description="Whether the user can sign in."
            :layout="layout"
            :columns="columns"
        >
            <VCFormSwitchRow
                v-model="active"
                label="Active"
                hint="An inactive user cannot sign in."
            />
            <VCFormSwitchRow
                v-model="locked"
                label="Locked"
                hint="A locked user cannot change their own settings."
            />
        </VCFormSection>
    </div>
</template>
