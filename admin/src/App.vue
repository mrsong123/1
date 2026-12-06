<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue';
import { createAdminRequest } from './api/request';
import { isBusinessAdminPath } from './api/business';
import { bindAdminSessionTransport, createSessionStore, verifyAdminSession } from '@kuaixietech/auth-vue';
import { LocaleSwitcher, useI18n } from '@kuaixietech/i18n-vue';
import AdminAuthPanel from '@kuaixietech/auth-vue/AdminAuthPanel.vue';
const { t } = useI18n();
const baseURL = import.meta.env.VITE_API_BASE_URL ?? '';
const request = createAdminRequest(baseURL);
const session = createSessionStore(token => verifyAdminSession(request, token));
const { disconnect } = session;
onBeforeUnmount(disconnect);
const connection = computed(() => Boolean(session.token.value));
const transport = bindAdminSessionTransport(session, request, isBusinessAdminPath);
async function connectAccount(value:string){await session.connect(value);return Boolean(session.token.value);}
</script>
<template>
  <div class="host-session">
    <div>
      <strong>SUIXINGGO</strong><span>{{ t('business.title') }}</span>
    </div>
    <LocaleSwitcher />
    <div v-if="connection" class="host-form">
      <button @click="disconnect">{{ t('platform.session.disconnect') }}</button>
    </div>
  </div>
  <div v-if="connection" class="host-workspace">
    <nav class="host-nav" :aria-label="t('coverage.navigation')">
      <RouterLink to="/design">{{ t('coverage.design') }}</RouterLink>
      <RouterLink to="/coverage">{{ t('coverage.title') }}</RouterLink>
      <RouterLink to="/business">{{ t('business.title') }}</RouterLink>
      <RouterLink to="/operations">{{ t('business.operationsWorkspace') }}</RouterLink>
      <RouterLink to="/i18n">{{ t('business.languageStudio') }}</RouterLink>
    </nav>
    <main class="host-content"><RouterView v-slot="{ Component }"><component :is="Component" :transport="transport" /></RouterView></main>
  </div>
  <AdminAuthPanel v-else :transport="r=>request(r,'')" :connect="connectAccount" :t="t" />
</template>
<style>
html, body, #app { margin: 0; min-height: 100%; font-family: var(--font-family,Inter,"Noto Sans SC","PingFang SC",system-ui,sans-serif); }
* { box-sizing: border-box; }
.host-nav { display: flex; flex-wrap: wrap; gap: 8px; padding: 8px 24px; border-bottom: 1px solid var(--border-color, #E8EEF5); background: #fff; }
.host-nav a { padding: 12px 16px; min-height: 44px; border-radius: 8px; color: var(--brand-primary, #0055B8); text-decoration: none; font-weight: 600; }
.host-nav a.router-link-active { color: #fff; background: var(--brand-primary, #0055B8); }
.host-session {
  background: var(--brand-deep-blue, #063B80);
  color: #fff;
  padding: 12px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font-size:var(--kx-font-body,12px);
}
.host-session span {
  display: inline-block;
  color: #cbd5e1;
  margin-left: 12px;
}
.host-form {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.host-form input {
  border: 1px solid #64748b;
  border-radius: 8px;
  min-height: 44px;
  padding: 8px;
  width: min(230px, 100%);
  color: #0f172a;
}
.host-form button {
  background: #fff;
  color: #0f172a;
  border: 0;
  padding: 8px 12px;
  border-radius: 8px;
  min-height: 44px;
  cursor: pointer;
}
.host-form button:disabled {
  opacity: 0.5;
}
.host-gate { padding: 24px; margin: 24px auto; max-width: 680px; border: 1px solid var(--border-color, #E8EEF5); background: var(--bg-page, #F5F8FC); color: var(--text-primary, #25313B); border-radius: 12px; }
.host-gate h1 { font-size:var(--kx-font-heading,14px); margin: 0 0 16px; color: var(--text-heading, #0F172A); }
.host-gate p { font-size:var(--kx-font-subheading,14px); line-height: 1.6; margin: 0; }
@media (max-width: 767px) { .host-gate { margin: 16px; padding: 16px; } .host-session { padding: 12px 16px; } .host-form { width: 100%; } }
</style>
<style>
.host-workspace{display:grid;grid-template-columns:200px minmax(0,1fr);min-height:calc(100vh - 55px);background:var(--bg-page,#F5F8FC)}
.host-workspace .host-nav{position:sticky;top:0;align-self:start;min-height:calc(100vh - 55px);display:flex;flex-direction:column;flex-wrap:nowrap;gap:4px;padding:16px 10px;border-right:1px solid var(--border-color,#E8EEF5);border-bottom:0}
.host-workspace .host-nav a{min-height:36px;padding:10px 14px;font-size:var(--kx-font-body,12px)}
.host-content{min-width:0}
@media(max-width:760px){.host-workspace{display:block}.host-workspace .host-nav{position:static;min-height:0;flex-direction:row;flex-wrap:wrap;border-right:0;border-bottom:1px solid var(--border-color,#E8EEF5)}}
</style>
