// GSAP 滚动叙事（beta1.1.6）：hero 视差 / 数字计数 / 作品卡 stagger /
// 区块标题显现 / 跑马灯随滚动速度微调。
// 懒加载：空闲时才动态 import，首屏不背这个包；reduced-motion 直接不下载、
// 保持原 CSS reveal 静态呈现。GSAP 只接管带 .gsap-managed 的元素，
// 其余 .reveal 仍走 Base.astro 的 IntersectionObserver，两边不打架。
// 改动效幅度改下面各 tween 的 y / duration 即可；新增区块想入场，
// 给元素加 class="reveal gsap-managed"（标题类）或 work-card 同理。

type Cleanup = () => void;
let tickFn: (() => void) | null = null; // 跑马灯速度插值，清理时要手动摘
let cleanup: Cleanup | null = null;
let booting = false;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

async function init() {
  if (cleanup || booting || reduced()) return;
  // 只在有叙事元素的页面加载（首页 / 作品页），其它页零成本
  if (!document.querySelector('.hero, .works-grid')) return;
  booting = true;
  try {
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]);
    if (reduced()) return; // 下载期间用户改了系统设置也尊重
    gsap.registerPlugin(ScrollTrigger);
    // 告诉 CSS：.gsap-managed 的入场归 GSAP，关掉 CSS reveal 动画防双 transform
    document.documentElement.classList.add('gsap-on');

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // ---- Hero 视差：标题三行/副文/按钮/数字/核心球分层位移，scrub 跟滚动 ----
      // 手机幅度减半，不 pin、不劫持滚动，真机不卡
      mm.add(
        { desktop: '(min-width: 901px)', mobile: '(max-width: 900px)' },
        (context) => {
          const k = context.conditions?.mobile ? 0.45 : 1;
          if (!document.querySelector('.hero')) return;
          const tl = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 },
          });
          tl.to('.eyebrow-pill', { y: -14 * k, opacity: 0.35 }, 0)
            .to('.hero h1 .line-name', { y: -30 * k }, 0)
            .to('.hero h1 .line-grad', { y: -56 * k }, 0)
            .to('.hero h1 .line-cn', { y: -78 * k }, 0)
            .to('.hero-sub', { y: -22 * k, opacity: 0.55 }, 0)
            .to('.hero-actions', { y: -10 * k }, 0)
            .to('.hero-stats', { y: 12 * k }, 0)
            .to('.hero-keywords', { y: 24 * k, opacity: 0.5 }, 0)
            // 核心球反向慢移 + 微缩，拉开和标题的纵深（不旋转，免得看着歪）
            .to('#coreStage', { y: 64 * k, scale: 0.96, opacity: 0.85 }, 0);
        }
      );

      // ---- 数字滚动计数：1311 / 4 / 2026，进视口滚一次，终值与原文逐字一致 ----
      document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
        const end = Number(el.dataset.count);
        const from = Number(el.dataset.countFrom || 0);
        const finalText = el.textContent || String(end);
        const obj = { v: from };
        el.textContent = from.toLocaleString('en-US'); // 先落到起点，免得终值闪一下再倒回去数
        gsap.to(obj, {
          v: end,
          duration: 1.4,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          onStart: () => el.setAttribute('aria-hidden', 'true'), // 滚动中的中间值别让读屏念
          onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString('en-US'); },
          onComplete: () => { el.textContent = finalText; el.removeAttribute('aria-hidden'); },
        });
      });

      // ---- 区块标题显现：子元素错峰上浮（已播过 CSS reveal 的不重播） ----
      document.querySelectorAll<HTMLElement>('.sec-head.gsap-managed, .page-hero.gsap-managed')
        .forEach((head) => {
          if (head.classList.contains('in')) return;
          gsap.from(head.children, {
            y: 26, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out',
            clearProps: 'transform,opacity', // 播完清 inline，不压 hover/链接样式
            scrollTrigger: { trigger: head, start: 'top 86%', once: true },
          });
        });

      // ---- 作品卡滚动入场 stagger：同批进视口的依次浮起 ----
      const cards = gsap.utils.toArray<HTMLElement>('.work-card.gsap-managed')
        .filter((c) => !c.classList.contains('in'));
      if (cards.length) {
        gsap.set(cards, { y: 36, opacity: 0 });
        ScrollTrigger.batch(cards, {
          start: 'top 88%',
          once: true,
          onEnter: (batch) => gsap.to(batch, {
            y: 0, opacity: 1, duration: 0.65, stagger: 0.09, ease: 'power3.out',
            clearProps: 'transform,opacity', overwrite: true,
          }),
        });
      }

      // ---- 跑马灯：GSAP 接管循环，滚动越快转得越快，停下慢慢回常速 ----
      const track = document.querySelector<HTMLElement>('.marquee .track');
      if (track) {
        track.classList.add('gsap-marquee'); // CSS 关掉原 keyframes，防双动画
        const loop = gsap.to(track, {
          xPercent: -50, duration: 38, ease: 'none', repeat: -1,
        });
        const speed = { target: 1 };
        let hovering = false;
        const marquee = track.closest('.marquee');
        marquee?.addEventListener('mouseenter', () => { hovering = true; speed.target = 0; });
        marquee?.addEventListener('mouseleave', () => { hovering = false; speed.target = 1; });
        ScrollTrigger.create({
          onUpdate: (self) => {
            if (hovering) return;
            // 速度微调封顶 3.2 倍，向下滚加速、向上滚减速到近停，不反转免得晕
            const v = gsap.utils.clamp(-0.6, 2.6, self.getVelocity() / 450);
            speed.target = 1 + v;
            gsap.to(speed, { target: 1, duration: 1.1, ease: 'power2.out', overwrite: 'auto', delay: 0.25 });
          },
        });
        tickFn = () => {
          loop.timeScale(gsap.utils.interpolate(loop.timeScale(), speed.target, 0.09));
        };
        gsap.ticker.add(tickFn);
      }
    });

    cleanup = () => {
      if (tickFn) { gsap.ticker.remove(tickFn); tickFn = null; }
      ctx.revert(); // 杀全部 tween/ScrollTrigger 并还原 inline 样式
      document.documentElement.classList.remove('gsap-on');
      cleanup = null;
    };
  } catch {
    // GSAP 加载失败：什么都不做，原 CSS reveal 照常工作
  } finally {
    booting = false;
  }
}

// 空闲再加载，不抢首屏；不支持 requestIdleCallback 的浏览器退到延时
function boot() {
  if (reduced()) return;
  if ('requestIdleCallback' in window) requestIdleCallback(() => void init(), { timeout: 1500 });
  else setTimeout(() => void init(), 350);
}

boot();
// View Transitions：换页前清理旧触发器，落到新页后按需重建
document.addEventListener('astro:before-swap', () => cleanup?.());
document.addEventListener('astro:page-load', boot);
