// 真 3D 唱片机（Three.js）：底座/转盘/黑胶/唱臂/旋钮/LED 全部建模，PBR 材质+真实阴影。
// 懒加载：组件挂载且进入视口后才动态 import three，不拖首屏；离屏暂停渲染。
// 交互：点一下播放/暂停（唱臂摆落/抬起、唱片转速缓起缓停）；左右拖动轻微转视角（限角度）。
// 降级：WebGL 不可用时显示静态 CSS 唱片；prefers-reduced-motion 时静止一帧。
import { useEffect, useRef, useState } from 'react';

type Props = { playing: boolean; onToggle: () => void };

export default function Turntable3D({ playing, onToggle }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const [failed, setFailed] = useState(false);
  const dragRef = useRef({ down: false, moved: 0, x: 0, y: 0, yaw: 0, pitch: 0, tYaw: 0, tPitch: 0 });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    const start = async () => {
      try {
        const THREE = await import('three');
        const { RoundedBoxGeometry } = await import('three/examples/jsm/geometries/RoundedBoxGeometry.js');
        const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
        if (disposed) return;

        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.92;

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

        // 相机：正视角微俯，不歪（无 roll），拖动只在小角度内偏移
        const camera = new THREE.PerspectiveCamera(34, 4 / 3, 0.1, 50);
        const camTarget = new THREE.Vector3(0, 0.05, 0);

        // 灯光：主光带阴影 + 蓝紫补光，贴本站深色科技风
        const key = new THREE.DirectionalLight(0xffffff, 2.6);
        key.position.set(3.2, 5.5, 3.5);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.camera.left = -3; key.shadow.camera.right = 3;
        key.shadow.camera.top = 3; key.shadow.camera.bottom = -3;
        key.shadow.bias = -0.0004;
        scene.add(key);
        const rim = new THREE.PointLight(0x7c6cff, 14, 14);
        rim.position.set(-3.6, 2.2, -2.4);
        scene.add(rim);
        const fill = new THREE.PointLight(0xff7ad9, 6, 12);
        fill.position.set(3.4, 1.2, -1.8);
        scene.add(fill);
        scene.add(new THREE.AmbientLight(0x8890c0, 0.35));

        const root = new THREE.Group();
        scene.add(root);

        // 材质（PBR）：底座随明暗主题换色，其余金属/黑胶固定
        const plinthMat = new THREE.MeshPhysicalMaterial({ color: 0x1d1d33, roughness: 0.42, metalness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.35, envMapIntensity: 0.45 });
        const metalMat = new THREE.MeshStandardMaterial({ color: 0xc9cee4, roughness: 0.28, metalness: 0.95, envMapIntensity: 1.1 });
        const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x3a3f5e, roughness: 0.35, metalness: 0.85, envMapIntensity: 0.9 });
        const rubberMat = new THREE.MeshStandardMaterial({ color: 0x14141f, roughness: 0.85, metalness: 0.05 });

        // 底座：圆角盒 + 底部四脚
        const plinth = new THREE.Mesh(new RoundedBoxGeometry(3.5, 0.34, 2.7, 5, 0.09), plinthMat);
        plinth.position.y = 0.17;
        plinth.castShadow = plinth.receiveShadow = true;
        root.add(plinth);
        const topPlate = new THREE.Mesh(new RoundedBoxGeometry(3.34, 0.05, 2.54, 4, 0.03),
          new THREE.MeshPhysicalMaterial({ color: 0x10101e, roughness: 0.28, metalness: 0.35, clearcoat: 0.7, envMapIntensity: 0.5 }));
        topPlate.position.y = 0.365;
        topPlate.receiveShadow = true;
        root.add(topPlate);
        for (const [fx, fz] of [[-1.5, -1.1], [1.5, -1.1], [-1.5, 1.1], [1.5, 1.1]] as const) {
          const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 24), rubberMat);
          foot.position.set(fx, 0.045, fz);
          root.add(foot);
        }

        // 地面软阴影（透明，只接影子）
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ opacity: 0.32 }));
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = 0.001;
        ground.receiveShadow = true;
        scene.add(ground);

        // 唱片贴图：沟槽圈纹 + 反光扇面 + LO-FI 渐变标（canvas 程序化，无外部图片）
        const makeRecordTexture = () => {
          const c = document.createElement('canvas');
          c.width = c.height = 1024;
          const g = c.getContext('2d')!;
          const cx = 512;
          g.fillStyle = '#0a0a12';
          g.fillRect(0, 0, 1024, 1024);
          for (let r = 196; r < 505; r += 3) {
            g.beginPath();
            g.arc(cx, cx, r, 0, Math.PI * 2);
            g.strokeStyle = `rgba(255,255,255,${0.025 + 0.05 * Math.abs(Math.sin(r * 0.11))})`;
            g.lineWidth = 1.4;
            g.stroke();
          }
          // 曲目间隔带（较亮的宽圈）
          for (const r of [250, 330, 415]) {
            g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2);
            g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 7; g.stroke();
          }
          // 反光扇面
          const sheen = g.createConicGradient(0.6, cx, cx);
          sheen.addColorStop(0, 'rgba(255,255,255,0)');
          sheen.addColorStop(0.07, 'rgba(200,210,255,.20)');
          sheen.addColorStop(0.16, 'rgba(255,255,255,0)');
          sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
          sheen.addColorStop(0.57, 'rgba(169,123,255,.16)');
          sheen.addColorStop(0.66, 'rgba(255,255,255,0)');
          g.fillStyle = sheen;
          g.beginPath(); g.arc(cx, cx, 508, 0, Math.PI * 2); g.fill();
          // LO-FI 标签
          const label = g.createLinearGradient(330, 330, 694, 694);
          label.addColorStop(0, '#2456e6'); label.addColorStop(0.55, '#7c3aed'); label.addColorStop(1, '#e63fae');
          g.beginPath(); g.arc(cx, cx, 178, 0, Math.PI * 2); g.fillStyle = label; g.fill();
          g.beginPath(); g.arc(cx, cx, 178, 0, Math.PI * 2);
          g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.stroke();
          g.fillStyle = '#fff';
          g.font = '700 84px "DotGothic16", monospace';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8; g.shadowOffsetY = 3;
          g.fillText('LO-FI', cx, cx - 42);
          g.font = '400 34px monospace';
          g.fillText('33⅓ · SIDE A', cx, cx + 44);
          g.shadowBlur = 0; g.shadowOffsetY = 0;
          g.beginPath(); g.arc(cx, cx, 20, 0, Math.PI * 2); g.fillStyle = '#10101c'; g.fill();
          const tex = new THREE.CanvasTexture(c);
          tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
          tex.colorSpace = THREE.SRGBColorSpace;
          return tex;
        };

        // 转盘 + 唱片（同组旋转）
        const platterGroup = new THREE.Group();
        platterGroup.position.set(-0.52, 0.39, 0);
        root.add(platterGroup);
        const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.09, 1.09, 0.09, 72), darkMetalMat);
        platter.position.y = 0.045;
        platter.castShadow = platter.receiveShadow = true;
        platterGroup.add(platter);
        const platterRing = new THREE.Mesh(new THREE.TorusGeometry(1.09, 0.018, 12, 96), metalMat);
        platterRing.rotation.x = Math.PI / 2;
        platterRing.position.y = 0.09;
        platterGroup.add(platterRing);
        const recordTex = makeRecordTexture();
        const recordMat = new THREE.MeshPhysicalMaterial({
          map: recordTex, emissive: 0xffffff, emissiveMap: recordTex, emissiveIntensity: 0.16,
          roughness: 0.38, metalness: 0.1,
          clearcoat: 0.65, clearcoatRoughness: 0.28, envMapIntensity: 0.45,
        });
        const record = new THREE.Mesh(
          new THREE.CylinderGeometry(1.03, 1.03, 0.035, 96),
          [rubberMat, recordMat, rubberMat],
        );
        record.position.y = 0.108;
        record.castShadow = record.receiveShadow = true;
        platterGroup.add(record);
        const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 20), metalMat);
        spindle.position.y = 0.15;
        platterGroup.add(spindle);

        // 唱臂：枢轴柱 + 配重 + 臂杆 + 唱头（yaw 摆动 + lift 抬落两层组）
        const pivotPos = new THREE.Vector3(1.32, 0.39, -0.88);
        const pivotBase = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.1, 36), darkMetalMat);
        pivotBase.position.set(pivotPos.x, 0.44, pivotPos.z);
        pivotBase.castShadow = true;
        root.add(pivotBase);
        const pivotPost = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.3, 28), metalMat);
        pivotPost.position.set(pivotPos.x, 0.6, pivotPos.z);
        pivotPost.castShadow = true;
        root.add(pivotPost);

        const ARM_LEN = 1.42;
        const yawGroup = new THREE.Group();
        yawGroup.position.set(pivotPos.x, 0.74, pivotPos.z);
        root.add(yawGroup);
        const liftGroup = new THREE.Group();
        yawGroup.add(liftGroup);
        const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.105, 28, 20), darkMetalMat);
        gimbal.castShadow = true;
        liftGroup.add(gimbal);
        // 臂杆沿 -X 伸出；配重在 +X 短端
        const armBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, ARM_LEN, 20), metalMat);
        armBar.rotation.z = Math.PI / 2;
        armBar.position.x = -ARM_LEN / 2;
        armBar.castShadow = true;
        liftGroup.add(armBar);
        const counterStub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 16), metalMat);
        counterStub.rotation.z = Math.PI / 2;
        counterStub.position.x = 0.15;
        liftGroup.add(counterStub);
        const counterWeight = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.17, 36), darkMetalMat);
        counterWeight.rotation.z = Math.PI / 2;
        counterWeight.position.x = 0.36;
        counterWeight.castShadow = true;
        liftGroup.add(counterWeight);
        // 唱头：斜置小盒 + 唱针，针尖落在沟槽高度
        const headshell = new THREE.Group();
        headshell.position.set(-ARM_LEN, 0, 0);
        headshell.rotation.y = 0.42;
        liftGroup.add(headshell);
        const shellBox = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.055, 0.11, 3, 0.02),
          new THREE.MeshPhysicalMaterial({ color: 0x1b1b2e, roughness: 0.3, metalness: 0.5, clearcoat: 0.6 }));
        shellBox.position.x = -0.1;
        shellBox.castShadow = true;
        headshell.add(shellBox);
        const cartridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.085),
          new THREE.MeshStandardMaterial({ color: 0xff5f6d, roughness: 0.4, metalness: 0.3 }));
        cartridge.position.set(-0.2, -0.07, 0);
        cartridge.castShadow = true;
        headshell.add(cartridge);
        const stylus = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.0015, 0.09, 8), metalMat);
        stylus.position.set(-0.23, -0.15, 0);
        stylus.rotation.z = 0.25;
        headshell.add(stylus);
        const fingerLift = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 10), metalMat);
        fingerLift.rotation.x = Math.PI / 2;
        fingerLift.position.set(-0.16, 0.02, 0.14);
        headshell.add(fingerLift);

        // 唱臂角度：播放时针落沟槽（半径约 0.68），静止时摆到右侧臂托
        const PLAY_YAW = 0.44;
        const REST_YAW = 1.18;
        // 臂托
        const armRest = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.24, 16), darkMetalMat);
        armRest.position.set(1.52, 0.51, 0.28);
        armRest.castShadow = true;
        root.add(armRest);

        // 旋钮 + 电源 LED + 启停键
        const knob = new THREE.Group();
        knob.position.set(1.42, 0.39, 0.92);
        root.add(knob);
        const knobBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.13, 40), darkMetalMat);
        knobBody.position.y = 0.065;
        knobBody.castShadow = true;
        knob.add(knobBody);
        const knobMark = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.12),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
        knobMark.position.set(0, 0.135, -0.08);
        knob.add(knobMark);
        const ledMat = new THREE.MeshStandardMaterial({ color: 0x331016, emissive: 0xff5f6d, emissiveIntensity: 0.25, roughness: 0.3 });
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.04, 18, 14), ledMat);
        led.position.set(-1.52, 0.42, 1.08);
        root.add(led);
        const startBtn = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.06, 0.2, 3, 0.025), darkMetalMat);
        startBtn.position.set(-1.38, 0.42, -1.02);
        startBtn.castShadow = true;
        root.add(startBtn);

        // 主题适配：浅色底座变浅、阴影变淡
        const applyTheme = () => {
          const light = document.documentElement.dataset.theme === 'light';
          plinthMat.color.set(light ? 0xaebadd : 0x1d1d33);
          (topPlate.material as InstanceType<typeof THREE.MeshPhysicalMaterial>).color.set(light ? 0x8d9ccb : 0x10101e);
          (ground.material as InstanceType<typeof THREE.ShadowMaterial>).opacity = light ? 0.18 : 0.32;
          key.intensity = light ? 1.9 : 2.3;
        };
        applyTheme();
        const themeObs = new MutationObserver(applyTheme);
        themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        // 尺寸：跟随容器，相机按宽高比微调距离保证整机入框
        const resize = () => {
          const w = wrap.clientWidth;
          const h = wrap.clientHeight;
          if (!w || !h) return;
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(wrap);

        // 动画状态：转速/唱臂/视角全部阻尼过渡
        let spinVel = 0;
        let yaw = REST_YAW;
        let lift = -0.055;
        let knobRot = 0;
        let visible = true;
        let raf = 0;
        let last = performance.now();

        const renderFrame = (now: number) => {
          const dt = Math.min((now - last) / 1000, 0.05);
          last = now;
          const playingNow = playingRef.current;
          const drag = dragRef.current;
          const damp = (cur: number, target: number, lambda: number) =>
            reduced ? target : THREE.MathUtils.damp(cur, target, lambda, dt);

          spinVel = damp(spinVel, playingNow && !reduced ? 3.49 : 0, 1.6); // 33⅓ rpm ≈ 3.49 rad/s
          platterGroup.rotation.y -= spinVel * dt;
          yaw = damp(yaw, playingNow ? PLAY_YAW : REST_YAW, 2.2);
          lift = damp(lift, playingNow ? 0.012 : -0.055, 3.2);
          yawGroup.rotation.y = yaw;
          liftGroup.rotation.z = lift;
          knobRot = damp(knobRot, playingNow ? -0.7 : 0, 3);
          knob.rotation.y = knobRot;
          ledMat.emissive.set(playingNow ? 0x4ade80 : 0xff5f6d);
          ledMat.emissiveIntensity = playingNow ? 2.2 : 0.25;

          drag.yaw = damp(drag.yaw, drag.tYaw, 7);
          drag.pitch = damp(drag.pitch, drag.tPitch, 7);
          const dist = 5.75;
          const elev = 0.62 + drag.pitch; // 微俯约 35°
          camera.position.set(
            Math.sin(drag.yaw) * Math.cos(elev) * dist,
            Math.sin(elev) * dist,
            Math.cos(drag.yaw) * Math.cos(elev) * dist,
          );
          camera.lookAt(camTarget);
          renderer.render(scene, camera);
        };

        const loop = (now: number) => {
          if (disposed || !visible) return;
          renderFrame(now);
          raf = requestAnimationFrame(loop);
        };
        const io = new IntersectionObserver((entries) => {
          visible = entries[0].isIntersecting;
          if (visible && !disposed) {
            last = performance.now();
            cancelAnimationFrame(raf);
            if (reduced) renderFrame(performance.now());
            else raf = requestAnimationFrame(loop);
          } else {
            cancelAnimationFrame(raf);
          }
        }, { threshold: 0.05 });
        io.observe(wrap);

        cleanup = () => {
          io.disconnect();
          ro.disconnect();
          themeObs.disconnect();
          cancelAnimationFrame(raf);
          scene.traverse((obj) => {
            const mesh = obj as InstanceType<typeof THREE.Mesh>;
            if (mesh.geometry) mesh.geometry.dispose();
            const mat = (mesh as { material?: unknown }).material;
            if (Array.isArray(mat)) mat.forEach((m) => (m as { dispose: () => void }).dispose());
            else if (mat) (mat as { dispose: () => void }).dispose();
          });
          recordMat.map?.dispose();
          pmrem.dispose();
          renderer.dispose();
        };
      } catch {
        if (!disposed) setFailed(true);
      }
    };

    // 进入视口才加载 three（懒加载）
    const lazyIo = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        lazyIo.disconnect();
        void start();
      }
    }, { rootMargin: '240px' });
    lazyIo.observe(wrap);

    return () => {
      disposed = true;
      lazyIo.disconnect();
      cleanup?.();
    };
  }, []);

  // 拖动转视角（限角度）；位移小视为点击播放/暂停
  const onPointerDown = (e: React.PointerEvent) => {
    const d = dragRef.current;
    d.down = true; d.moved = 0; d.x = e.clientX; d.y = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d.down) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.moved += Math.abs(dx) + Math.abs(dy);
    d.x = e.clientX; d.y = e.clientY;
    d.tYaw = Math.max(-0.5, Math.min(0.5, d.tYaw - dx * 0.005));
    d.tPitch = Math.max(-0.16, Math.min(0.2, d.tPitch + dy * 0.003));
  };
  const onPointerUp = () => {
    const d = dragRef.current;
    if (d.down && d.moved < 7) onToggle();
    d.down = false;
  };

  return (
    <div
      className={`turntable3d${playing ? ' playing' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={playing ? '暂停唱片机' : '播放唱片机'}
      aria-pressed={playing}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); }
      }}
    >
      <div className="tt3d-stage" ref={wrapRef} aria-hidden="true">
        {failed ? (
          <span className="tt3d-fallback"><span className="tt3d-fallback-disc">LO-FI</span></span>
        ) : (
          <canvas ref={canvasRef} />
        )}
      </div>
      <span className="tt-caption">{playing ? '▶ 播放中 · 拖动转视角' : '点我播放 · 可拖动'}</span>
    </div>
  );
}
