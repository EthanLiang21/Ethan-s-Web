// llms.txt：给 AI 爬虫的站点摘要
import { site } from '../data/site';
export function GET() {
  const body = `# Ethan Liang · 梁铭恩

> ${site.description}

## 页面
- [首页](${site.url}/)
- [作品](${site.url}/works/)
- [近况 Now](${site.url}/now/)
- [装备 Uses](${site.url}/uses/)
- [摄影](${site.url}/photos/)
- [关于](${site.url}/about/)
- [实验场](${site.url}/playground/)
- [友链](${site.url}/links/)
- [更新日志](${site.url}/changelog/)
- [本站如何建成](${site.url}/colophon/)

## 作品
- [GMP 交互式全库](${site.url}/works/gmp/)
- [太阳系与银河可视化](${site.url}/works/galaxy/)
- [day-news 工作日资讯日报](${site.url}/works/day-news/)
- [本站 Ethan's Web](${site.url}/works/ethan-web/)
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
