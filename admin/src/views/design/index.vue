<script setup lang="ts">
import { computed } from 'vue';
import { DesignStudio, type StudioOptions } from '@kuaixietech/design-studio';
import type { Transport } from '@kuaixietech/design-core';
import { useI18n } from '@kuaixietech/i18n-vue';
const props = defineProps<{ transport: Transport }>();
const { t } = useI18n();
const options = computed<StudioOptions>(() => ({
  transport: props.transport,
  requestId: () => globalThis.crypto.randomUUID(),
  title: t('coverage.design'),
}));
</script>
<template><DesignStudio :options="options" :auto-load="true" /></template>
