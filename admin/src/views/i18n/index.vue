<script setup lang="ts">
import { I18nStudio } from '@kuaixietech/i18n-studio';
import type { Transport } from '@kuaixietech/design-core';
import { useI18n } from '@kuaixietech/i18n-vue';
defineProps<{ transport: Transport }>();
const { state, t } = useI18n();
</script>
<template><I18nStudio :transport="transport" :ui-locale="state.locale" :translate="t" /></template>
