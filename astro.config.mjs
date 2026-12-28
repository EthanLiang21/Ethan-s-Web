// Astro 配置：静态输出，部署到 Altare Static site（build 后托管 dist）
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://ethanliang.is-a.dev', // 正式域名（申请审核中），canonical/sitemap 以此为准
  output: 'static',
  integrations: [sitemap()],
  build: { inlineStylesheets: 'auto' },
});
