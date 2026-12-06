import { createApp } from 'vue';
import '@suixinggou/shared/theme.css';
import { createRouter, createWebHashHistory } from 'vue-router';
import App from './App.vue';
import DesignView from './views/design/index.vue';
import CoverageView from './views/coverage/index.vue';
import BusinessView from './views/business/index.vue';
import I18nView from './views/i18n/index.vue';
import OperationIndex from './views/operations/OperationIndex.vue';
import OperationPage from './views/operations/OperationPage.vue';
import GovernanceWorkspace from './views/operations/GovernanceWorkspace.vue';
import AdminWorkflowPage from './views/operations/AdminWorkflowPage.vue';
import {operationViews,type OperationKey} from './api/operations';
import { coverageMessages } from './i18n/coverage';
import { businessMessages } from './i18n/business';
import '@kuaixietech/design-studio/styles.css';
import '@kuaixietech/i18n-studio/styles.css';
import { createI18nModule } from '@kuaixietech/i18n-vue';
import { createLoader } from '@kuaixietech/i18n-core';
import { authMessages } from '@kuaixietech/auth-vue';
import * as i18nStudio from '@kuaixietech/i18n-studio';
import { optionalStudioMessages } from './i18n/studio-compat';
import { createAdminRequest } from './api/request';
import { publishedTheme } from '@suixinggou/shared';
try {
const request = createAdminRequest(import.meta.env.VITE_API_BASE_URL ?? '');
const studioMessages = optionalStudioMessages(i18nStudio);
const i18n = createI18nModule({
  project: 'kuaixietech-platform',
  defaultLocale: 'zh-CN',
  locales: ['zh-CN', 'en-US'],
  loader: createLoader((path, query) => request({ method: 'GET', path, query }, '')),
  bundled: { 'zh-CN': { ...authMessages['zh-CN'], ...coverageMessages['zh-CN'], ...businessMessages['zh-CN'], ...studioMessages['zh-CN'] }, 'en-US': { ...authMessages['en-US'], ...coverageMessages['en-US'], ...businessMessages['en-US'], ...studioMessages['en-US'] } },
});
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/design' },
    { path: '/design', component: DesignView },
    { path: '/coverage', component: CoverageView },
    { path: '/business', component: BusinessView },
    { path: '/operations', component: OperationIndex },
    ...(['pk','dispatch','funds','announcements'] as const).map(kind=>({path:'/operations/'+kind,component:AdminWorkflowPage,props:{kind}})),
    ...(['settings-dictionary','settings-field-permissions','settings-rules','warehouse-purchase'] as const).map(kind=>({path:'/operations/'+kind,component:GovernanceWorkspace,props:{kind}})),
    ...Object.keys(operationViews).map(key=>({path:'/operations/'+key,component:OperationPage,props:{operation:key as OperationKey}})),
    { path: '/i18n', component: I18nView },
    { path: '/:pathMatch(.*)*', redirect: '/design' },
  ],
});
createApp(App).use(router).use(i18n).mount('#app');
// Admin is a consumer of the same active PC release; never block login on design availability.
const identity={brand:import.meta.env.VITE_DESIGN_BRAND||'suixinggou',platform:'PC',environment:import.meta.env.VITE_DESIGN_ENVIRONMENT||(import.meta.env.PROD?'PROD':'DEV')};
void request({method:'GET',path:'/api/public/design/active',query:identity},'').then(raw=>{
  const vars=publishedTheme(raw,identity);
  for(const [key,value] of Object.entries(vars))document.documentElement.style.setProperty(key,value);
  document.documentElement.dataset.designSource='remote';
}).catch(()=>{document.documentElement.dataset.designSource='fallback';});
} catch(error) {
  console.error('ADMIN_BOOTSTRAP_FAILED',error);
  const status=document.getElementById('boot-status');
  if(status){status.setAttribute('role','alert');status.textContent='快协随行购：初始化失败，请刷新或联系管理员。 / Initialization failed. Refresh or contact your administrator.';}
}
