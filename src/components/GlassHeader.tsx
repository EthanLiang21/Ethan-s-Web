// beta1.1：顶部液态玻璃岛（Ethan 圈图指定）
// 桌面：官方 GlassTabBar 透镜导航；主题/汉堡：官方 GlassButton 圆钮。
// 官方组件在 liquid-glass/ 内零改动，只用 props/className 定制（红线）。
import { useEffect, useState } from 'react';
import { GlassTabBar, GlassTabBarPanel } from '@/components/liquid-glass/glass-tab-bar';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassMenu, GlassMenuContent, GlassMenuItem, GlassMenuTrigger } from '@/components/liquid-glass/glass-menu';

// 内联 SVG 图标（同一家族：24 viewBox、1.8 描边、圆头）
const I = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const items = [
  { value: '/', label: '首页', icon: <I d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" /> },
  { value: '/works/', label: '作品', icon: <I d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 9h16M9 9v11" /> },
  { value: '/now/', label: '近况', icon: <I d="M12 21a9 9 0 1 1 9-9M12 7v5l3 3M21 3v4h-4" /> },
  { value: '/uses/', label: '装备', icon: <I d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3z" /> },
  { value: '/photos/', label: '摄影', icon: <I d="M4 8h3l2-3h6l2 3h3v11H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" /> },
  { value: '/about/', label: '关于', icon: <I d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /> },
];

export default function GlassHeader({ current }: { current: string }) {
  const value = items.some((i) => i.value === current) ? current : undefined;
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [menuOpen, setMenuOpen] = useState(false);

  // 挂载后与 head 内联脚本定的主题同步（View Transitions 换页会重挂载）
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  }, []);

  const toggleTheme = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch { /* 隐私模式忽略 */ }
    setTheme(next);
  };


  return (
    <>
      <div className="glass-nav-wrap">
        <GlassTabBar
          items={items}
          aria-label="主导航"
          value={value}
          lens="liquid"
          surface="liquid"
          tint={theme === 'dark' ? 0.55 : 0.35}
          blur={2}
          optics={theme === 'dark'
            ? { tintColor: 'rgba(10,11,20,.72)', light: 0.45, rim: 0.7, fresnel: 0.5, reflection: 0.4, caustic: 0.4, inner: 0.6 }
            : { tintColor: 'rgba(247,248,252,.55)', light: 0.7, rim: 0.8, fresnel: 0.7, reflection: 0.6 }}
          style={{
            '--tab-bar-accent': theme === 'dark' ? '#c3a2ff' : '#7c3aed',
            '--glass-tint': theme === 'dark' ? 'rgba(10,11,20,.72)' : 'rgba(247,248,252,.55)',
          } as React.CSSProperties}
          onValueChange={(v) => { if (v !== current) location.href = v; }}
        >
          {items.map((item) => (
            <GlassTabBarPanel key={item.value} value={item.value} className="sr-only">
              {item.label}
            </GlassTabBarPanel>
          ))}
        </GlassTabBar>
      </div>
      <GlassButton
        id="themeToggle"
        size="lg"
        surface="liquid"
        tint={theme === 'dark' ? 0.55 : 0.35}
        style={{ '--glass-tint': theme === 'dark' ? 'rgba(10,11,20,.72)' : 'rgba(247,248,252,.55)' } as React.CSSProperties}
        className="glass-round-btn"
        aria-label={theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}
        onClick={toggleTheme}
      >
        {theme === 'dark'
          ? <I d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          : <I d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />}
      </GlassButton>
      {/* 手机汉堡：官方 GlassMenu，按钮玻璃长成菜单（grow），关闭缩回按钮 */}
      <GlassMenu surface="liquid" onOpenChange={setMenuOpen}>
        <GlassMenuTrigger
          id="menuBtn"
          className="glass-round-btn glass-menu-btn"
          aria-label={menuOpen ? '关闭菜单' : '打开菜单'}
        >
          <span className={`burger${menuOpen ? ' open' : ''}`} aria-hidden="true"><i /><i /><i /></span>
        </GlassMenuTrigger>
        <GlassMenuContent align="end" sideOffset={10} className="glass-menu-panel">
          {items.map((item) => (
            <GlassMenuItem
              key={item.value}
              className={item.value === current ? 'glass-menu-current' : undefined}
              onSelect={() => { if (item.value !== current) location.href = item.value; }}
            >
              {item.icon}
              {item.label}
            </GlassMenuItem>
          ))}
        </GlassMenuContent>
      </GlassMenu>
    </>
  );
}
