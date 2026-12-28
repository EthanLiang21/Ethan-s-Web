// beta1.1：兴趣/bento 卡改官方 GlassCard（非 live），并对照旧站恢复丢失元素
// 音乐卡：QQ/Apple Music 歌单玻璃按钮（真实品牌 logo）+ genre 标签 + EQ 动画；
// Spotify Favorite Songs 歌单（Ethan 2026-12-28 选定）。
// 摄影卡：iPhone/飓风相机 mini 链接带 logo；AI 卡：六工具带 logo 瓷砖。
import { useEffect, useState } from 'react';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import BrandIcon from './BrandIcon';
import Turntable3D from './Turntable3D';
import WaveformLeafer from './WaveformLeafer';
import { aiTools, music } from '../data/site';

// 内联 SVG 图标（与全站 Icon 同家族：24 viewBox、1.8 描边）
const I = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);


// 波形按钮自带进度状态：播放时每 100ms 只重渲染这一小块，不拖整墙 bento
function WaveformButton({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  // 苹果声浪式播放进度：播放时从左往右走满一首（约 36 秒一圈），已播部分亮起
  const [progress, setProgress] = useState(0.14);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setProgress((p) => (p + 0.1 / 36) % 1), 100);
    return () => clearInterval(t);
  }, [playing]);
  return (
    <button type="button" className={`waveform${playing ? ' playing' : ''}`} aria-label={playing ? '暂停波形律动' : '播放波形律动'} aria-pressed={playing} onClick={onToggle}>
      <WaveformLeafer playing={playing} progress={progress} />
    </button>
  );
}

export default function InterestCards() {
  const [playing, setPlaying] = useState(false);
  const [flash, setFlash] = useState(false);
  const [woofs, setWoofs] = useState(0);
  return (
    <div className="bento">
      <div className="card span2">
        <h3><I d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5" /> 本职 × 业余</h3>
        <p>白天是药品质量管理：MAH 主体责任、受托生产监督、法规培训。晚上是个人开发者：交互式报告、可视化、自动化脚本。两边共同点是——把复杂信息整理到一眼能懂。</p>
        <div className="day-night">
          <div><span className="dn-label">白天 · 横琴</span><div className="genre-tags"><span>研发 QA</span><span>GMP</span><span>法规培训</span></div></div>
          <div><span className="dn-label">晚上 · 珠海</span><div className="genre-tags"><span>Three.js</span><span>LeaferJS</span><span>数据可视化</span></div></div>
        </div>
      </div>

      {/* 音乐卡（旧站完整恢复：歌单链接+logo+标签+EQ；标题去掉 Synthwave 按 Ethan 偏好） */}
      <GlassCard surface="liquid" tint={0.5} blur={3} className="glass-interest-card span2 music-card card-music">
        <h3><I d="M12 21a9 9 0 1 1 9-9 9 9 0 0 1-9 9zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" /> 音乐 · LO-FI</h3>
        <p>从磁带底噪到合成器暖潮，R&amp;B 的慵懒律动、Rock 的失真音墙与 Jazz 的即兴呼吸在此交错。深夜循环，声音是最温柔的时光机。</p>
        <div className="genre-tags" aria-label="音乐风格">
          <span>R&amp;B / RNB</span><span>ROCK</span><span>JAZZ</span><span>LO-FI</span>
        </div>
        {/* 苹果声浪式波形：圆头竖条中心对称，已播亮、未播暗，播放时平滑律动 */}
        <WaveformButton playing={playing} onToggle={() => setPlaying(!playing)} />
        <div className="music-row">
          <div className="music-links">
            {music.map((m) => (
              <GlassButton key={m.name} asChild size="md" surface="liquid" className={`music-link-btn brand-${m.icon}`}>
                <a href={m.url} target="_blank" rel="noopener noreferrer" aria-label={`在 ${m.name} 打开歌单`}>
                  <BrandIcon name={m.icon} size={20} /> {m.name}
                </a>
              </GlassButton>
            ))}
          </div>
          {/* 真 3D 唱片机（Three.js 建模）：点击播放/暂停，唱臂落针/抬起，波形联动 */}
          <Turntable3D playing={playing} onToggle={() => setPlaying(!playing)} />
        </div>
      </GlassCard>

      <GlassCard surface="liquid" tint={0.5} blur={3} className="glass-interest-card card-photo">
        <h3><I d="M12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM4 8h3l2-3h6l2 3h3v11H4z" /> 街头摄影</h3>
        <p>随手拍出电影感，常拍珠海、澳门的街角与夜色。</p>
        <button type="button" className={`viewfinder${flash ? ' flash' : ''}`} aria-label="取景框，点击快门" onClick={() => { setFlash(true); setTimeout(() => setFlash(false), 450); }}><span>REC ●</span><i className="focus-ring" aria-hidden="true" /></button>
        <div className="mini-links">
          <a className="device-iphone" href="https://support.apple.com/zh-cn/111871" target="_blank" rel="noopener noreferrer">
            <BrandIcon name="dev-iphone" size={22} />
            <span>iPhone 13 Pro<small>Apple · 官方技术规格</small></span>
          </a>
          <a className="device-storm" href="https://www.ysjf.com/" target="_blank" rel="noopener noreferrer">
            <BrandIcon name="dev-storm" size={22} />
            <span>飓风相机 2.0<small>影视飓风 · 官网</small></span>
          </a>
        </div>
        <p><a href="/photos/">摄影页 →</a></p>
      </GlassCard>

      <GlassCard surface="liquid" tint={0.5} blur={3} className="glass-interest-card card-game">
        <h3><I d="M6 9h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L15 15H9l-1.6 1.8A3 3 0 0 1 2 15v-2a4 4 0 0 1 4-4zM7 12h.01M17 12h.01" /> 独立游戏</h3>
        <p>Hollow Knight // 速通挑战中；英雄联盟也打，WeGame 启动。</p>
        <div className="pixel-row" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
        <div className="genre-tags"><span>Hollow Knight</span><span>英雄联盟</span><span>WeGame</span></div>
      </GlassCard>

      <GlassCard surface="liquid" tint={0.5} blur={3} className="glass-interest-card card-ai">
        <h3>AI &amp; Tools</h3>
        <div className="mini-links">
          {aiTools.map((t) => (
            <a key={t.name} href={t.url} target="_blank" rel="noopener noreferrer">
              <span className={`brand-tile sm tile-${t.icon}`}><BrandIcon name={t.icon} size={20} /></span>
              <span>{t.name}<small>{t.sub}</small></span>
            </a>
          ))}
        </div>
        <p className="terminal-line">&gt; 轮换着用，哪个顺手用哪个<span className="cursor-blink">_</span></p>
      </GlassCard>

      <div className="card card-dog">
        <button type="button" className="dog-btn" aria-label="点一点拉布拉多" onClick={() => setWoofs(woofs + 1)}>
          <img src="/images/labrador-q.webp" alt="黑色老年拉布拉多 Q 版头像，白胡子" width="72" height="72" loading="lazy" />
          {woofs > 0 && <span className="woof" key={woofs}>汪！♥</span>}
        </button>
        <h3>家里还有一只拉布拉多</h3>
        <p>老年黑色拉布拉多，陪了家里很多年。遛狗、给它配营养，是日常的一部分。</p>
        <div className="genre-tags"><span>老年犬</span><span>营养照护</span><span>点它会汪</span></div>
      </div>
    </div>
  );
}
