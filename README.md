<div align="center">

<img src="public/images/animoji.webp" alt="梁铭恩的 Animoji" width="140" />

# Ethan's Web

梁铭恩（Ethan）的个人网站。白天在横琴做研发 QA，晚上写点小东西。

[中文](README.md) · [English](README.en.md)

线上地址：https://ethanliang.go.altare.global
备份镜像：https://ethanliang21.github.io/Ethan-s-Web/
自己的域名 ethanliang.is-a.dev 还在审核，过了就换过去。

</div>

## 这站有什么

- 首页：我是谁、最近在干嘛、几个真做过的作品，还有音乐、摄影、游戏这些兴趣
- 作品：每个项目单独一页，写清当时想解决什么、怎么做、结果如何
- 近况 / 装备：最近的状态和日常用的设备软件，不定期更新
- 摄影：街头摄影的入口，照片还在挑，先放着
- Playground：太阳系、黑洞这些小实验的入口

深色是默认的样子，像素字体加蓝紫粉渐变，是我一直用的风格。浅色也能切。按 ⌘K 可以搜页面。

## 怎么跑起来

```bash
npm install
npm run dev      # 本地预览
npm run build    # 构建，产物在 dist/
npm run preview  # 预览构建结果
npm run check    # 类型检查
npm run lint     # oxlint
```

## 技术

- Astro 7 + TypeScript，静态输出。构建走 Rust 工具链，几秒完事
- 导航和兴趣卡的液态玻璃是官方组件，只在需要的地方用 React 小岛，整站不是 React 应用
- 首页核心球、作品图解和音乐声浪用 LeaferJS 画，唱片机是 Three.js 真 3D 建模，都懒加载、离屏就停，不费电
- 字体本地托管（Orbitron / DotGothic16 / JetBrains Mono / Rajdhani），不连外面的 CDN
- Tailwind 只给玻璃组件用，没带 preflight，不会污染全站样式

## 改内容改哪

- `src/data/site.ts`：链接、近况、装备、友链都在这一个文件，改内容先翻这里
- `src/content/works/*.md`：一个作品一个 md，加文件就自动多一页
- `src/pages/`：各页面。首页是 `index.astro`，作品列表和详情在 `works/`
- `src/components/`：导航、兴趣卡、图解，`liquid-glass/` 里是官方组件，别手改
- `src/styles/global.css`：全站样式和颜色变量
- `public/`：图片、favicon、OG 图，都放本地，不热链别人的图

## 部署

代码放 GitHub，推 main 就自动上线：

- Altare（主站）：Node 24，`npm ci` → `npm run build` → `serve dist`
- GitHub Pages（备份）：Actions 里构建部署，顺带跑 check 和 lint

## 还没弄完的

- 微信二维码：旧站那张图查过了，根本不是二维码，是一张股票截图。等我拍张真的再放，位置在 `src/data/site.ts` 的 `wechatQr`
- 摄影页的照片还没选

## 版本

现在是 beta1.1.3（beta1.1.1 已上线，1.1.2/1.1.3 本地版待发布）。改了什么看 [UPDATE-HISTORY.md](UPDATE-HISTORY.md)，写得比较口语，别介意。
