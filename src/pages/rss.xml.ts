// RSS：以作品与更新日志为条目（博客开启后在此追加）
import { getCollection } from 'astro:content';
import { site } from '../data/site';

export async function GET() {
  const works = (await getCollection('works')).sort((a, b) => a.data.order - b.data.order);
  const items = works
    .map(
      (w) => `    <item>
      <title>${w.data.title}</title>
      <link>${site.url}/works/${w.id}/</link>
      <guid>${site.url}/works/${w.id}/</guid>
      <description>${w.data.summary}</description>
    </item>`
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Ethan Liang · 梁铭恩</title>
    <link>${site.url}</link>
    <description>${site.description}</description>
    <language>zh-CN</language>
${items}
  </channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
