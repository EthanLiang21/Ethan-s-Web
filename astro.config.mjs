// Astro 配置：静态输出，部署到 Altare Static site（build 后托管 dist）
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://ethanliang.is-a.dev', // 正式域名（申请审核中），canonical/sitemap 以此为准
  output: 'static',
  base: process.env.ASTRO_BASE || '/', // Pages 备份镜像走子路径，主站 Altare 为根路径
  integrations: [sitemap()],
  build: { inlineStylesheets: 'auto' },
});
