<div align="center">

<img src="public/images/animoji.webp" alt="Ethan's Animoji" width="140" />

# Ethan's Web

Personal site of Liang Ming'en (Ethan). R&D QA in Hengqin by day, small side projects by night.

[中文](README.md) · [English](README.en.md)

Live: https://ethanliang.go.altare.global
Mirror: https://ethanliang21.github.io/Ethan-s-Web/
My own domain, ethanliang.is-a.dev, is still under review.

</div>

## What's here

- Home: who I am, what I'm up to, a few projects I actually built, plus music, photography and games
- Works: one page per project — the problem, how I did it, how it turned out
- Now / Uses: current status and the gear and apps I use, updated when I remember
- Photos: street photography. Still picking the shots, so it's mostly a placeholder for now
- Playground: little experiments like the solar system and black hole visualizers

Dark is the default look — pixel type, blue-violet-pink gradient. Light theme works too. Press ⌘K to jump around.

## Run it

```bash
npm install
npm run dev      # local preview
npm run build    # build into dist/
npm run preview  # preview the build
npm run check    # type check
npm run lint     # oxlint
```

## Stack

- Astro 7 + TypeScript, static output, Rust-based build tooling
- Liquid glass nav and interest cards are the official components, mounted as small React islands — the site itself isn't a React app
- LeaferJS draws the hero core, work-page diagrams and the music waveform; the turntable is a real Three.js 3D model. All lazy-loaded, paused off-screen
- Fonts are self-hosted (Orbitron / DotGothic16 / JetBrains Mono / Rajdhani), no CDN
- Tailwind is only there for the glass components, without preflight

## Where to edit

- `src/data/site.ts` — links, now, uses, friends. Start here for content changes
- `src/content/works/*.md` — one markdown file per project, pages are generated
- `src/pages/` — the pages; home is `index.astro`
- `src/components/` — header, interest cards, diagrams. `liquid-glass/` is upstream code, don't hand-edit
- `src/styles/global.css` — site styles and color tokens
- `public/` — images, favicon, OG image. All local, no hotlinking

## Deploy

Push to main and it goes live:

- Altare (main): Node 24, `npm ci` → `npm run build` → `serve dist`
- GitHub Pages (mirror): built by Actions, which also runs check and lint

## Not done yet

- WeChat QR code: the old image turned out to be a stock chart screenshot, not a QR code. I'll add a real one later; the slot is `wechatQr` in `src/data/site.ts`
- Photos page still needs actual photos

## Version

Currently beta1.1.3 (beta1.1.1 is live; 1.1.2/1.1.3 are local, not yet released). See [UPDATE-HISTORY.md](UPDATE-HISTORY.md) for what changed.
