// Hero 核心球：LeaferJS 绘制轨道环/粒子/发光核心，Ola 平滑鼠标视差
// 降级：prefers-reduced-motion 只画静态帧；初始化失败保留 CSS 兜底球
import { Leafer, Ellipse, Group, Path } from 'leafer-ui';
// @ts-expect-error ola 无类型声明
import Ola from 'ola';

let stage: HTMLElement | null = null;
let fallback: HTMLElement | null = null;
let teardown: (() => void) | null = null; // 重建/换页前清理上一实例的监听与画布

function init() {
  teardown?.(); teardown = null;
  stage = document.getElementById('coreStage');
  fallback = document.getElementById('coreFallback');
  if (!stage) return;
  const stageEl = stage;
  const size = Math.min(420, Math.max(280, stageEl.clientWidth));
  const leafer = new Leafer({ view: stageEl, width: size, height: size });
  const c = size / 2;
  const root = new Group({ x: c, y: c });
  leafer.add(root);

  // Smoke 弥散烟雾层（beta1.1.5）：几团柔边色雾在核心球后缓慢漂移，
  // 颜色跟当前时段走（清晨冷蓝/正午暖/黄昏紫粉/深夜深蓝），Leafer 绘制不靠 CSS 模糊
  const daypart = document.documentElement.dataset.daypart || 'dusk';
  const smokePalettes: Record<string, string[]> = {
    dawn: ['47,127,240', '165,218,255', '255,158,120'],
    noon: ['255,180,60', '255,116,23', '255,106,94'],
    dusk: ['150,100,255', '255,131,198', '109,141,255'],
    night: ['31,75,255', '146,228,255', '11,30,92'],
  };
  const smokeColors = smokePalettes[daypart] || smokePalettes.dusk;
  const smokeAlpha = document.documentElement.dataset.theme === 'light' ? 0.13 : 0.16;
  const smokes: { el: InstanceType<typeof Ellipse>; bx: number; by: number; phase: number; amp: number }[] = [];
  // 团心+半径都收在画布内（|x|+w/2<0.5），渐变到边已归零，不出硬裁切边
  const smokeDefs = [
    { x: -0.16, y: -0.13, w: 0.58, h: 0.42 },
    { x: 0.18, y: -0.04, w: 0.54, h: 0.4 },
    { x: -0.04, y: 0.17, w: 0.64, h: 0.44 },
    { x: 0.13, y: 0.24, w: 0.46, h: 0.34 },
    { x: -0.22, y: 0.1, w: 0.42, h: 0.32 },
  ];
  smokeDefs.forEach((d, i) => {
    const rgb = smokeColors[i % smokeColors.length];
    const el = new Ellipse({
      around: 'center', width: size * d.w, height: size * d.h,
      x: size * d.x, y: size * d.y,
      fill: { type: 'radial', stops: [
        { offset: 0, color: `rgba(${rgb},${smokeAlpha})` },
        { offset: 0.6, color: `rgba(${rgb},${smokeAlpha * 0.45})` },
        { offset: 1, color: `rgba(${rgb},0)` },
      ] },
    });
    root.add(el);
    smokes.push({ el, bx: size * d.x, by: size * d.y, phase: i * 1.7, amp: size * 0.03 });
  });

  // 环境光晕（径向渐变大圆，颜色跟时段烟雾同族）
  root.add(new Ellipse({
    around: 'center', width: size * 0.96, height: size * 0.96,
    fill: { type: 'radial', stops: [
      { offset: 0, color: `rgba(${smokeColors[0]},0.30)` },
      { offset: 0.55, color: `rgba(${smokeColors[1]},0.12)` },
      { offset: 1, color: 'rgba(0,0,0,0)' },
    ] },
  }));

  // 星点层（原 CSS body 星点升级进 Leafer 同画布：逐颗闪烁，零额外体积）
  const stars: { el: InstanceType<typeof Ellipse>; phase: number; base: number }[] = [];
  let seed = 42; // 固定种子，每次打开星图一致
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 72; i++) {
    const r = size * (0.18 + rand() * 0.32);
    const a = rand() * Math.PI * 2;
    const d = 1 + rand() * 2.2;
    const light = document.documentElement.dataset.theme === 'light';
    const el = new Ellipse({
      around: 'center', width: d, height: d,
      x: Math.cos(a) * r, y: Math.sin(a) * r,
      fill: (light ? ['#7c3aed', '#3450c8', '#c2187a'] : ['#ffffff', '#cdd8ff', '#ffd7ef'])[i % 3],
      opacity: 0.7,
    });
    root.add(el);
    stars.push({ el, phase: rand() * Math.PI * 2, base: 0.35 + rand() * 0.55 });
  }

  // 三层虚线轨道环（旧站标志），不同半径/颜色/转速
  const rings: { el: InstanceType<typeof Ellipse>; speed: number }[] = [];
  const ringDefs = [
    { r: 0.46, color: 'rgba(109,141,255,0.85)', dash: [7, 9], speed: 0.05 },
    { r: 0.38, color: 'rgba(169,123,255,0.8)', dash: [16, 12], speed: -0.035 },
    { r: 0.30, color: 'rgba(255,131,198,0.65)', dash: [3, 10], speed: 0.08 },
  ];
  for (const d of ringDefs) {
    const el = new Ellipse({
      around: 'center', width: size * d.r * 2, height: size * d.r * 2,
      stroke: d.color, strokeWidth: 1.6, dashPattern: d.dash, fill: 'rgba(0,0,0,0)',
    });
    root.add(el);
    rings.push({ el, speed: d.speed });
  }

  // 轨道粒子（沿环公转的小光点）
  const particles: { el: InstanceType<typeof Ellipse>; r: number; a: number; speed: number }[] = [];
  const pColors = ['#8fb0ff', '#c3a2ff', '#ff9ed2', '#ffffff'];
  for (let i = 0; i < 26; i++) {
    const r = size * (0.30 + (i % 3) * 0.08);
    const el = new Ellipse({
      around: 'center', width: i % 5 === 0 ? 5 : 3, height: i % 5 === 0 ? 5 : 3,
      fill: pColors[i % pColors.length], opacity: 0.9,
    });
    root.add(el);
    particles.push({ el, r, a: (i / 26) * Math.PI * 2, speed: 0.0016 + (i % 3) * 0.0007 });
  }

  // 核心球（深色球体 + 高光）与芯片图标（Path 绘制）
  const coreR = size * 0.135;
  root.add(new Ellipse({
    around: 'center', width: coreR * 2, height: coreR * 2,
    fill: { type: 'radial', stops: [
      { offset: 0, color: '#2a2c4a' }, { offset: 0.7, color: '#14152a' }, { offset: 1, color: '#08091a' },
    ] },
    stroke: 'rgba(169,123,255,0.55)', strokeWidth: 1.2,
    shadow: { x: 0, y: 0, blur: 42, color: 'rgba(150,100,255,0.65)' },
  }));
  const s = coreR / 24; // 芯片图标缩放
  const chip = new Path({
    path: 'M-9,-9 H9 V9 H-9 Z M-4,-4 H4 V4 H-4 Z M-9,-4 H-14 M-9,0 H-14 M-9,4 H-14 M9,-4 H14 M9,0 H14 M9,4 H14 M-4,-9 V-14 M0,-9 V-14 M4,-9 V-14 M-4,9 V14 M0,9 V14 M4,9 V14',
    stroke: '#c3a2ff', strokeWidth: 1.8 / s, fill: 'rgba(0,0,0,0)',
    scaleX: s, scaleY: s,
  });
  root.add(chip);

  fallback?.remove(); // Leafer 就绪，撤下 CSS 兜底

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const place = () => particles.forEach((p) => {
    p.el.x = Math.cos(p.a) * p.r;
    p.el.y = Math.sin(p.a) * p.r * 0.96;
  });
  place();
  if (reduced) { teardown = () => leafer.destroy(); return; } // 静态帧

  // Ola 平滑视差：鼠标位置 -> 核心组偏移（motion-libs-extra）
  const pos = Ola({ x: 0, y: 0 });
  stageEl.addEventListener('pointermove', (ev) => {
    const rect = stageEl.getBoundingClientRect();
    pos.set({
      x: ((ev.clientX - rect.left) / rect.width - 0.5) * 22,
      y: ((ev.clientY - rect.top) / rect.height - 0.5) * 16,
    });
  });
  stageEl.addEventListener('pointerleave', () => pos.set({ x: 0, y: 0 }));

  let raf = 0;
  const tick = (now: number) => {
    // 烟雾慢漂：正弦位移，周期十几秒，不抢核心球
    smokes.forEach((sm) => {
      sm.el.x = sm.bx + Math.sin(now / 5200 + sm.phase) * sm.amp;
      sm.el.y = sm.by + Math.cos(now / 6800 + sm.phase) * sm.amp * 0.7;
    });
    stars.forEach((st) => { st.el.opacity = st.base * (0.65 + 0.35 * Math.sin(now / 900 + st.phase)); });
    rings.forEach((r) => { r.el.rotation = ((r.el.rotation || 0) + r.speed) % 360; });
    particles.forEach((p) => { p.a += p.speed; });
    place();
    root.x = c + pos.x;
    root.y = c + pos.y;
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  // 离开视口暂停，省电
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !raf) raf = requestAnimationFrame(tick);
    if (!e.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; }
  });
  io.observe(stageEl);
  teardown = () => { cancelAnimationFrame(raf); io.disconnect(); leafer.destroy(); };
}

function boot() {
  const el = document.getElementById('coreStage');
  if (!el || el.dataset.done) return;
  el.dataset.done = '1';
  try { init(); } catch { /* 失败保留 CSS 兜底球 */ }
  // 窗口尺寸明显变化或切主题时重建（画布尺寸与星点颜色都跟当前状态走）
  let lastW = el.clientWidth;
  let timer: number | undefined;
  const rebuild = () => {
    if (!document.getElementById('coreStage')) return;
    el.querySelectorAll('canvas').forEach((c) => c.remove());
    try { init(); } catch { /* 失败保留现状 */ }
  };
  addEventListener('resize', () => {
    if (Math.abs(el.clientWidth - lastW) < 40) return;
    lastW = el.clientWidth;
    clearTimeout(timer);
    timer = window.setTimeout(rebuild, 250);
  }, { passive: true });
  new MutationObserver(() => rebuild()).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme', 'data-daypart'], // 切主题/跨时段都重建，烟雾与星点颜色跟上
  });
}
document.addEventListener('astro:page-load', boot);
boot();
