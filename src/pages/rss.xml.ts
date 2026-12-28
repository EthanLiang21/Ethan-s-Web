// RSS：以作品为条目（博客开启后在此追加）；文本一律转义，防标题里的 & < 弄坏 XML
import { getCollection } from 'astro:content';
import { site } from '../data/site';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function GET() {
  const works = (await getCollection('works')).sort((a, b) => a.data.order - b.data.order);
  const items = works
    .map(
      (w) => `    <item>
      <title>${esc(w.data.title)}</title>
      <link>${site.url}/works/${w.id}/</link>
      <guid isPermaLink="true">${site.url}/works/${w.id}/</guid>
      <description>${esc(w.data.summary)}</description>
    </item>`
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Ethan Liang · 梁铭恩</title>
    <link>${site.url}</link>
    <atom:link href="${site.url}/rss.xml" rel="self" type="application/rss+xml" />
    <description>${esc(site.description)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
