// Astro 配置：静态输出部署 Altare；React 岛只承载官方液态玻璃控件，Tailwind v4 只供玻璃岛
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  site: 'https://ethanliang.is-a.dev', // 正式域名，canonical/sitemap 以此为准
  output: 'static',
  base: process.env.ASTRO_BASE || '/', // Pages 备份镜像走子路径，主站 Altare 为根路径
  integrations: [sitemap(), react()],
  build: { inlineStylesheets: 'auto' },
  vite: {
    plugins: [tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  },
});
