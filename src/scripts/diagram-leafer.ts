// 项目图解星图：LeaferJS 节点连线，悬停/点击节点同步 DOM 说明
// DOM 按钮保留为无障碍与 JS 失效兜底，Canvas 只做视觉增强
import { Leafer, Ellipse, Line, Text, PointerEvent } from 'leafer-ui';

function bootDiagram() {

document.querySelectorAll<HTMLElement>('.diagram').forEach((fig) => {
  const mount = fig.querySelector<HTMLElement>('.diagram-canvas');
  const buttons = [...fig.querySelectorAll<HTMLButtonElement>('.diagram-node')];
  if (!mount || !buttons.length || fig.dataset.done) return;
  fig.dataset.done = '1';
  try {
    const width = Math.min(680, mount.clientWidth || 680);
    const height = 150;
    const leafer = new Leafer({ view: mount, width, height });
    const n = buttons.length;
    const pts = buttons.map((_, i) => ({
      x: 60 + (i * (width - 120)) / Math.max(1, n - 1),
      y: height / 2 + (i % 2 === 0 ? -34 : 34),
    }));
    // 连线（虚线轨道感）
    for (let i = 0; i < n - 1; i++) {
      leafer.add(new Line({
        points: [pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y],
        stroke: 'rgba(169,123,255,0.55)', strokeWidth: 1.4, dashPattern: [5, 6],
      }));
    }
    const colors = ['#6d8dff', '#a97bff', '#ff83c6', '#8fb0ff', '#c3a2ff'];
    const dots: InstanceType<typeof Ellipse>[] = [];
    pts.forEach((pt, i) => {
      const dot = new Ellipse({
        around: 'center', x: pt.x, y: pt.y, width: 20, height: 20,
        fill: '#14152a', stroke: colors[i % colors.length], strokeWidth: 2.2,
        cursor: 'pointer',
        shadow: { x: 0, y: 0, blur: 16, color: colors[i % colors.length] },
      });
      const label = new Text({
        x: pt.x - 50, y: pt.y + (i % 2 === 0 ? -34 : 18), width: 100,
        text: buttons[i].textContent?.trim() || '', fontSize: 13,
        fill: getComputedStyle(document.documentElement).getPropertyValue('--ink-2').trim() || '#b6b9c9',
        textAlign: 'center',
      });
      const activate = () => {
        dots.forEach((d, j) => { d.width = d.height = j === i ? 28 : 20; });
        fig.dispatchEvent(new CustomEvent('diagram-activate', { detail: i })); // 同步 DOM 说明，不触发跳转
      };
      dot.on(PointerEvent.ENTER, activate);
      dot.on(PointerEvent.TAP, activate);
      leafer.add(dot);
      leafer.add(label);
      dots.push(dot);
    });
    mount.removeAttribute('hidden');
  } catch { /* 失败则只显示 DOM 节点 */ }
});

}
document.addEventListener('astro:page-load', bootDiagram);
bootDiagram();
