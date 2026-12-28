# Ethan's Web（beta1.1 候选，未发布）

梁铭恩 Ethan 的个人网站。从单文件 HTML（beta0.5）重构为 Astro + TypeScript 工程。

线上现版：https://ethanliang.go.altare.global    （beta0.5）
正式域名：https://ethanliang.is-a.dev   （申请审核中）

## 本地开发

```bash
npm install
npm run dev      # 开发预览
npm run build    # 构建到 dist/
npm run preview  # 预览构建结果
npm run check    # 类型检查
```

## 部署到 Altare（验收通过后）

- 来源：GitHub 仓库 EthanLiang21/Ethan-s-Web（代码源头在 GitHub，服务器跑部署副本）
- 运行时：Static site
- Install command：`npm install`
- Build command：`npm run build`
- Output / 发布目录：`dist`
- 分支：main；push 后 Altare 自动构建上线
- 自定义域名：ethanliang.is-a.dev（CNAME → edge.go.altare.global，控制台已添加待 DNS 生效）

## 结构

- `src/data/site.ts`：链接/近况/装备/友链等数据中枢，改内容先改这里
- `src/content/works/*.md`：作品（新增作品加一个 md 即可，自动生成列表与详情页）
- `src/pages/`：首页、works、now、uses、photos、playground、about、links、changelog、colophon、404、RSS、llms.txt
- `src/styles/global.css`：设计 tokens 与全站样式（浅蓝白玻璃 + 蓝紫点缀）
- `public/`：favicon、OG 图、robots.txt、实验截图（全部本地资产，无第三方热链）

## 待补

- 微信二维码真图（旧站外链图经核验是股票行情截图，非二维码）：放入 `public/images/wechat-qr.png` 后把 `src/data/site.ts` 的 `wechatQr` 改为该路径。
- 摄影页精选照片：Ethan 选图后放入 `public/images/photos/` 并在 photos 页启用画廊。
