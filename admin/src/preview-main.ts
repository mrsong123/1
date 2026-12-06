/** Independent review entry, never imported by the production application. */
import {createApp} from 'vue';
import {createRouter,createWebHashHistory} from 'vue-router';
import PreviewApp from './PreviewApp.vue';
import DesignView from './views/design/index.vue';
import CoverageView from './views/coverage/index.vue';
import BusinessView from './views/business/index.vue';
import I18nView from './views/i18n/index.vue';
import OperationIndex from './views/operations/OperationIndex.vue';
import OperationPage from './views/operations/OperationPage.vue';
import GovernanceWorkspace from './views/operations/GovernanceWorkspace.vue';
import AdminWorkflowPage from './views/operations/AdminWorkflowPage.vue';
import {operationViews} from './api/operations';
import {coverageMessages} from './i18n/coverage';
import {businessMessages} from './i18n/business';
import {createI18nModule} from '@kuaixietech/i18n-vue';
import {createLoader} from '@kuaixietech/i18n-core';
import {authMessages} from '@kuaixietech/auth-vue';
import {studioMessages} from '@kuaixietech/i18n-studio';
import '@suixinggou/shared/theme.css';
import '@kuaixietech/design-studio/styles.css';
import '@kuaixietech/i18n-studio/styles.css';
import './preview-shell.css';
const router=createRouter({history:createWebHashHistory(),routes:[
 {path:'/',redirect:'/operations'},{path:'/design',component:DesignView},{path:'/coverage',component:CoverageView},{path:'/business',component:BusinessView},{path:'/operations',component:OperationIndex},
 ...(['pk','dispatch','funds','announcements'] as const).map(kind=>({path:'/operations/'+kind,component:AdminWorkflowPage,props:{kind}})),
 ...(['settings-dictionary','settings-field-permissions','settings-rules','warehouse-purchase'] as const).map(kind=>({path:'/operations/'+kind,component:GovernanceWorkspace,props:{kind}})),
 ...Object.keys(operationViews).map(operation=>({path:'/operations/'+operation,component:OperationPage,props:{operation}})),
 {path:'/i18n',component:I18nView},{path:'/:pathMatch(.*)*',redirect:'/operations'}
]});
const i18n=createI18nModule({project:'kuaixietech-platform',defaultLocale:'zh-CN',locales:['zh-CN','en-US'],loader:createLoader(async()=>{throw Error('VISUAL_REVIEW_OFFLINE');}),bundled:{'zh-CN':{...authMessages['zh-CN'],...coverageMessages['zh-CN'],...businessMessages['zh-CN'],...studioMessages['zh-CN']},'en-US':{...authMessages['en-US'],...coverageMessages['en-US'],...businessMessages['en-US'],...studioMessages['en-US']}}});
createApp(PreviewApp).use(router).use(i18n).mount('#app');
