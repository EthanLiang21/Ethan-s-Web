// 全站数据中枢：链接/装备/近况只改这里，页面自动引用
// 所有外链均提取自旧站源码并核实（2026-12-28）；核不到的在注释标注

export const site = {
  name: 'Ethan Liang',
  nameZh: '梁铭恩',
  title: '梁铭恩 Ethan · 研发 QA / 个人开发者',
  description:
    '梁铭恩（Ethan）的个人网站：生物技术本科，横琴研发 QA，业余做交互式网页与数据可视化。作品、近况、装备与联系方式。',
  url: 'https://ethanliang.is-a.dev',
  // 微信二维码：旧站外链图经核验并非二维码（是股票行情截图），待 Ethan 提供真图后填路径
  wechatQr: null as string | null,
};

export const emails = [
  { label: 'Gmail', address: 'ethanming21@gmail.com', icon: 'b-gmail' },
  { label: '163 邮箱', address: 'lme13825671390@163.com', icon: 'b-163' },
];

// 社交链接（旧站真实 URL；Instagram 去掉追踪参数）
export const socials = [
  { name: 'GitHub', desc: 'EthanLiang21 · 代码与项目', url: 'https://github.com/EthanLiang21', icon: 'b-github' },
  { name: 'X', desc: '@Lme2261', url: 'https://x.com/Lme2261', icon: 'b-x' },
  { name: 'LinkedIn', desc: '梁铭恩', url: 'https://www.linkedin.com/in/%E9%93%AD%E6%81%A9-%E6%A2%81-3a5754434', icon: 'b-linkedin' },
  { name: 'Instagram', desc: '@whatmelooon', url: 'https://www.instagram.com/whatmelooon', icon: 'b-instagram' },
  { name: 'Bilibili', desc: '视频频道', url: 'https://b23.tv/mt0DA8A', icon: 'b-bilibili' },
];

export const music = [
  {
    name: 'QQ 音乐',
    desc: '歌单',
    url: 'https://y.qq.com/n/ryqq_v2/playlist/782951205',
    icon: 'b-qqmusic',
  },
  {
    name: 'Apple Music',
    desc: '喜爱歌曲歌单',
    url: 'https://music.apple.com/us/playlist/%E5%96%9C%E7%88%B1%E6%AD%8C%E6%9B%B2/pl.u-doULKq33Rv?l=zh',
    icon: 'b-applemusic',
  },
  {
    name: 'Spotify',
    desc: 'Favorite Songs 歌单',
    url: 'https://open.spotify.com/playlist/0EtudgxenjbdaA0vnzo6bk',
    icon: 'b-spotify',
  },
];

// 常用 AI 工具（Ethan 2026-12-28 更新：去 Claude，加 Gemini/Antigravity/Muse；链接已核实）
export const aiTools = [
  { name: 'DeepSeek', sub: 'DEEPSEEK', url: 'https://chat.deepseek.com/', icon: 'ai-deepseek' },
  { name: 'ChatGPT', sub: 'CHATGPT', url: 'https://chatgpt.com/', icon: 'ai-chatgpt' },
  { name: 'Gemini', sub: 'GOOGLE GEMINI', url: 'https://gemini.google.com/', icon: 'ai-gemini' },
  { name: 'Antigravity', sub: 'GOOGLE ANTIGRAVITY', url: 'https://antigravity.google/', icon: 'ai-antigravity' },
  { name: 'Muse', sub: 'META MUSE', url: 'https://muse.ai', icon: 'ai-muse' },
  { name: 'WorkBuddy', sub: 'WORKBUDDY', url: 'https://www.workbuddy.cn/', icon: 'ai-workbuddy' },
];

// Hero 真实关键词（替代旧站跑马灯的虚构技术栈）
export const keywords = ['研发 QA', 'GMP', 'Three.js', '数据可视化', '街头摄影', 'LO-FI', '珠海 · 横琴'];

// Now 近况（只写已知真实情况，更新时改日期）
export const now = {
  updated: '2027-01-01',
  items: [
    { title: '工作', body: '在横琴做研发 QA，日常与药品质量管理、法规培训材料打交道。' },
    { title: '这个网站', body: '个人站已用 Astro + TypeScript 重构并上线，含液态玻璃导航、Three.js 唱片机、GSAP 滚动叙事与时段氛围渐变。' },
    { title: '在做的小项目', body: 'GMP 交互式全库、太阳系可视化、day-news 日报与本站都已上线，作品页有在线链接与仓库。' },
    { title: '生活', body: '常住珠海，隔一两周去澳门走走；家里有一只老年拉布拉多，陪它慢慢过日子。' },
    { title: '在听', body: 'LO-FI 为主，混着 R&B、Rock 和 Jazz，深夜循环。' },
  ],
};

// Uses 装备（只写已知真实项）
export const uses: { group: string; items: { name: string; desc: string; url?: string }[] }[] = [
  {
    group: '摄影',
    items: [
      { name: 'iPhone 13 Pro', desc: '街头摄影主力，随手拍出电影感', url: 'https://support.apple.com/zh-cn/111871' },
      { name: '飓风相机 2.0', desc: '影视飓风的相机 App', url: 'https://www.ysjf.com/' },
    ],
  },
  {
    group: '日常设备',
    items: [
      { name: 'Apple Watch', desc: '健康与运动记录' },
      { name: 'Windows PC', desc: 'RTX 2060 独显，写代码与跑可视化' },
    ],
  },
  {
    group: '开发',
    items: [
      { name: 'TypeScript / Vite / Astro', desc: '网站与交互项目' },
      { name: 'Three.js / GLSL', desc: '3D 与可视化实验' },
      { name: 'React / GSAP / LeaferJS', desc: '液态玻璃岛、滚动叙事与 Canvas 动效' },
      { name: 'Python', desc: '脚本与数据处理' },
      { name: 'AI 工具链', desc: 'DeepSeek、ChatGPT、Gemini、Antigravity、Muse、WorkBuddy 轮换用' },
    ],
  },
];

// 足迹（城市级，不标实时位置）
export const places = ['珠海', '横琴', '澳门', '香港'];

// 友链/常读（单向推荐）
export const friendLinks = [
  { name: '阮一峰的网络日志', desc: '科技爱好者周刊', url: 'https://www.ruanyifeng.com/blog/' },
  { name: 'antfu.me', desc: 'Anthony Fu 的个人站，本站结构参考之一', url: 'https://antfu.me/' },
  { name: 'Maggie Appleton', desc: '数字花园范例', url: 'https://maggieappleton.com/' },
  { name: 'Sivers', desc: '/now 与 /uses 的发起者', url: 'https://sive.rs/' },
];
