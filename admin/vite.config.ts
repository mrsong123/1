import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
export default defineConfig(({ mode }) => {
  const envDir = resolve(import.meta.dirname, 'env');
  const env = loadEnv(mode, envDir, '');
  return {
    plugins: [vue()],
    envDir,
    server: {
      port: 5173,
      strictPort: true,
      proxy: env.VITE_PROXY_TARGET
        ? { '/api': { target: env.VITE_PROXY_TARGET, changeOrigin: true } }
        : undefined,
    },
    build: { sourcemap: false },
  };
});
