<script setup lang="ts">
import {LocaleSwitcher,useI18n} from '@kuaixietech/i18n-vue';
import type {Transport} from '@kuaixietech/design-core';
const {t}=useI18n();
// No real Session, no authentication or token; read-only zero-record fixture.
const transport:Transport=async request=>{
 if(request.method==='POST'&&request.path==='/api/rpc/admin_console_list')return [];
 if(request.method==='GET')return [];
 throw Error('VISUAL_REVIEW_READ_ONLY');
};
</script>
<template>
 <div class="review-banner">视觉验收专用 · 离线空记录 · 所有业务写入禁用</div>
 <div class="host-session"><div><strong>SUIXINGGO</strong><span>{{t('business.title')}}</span></div><LocaleSwitcher/><a class="review-back" href="/" target="_top">页面目录</a></div>
 <div class="host-workspace"><nav class="host-nav"><RouterLink to="/design">{{t('coverage.design')}}</RouterLink><RouterLink to="/coverage">{{t('coverage.title')}}</RouterLink><RouterLink to="/business">{{t('business.title')}}</RouterLink><RouterLink to="/operations">{{t('business.operationsWorkspace')}}</RouterLink><RouterLink to="/i18n">{{t('business.languageStudio')}}</RouterLink></nav><main class="host-content"><RouterView v-slot="{Component}"><component :is="Component" :transport="transport"/></RouterView></main></div>
</template>
<style scoped>.review-banner{background:#fff4e5;color:#934000;padding:8px 16px;text-align:center;font-size:12px}.review-back{color:white;text-decoration:none}</style>
