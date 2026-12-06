import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';
import {resolve} from 'node:path';
export default defineConfig({plugins:[vue()],base:'/admin-workspace/',build:{sourcemap:false,rollupOptions:{input:resolve(import.meta.dirname,'preview.html')}}});
