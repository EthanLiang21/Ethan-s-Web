// 苹果声浪式波形（LeaferJS Canvas）：圆头竖条中心对称、已播渐变亮起带进度、
// 播放时每根条按正弦相位平滑律动（比 CSS scaleY 更接近 Apple Music 的声浪感）。
// beta1.1.5 加 Silk 丝绸质感：竖条后一条半透明渐变丝带随播放波浪起伏，
// 已播条带流动光泽。leafer-ui 与 Hero 共用 chunk，动态 import 不新增首屏体积；失败回退 CSS 条。
import { useEffect, useRef, useState } from 'react';

const WAVE = [35, 55, 80, 45, 95, 60, 40, 75, 100, 50, 85, 65, 38, 70, 92, 48, 78, 58, 88, 42, 66, 98, 52, 72, 44, 84, 62, 36, 76, 90, 54, 68, 46, 82, 58, 94, 40, 74, 64, 86, 50, 70, 38, 80, 56, 96, 48, 66];

// 已播条颜色：蓝 -> 紫 -> 粉沿进度渐变（本站渐变色）；sheen 为 Silk 流动光泽提亮量
function playedColor(t: number, sheen = 0): string {
  const stops = [[79, 124, 255], [169, 123, 255], [255, 122, 217]];
  const a = stops[t < 0.5 ? 0 : 1];
  const b = stops[t < 0.5 ? 1 : 2];
  const k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  const c = a.map((v, i) => Math.min(255, Math.round(v + (b[i] - v) * k + sheen)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export default function WaveformLeafer({ playing, progress }: { playing: boolean; progress: number }) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const stateRef = useRef({ playing, progress });
  stateRef.current = { playing, progress };
  const [failed, setFailed] = useState(false);
  const kickRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const { Leafer, Rect, Path } = await import('leafer-ui');
        if (disposed) return;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const height = 52;
        let width = host.clientWidth || 560;
        const leafer = new Leafer({ view: host, width, height });
        // Silk 丝带：竖条后一条宽描边渐变波浪，播放时起伏、暂停静止垂落
        const silk = new Path({
          stroke: { type: 'linear', from: 'left', to: 'right', stops: [
            { offset: 0, color: 'rgba(79,124,255,0)' },
            { offset: 0.25, color: 'rgba(79,124,255,0.35)' },
            { offset: 0.55, color: 'rgba(169,123,255,0.38)' },
            { offset: 0.85, color: 'rgba(255,122,217,0.32)' },
            { offset: 1, color: 'rgba(255,122,217,0)' },
          ] },
          strokeWidth: 11, strokeCap: 'round', fill: 'rgba(0,0,0,0)',
        });
        leafer.add(silk);
        const bars = WAVE.map(() => {
          const bar = new Rect({ cornerRadius: 99 });
          leafer.add(bar);
          return bar;
        });

        const draw = (now: number) => {
          const { playing: isPlaying, progress: prog } = stateRef.current;
          const light = document.documentElement.dataset.theme === 'light';
          const gap = 3;
          const bw = Math.max(3, Math.min(5, (width - gap * (WAVE.length - 1)) / WAVE.length));
          const total = bw * WAVE.length + gap * (WAVE.length - 1);
          const x0 = (width - total) / 2;
          // Silk 丝带路径：平滑正弦波，播放时相位流动、幅度呼吸；暂停/减动效静止
          const silkAmp = isPlaying && !reduced ? 9 + 3 * Math.sin(now / 1100) : 5;
          const silkPhase = isPlaying && !reduced ? now / 620 : 0.8;
          const pts: [number, number][] = [];
          for (let i = 0; i <= 24; i++) {
            const t = i / 24;
            pts.push([x0 + t * total, height / 2 + Math.sin(t * Math.PI * 3.2 + silkPhase) * silkAmp * Math.sin(t * Math.PI)]);
          }
          silk.path = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
          silk.opacity = isPlaying ? 1 : 0.55;
          bars.forEach((bar, i) => {
            const base = (WAVE[i] / 100) * (height - 6);
            // 播放律动：正弦相位错开，幅度缓起缓落；暂停时回到原始高度
            const amp = isPlaying && !reduced
              ? 0.68 + 0.32 * Math.sin(now / 340 + i * 0.55) * Math.sin(now / 910 + i * 0.21)
              : 1;
            const h = Math.max(5, base * amp);
            bar.x = x0 + i * (bw + gap);
            bar.y = (height - h) / 2;
            bar.width = bw;
            bar.height = h;
            // Silk 光泽：一道亮纹沿已播条流动（播放时），像丝绸反光扫过
            const sheen = isPlaying && !reduced
              ? Math.max(0, Math.sin(now / 520 - i * 0.42)) ** 3 * 52
              : 0;
            bar.fill = i / WAVE.length <= prog
              ? playedColor(i / WAVE.length, sheen)
              : light ? 'rgba(90,100,140,.38)' : 'rgba(160,168,205,.38)';
          });
        };

        let raf = 0;
        let visible = true;
        // 只在播放时跑 rAF；暂停画一帧就停，不空转耗电
        const loop = (now: number) => {
          if (disposed || !visible) return;
          draw(now);
          if (stateRef.current.playing) raf = requestAnimationFrame(loop);
        };
        const kick = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
        kickRef.current = kick;
        const io = new IntersectionObserver(([e]) => {
          visible = e.isIntersecting;
          if (visible && !disposed) kick();
          else cancelAnimationFrame(raf);
        });
        io.observe(host);
        // 主题切换时未播条颜色要跟着变，补画一帧
        const themeObs = new MutationObserver(() => { if (visible) draw(performance.now()); });
        themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        const ro = new ResizeObserver(() => {
          width = host.clientWidth || width;
          leafer.width = width;
          draw(performance.now());
        });
        ro.observe(host);
        draw(performance.now());

        cleanup = () => {
          themeObs.disconnect();
          io.disconnect();
          ro.disconnect();
          cancelAnimationFrame(raf);
          leafer.destroy();
        };
      } catch {
        if (!disposed) setFailed(true);
      }
    })();

    return () => { disposed = true; cleanup?.(); };
  }, []);

  useEffect(() => { kickRef.current?.(); }, [playing, progress]);

  if (failed) {
    // 降级：CSS 圆头条（与 Canvas 版同视觉）
    return (
      <span className="waveform-fallback" aria-hidden="true">
        {WAVE.map((h, i) => (
          <i key={i} className={i / WAVE.length <= progress ? 'played' : ''} style={{ height: `${h}%` }} />
        ))}
      </span>
    );
  }
  return <span className="waveform-canvas" ref={hostRef} aria-hidden="true" />;
}
