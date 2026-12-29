// 真 3D 立式唱片机（Three.js）：长方形圆角机身竖立，黑胶平面与相机像平面基本平行、
// 绕法线轴（Z 轴）旋转；唱臂在机身右上侧枢轴摆动落针，旋钮/LED/启停键在机身下排。
// 懒加载：组件挂载且进入视口后才动态 import three，不拖首屏；离屏暂停渲染。
// 交互：点一下播放/暂停（唱臂抬起→摆动→落针 / 抬臂回托、唱片转速缓起缓停）；
// 左右拖动轻微转视角（限角度，无 roll 不歪）。
// 降级：WebGL 不可用时显示静态 CSS 唱片；prefers-reduced-motion 时静止一帧。
import { useEffect, useRef, useState } from 'react';

type Props = { playing: boolean; onToggle: () => void };

export default function Turntable3D({ playing, onToggle }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const renderOnceRef = useRef<(() => void) | null>(null);
  const [failed, setFailed] = useState(false);
  const dragRef = useRef({ down: false, moved: 0, x: 0, y: 0, yaw: 0, pitch: 0, tYaw: 0, tPitch: 0 });

  // reduced-motion 时没有动画循环，播放状态变化后补渲一帧让唱臂/LED 跟上
  useEffect(() => { renderOnceRef.current?.(); }, [playing]);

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

        // 相机：正对机身微俯（约 6°），无 roll 不歪；拖动只在小角度内偏移
        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
        const camTarget = new THREE.Vector3(0, 1.52, 0);
        let camDist = 6.6;

        // 灯光：主光带阴影 + 蓝紫补光，贴本站深色科技风
        const key = new THREE.DirectionalLight(0xffffff, 2.6);
        key.position.set(3.2, 6.0, 4.2);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.camera.left = -3; key.shadow.camera.right = 3;
        key.shadow.camera.top = 4; key.shadow.camera.bottom = -1;
        key.shadow.bias = -0.0004;
        scene.add(key);
        const rim = new THREE.PointLight(0x7c6cff, 14, 14);
        rim.position.set(-3.6, 3.2, -1.6);
        scene.add(rim);
        const fill = new THREE.PointLight(0xff7ad9, 6, 12);
        fill.position.set(3.4, 1.4, 2.2);
        scene.add(fill);
        scene.add(new THREE.AmbientLight(0x8890c0, 0.35));

        const root = new THREE.Group();
        scene.add(root);

        // 材质（PBR）：机身随明暗主题换色，其余金属/黑胶固定
        const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xf3dfae, roughness: 0.42, metalness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.35, envMapIntensity: 0.45 });
        const panelMat = new THREE.MeshPhysicalMaterial({ color: 0xfaf0d7, roughness: 0.28, metalness: 0.35, clearcoat: 0.7, envMapIntensity: 0.5 });
        const metalMat = new THREE.MeshStandardMaterial({ color: 0xc9cee4, roughness: 0.28, metalness: 0.95, envMapIntensity: 1.1 });
        const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x3a3f5e, roughness: 0.35, metalness: 0.85, envMapIntensity: 0.9 });
        const rubberMat = new THREE.MeshStandardMaterial({ color: 0x14141f, roughness: 0.85, metalness: 0.05 });

        // 机身：长方形圆角立式面板（四角圆润，半径 0.18），竖直正对相机
        const BODY_W = 3.9; // 横向长方形宽机身（参考市售立式/便携黑胶机比例）
        const BODY_H = 2.7;
        const BODY_Y = 1.58; // 机身中心高；底边 0.23，顶边 2.93
        const body = new THREE.Mesh(new RoundedBoxGeometry(BODY_W, BODY_H, 0.42, 6, 0.18), bodyMat);
        body.position.y = BODY_Y;
        body.castShadow = body.receiveShadow = true;
        root.add(body);
        // 前面板内嵌层（同样圆角），唱片/唱臂/控件都装在它上面
        const panel = new THREE.Mesh(new RoundedBoxGeometry(3.62, 2.42, 0.1, 5, 0.14), panelMat);
        panel.position.set(0, BODY_Y, 0.2);
        panel.receiveShadow = true;
        root.add(panel);
        const PANEL_Z = 0.25; // 前面板表面 z

        // 桌面支架：圆角底脚 + 两根斜撑托住机身下背
        const foot = new THREE.Mesh(new RoundedBoxGeometry(3.05, 0.16, 1.2, 4, 0.07), bodyMat);
        foot.position.set(0, 0.08, 0.02);
        foot.castShadow = foot.receiveShadow = true;
        root.add(foot);
        for (const sx of [-1.3, 1.3]) {
          const strut = new THREE.Mesh(new RoundedBoxGeometry(0.14, 1.05, 0.1, 3, 0.04), darkMetalMat);
          strut.position.set(sx, 0.55, -0.34);
          strut.rotation.x = 0.42;
          strut.castShadow = true;
          root.add(strut);
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 20), rubberMat);
          pad.position.set(sx, 0.025, 0.48);
          root.add(pad);
        }

        // 地面软阴影（透明，只接影子）
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ opacity: 0.32 }));
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = 0.001;
        ground.receiveShadow = true;
        scene.add(ground);

        // 唱片贴图：沟槽圈纹 + 反光扇面 + Help! 白底旗语致敬标（canvas 程序化，无外部图片）
        const makeRecordTexture = () => {
          const c = document.createElement('canvas');
          c.width = c.height = 1024;
          const g = c.getContext('2d')!;
          const cx = 512;
          g.fillStyle = '#0a0a12';
          g.fillRect(0, 0, 1024, 1024);
          for (let r = 222; r < 505; r += 3) {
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
          sheen.addColorStop(0.07, 'rgba(200,210,255,.13)');
          sheen.addColorStop(0.16, 'rgba(255,255,255,0)');
          sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
          sheen.addColorStop(0.57, 'rgba(169,123,255,.16)');
          sheen.addColorStop(0.66, 'rgba(255,255,255,0)');
          g.fillStyle = sheen;
          g.beginPath(); g.arc(cx, cx, 508, 0, Math.PI * 2); g.fill();
          // Help! 致敬标签：白底 + 四人旗语造型剪影（程序化绘制，不贴原封面）
          g.beginPath(); g.arc(cx, cx, 205, 0, Math.PI * 2); g.fillStyle = '#f7f3e8'; g.fill();
          g.beginPath(); g.arc(cx, cx, 205, 0, Math.PI * 2);
          g.strokeStyle = 'rgba(20,20,20,.7)'; g.lineWidth = 4; g.stroke();
          g.fillStyle = '#141414'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '900 92px Arial, sans-serif';
          g.fillText('Help!', cx, cx - 128);
          g.font = '700 30px Arial, sans-serif';
          g.fillText('THE BEATLES', cx, cx + 148);
          // 四个小人：黑西装剪影，双臂旗语角度各异
          const poses = [[-2.4, -0.7], [-0.7, 0.7], [2.4, 0.7], [-2.4, 2.4]];
          poses.forEach(([a1, a2], i) => {
            const x = cx - 132 + i * 88;
            const y = cx + 62;
            g.strokeStyle = '#1c1c22'; g.lineCap = 'round';
            g.lineWidth = 17;
            g.beginPath(); g.moveTo(x, y - 58); g.lineTo(x + Math.cos(a1) * 52, y - 58 + Math.sin(a1) * 52); g.stroke();
            g.beginPath(); g.moveTo(x, y - 58); g.lineTo(x + Math.cos(a2) * 52, y - 58 + Math.sin(a2) * 52); g.stroke();
            g.fillStyle = '#1c1c22';
            g.beginPath(); g.arc(x, y - 88, 21, 0, Math.PI * 2); g.fill(); // 头
            g.beginPath(); g.arc(x, y - 96, 22, Math.PI, Math.PI * 2); g.fill(); // 头发
            g.fillRect(x - 17, y - 68, 34, 78); // 躯干西装
            g.fillStyle = '#f7f3e8'; g.fillRect(x - 6, y - 68, 12, 40); // 白衬衫
            g.strokeStyle = '#1c1c22'; g.lineWidth = 14;
            g.beginPath(); g.moveTo(x - 8, y + 10); g.lineTo(x - 13, y + 52); g.stroke();
            g.beginPath(); g.moveTo(x + 8, y + 10); g.lineTo(x + 13, y + 52); g.stroke();
          });
          g.beginPath(); g.arc(cx, cx, 20, 0, Math.PI * 2); g.fillStyle = '#10101c'; g.fill();
          const tex = new THREE.CanvasTexture(c);
          tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
          tex.colorSpace = THREE.SRGBColorSpace;
          return tex;
        };

        // 转盘 + 黑胶：平面竖直（法线沿 +Z 朝相机），同组绕 Z 轴旋转
        const REC = { x: -0.72, y: 1.72, r: 0.94 }; // 唱片居面板左侧，右留唱臂/喇叭区，四边留边
        const platterGroup = new THREE.Group();
        platterGroup.position.set(REC.x, REC.y, PANEL_Z);
        root.add(platterGroup);
        const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.08, 72), darkMetalMat);
        platter.rotation.x = Math.PI / 2; // 圆柱轴转到 Z
        platter.position.z = 0.06;
        platter.castShadow = platter.receiveShadow = true;
        platterGroup.add(platter);
        const platterRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.018, 12, 96), metalMat);
        platterRing.position.z = 0.1;
        platterGroup.add(platterRing);
        // 转盘边缘刻度点（转起来看得见）
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), metalMat);
          dot.position.set(Math.cos(a) * 0.965, Math.sin(a) * 0.965, 0.105);
          platterGroup.add(dot);
        }
        const recordTex = makeRecordTexture();
        const recordMat = new THREE.MeshPhysicalMaterial({
          map: recordTex, emissive: 0xffffff, emissiveMap: recordTex, emissiveIntensity: 0.1,
          roughness: 0.46, metalness: 0.1,
          clearcoat: 0.45, clearcoatRoughness: 0.32, envMapIntensity: 0.32,
        });
        const recordEdge = new THREE.Mesh(new THREE.CylinderGeometry(REC.r, REC.r, 0.035, 96), rubberMat);
        recordEdge.rotation.x = Math.PI / 2;
        recordEdge.position.z = 0.125;
        recordEdge.castShadow = true;
        platterGroup.add(recordEdge);
        // 唱片面用圆片贴图，正面朝相机、文字正向
        const recordFace = new THREE.Mesh(new THREE.CircleGeometry(REC.r, 96), recordMat);
        recordFace.position.z = 0.144;
        recordFace.receiveShadow = true;
        platterGroup.add(recordFace);
        // 唱片面世界 z = PANEL_Z + 0.144 ≈ 0.394
        // 中轴 + 压镇（立式机靠压镇固定唱片）
        const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 20), metalMat);
        spindle.rotation.x = Math.PI / 2;
        spindle.position.z = 0.2;
        platterGroup.add(spindle);
        const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.07, 36), darkMetalMat);
        clamp.rotation.x = Math.PI / 2;
        clamp.position.z = 0.19;
        clamp.castShadow = true;
        platterGroup.add(clamp);

        // 唱臂：右上枢轴，绕 Z 轴（垂直于面板）在唱片面前方摆动；
        // 抬臂 = 沿 +Z 离开唱片面，落针 = 回到唱片面。臂杆沿本地 +X 伸出。
        const PIVOT = { x: 1.52, y: 2.5 };
        const ARM_LEN = 1.45;
        const pivotBase = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 36), darkMetalMat);
        pivotBase.rotation.x = Math.PI / 2;
        pivotBase.position.set(PIVOT.x, PIVOT.y, PANEL_Z + 0.06);
        pivotBase.castShadow = true;
        root.add(pivotBase);
        const pivotPost = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.26, 28), metalMat);
        pivotPost.rotation.x = Math.PI / 2;
        pivotPost.position.set(PIVOT.x, PIVOT.y, PANEL_Z + 0.2);
        pivotPost.castShadow = true;
        root.add(pivotPost);

        const ARM_Z = 0.56; // 落针时臂杆所在 z（唱头向 -Z 探到唱片面）
        const armGroup = new THREE.Group();
        armGroup.position.set(PIVOT.x, PIVOT.y, ARM_Z);
        root.add(armGroup);
        const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.105, 28, 20), darkMetalMat);
        gimbal.castShadow = true;
        armGroup.add(gimbal);
        const armBar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, ARM_LEN, 20), metalMat);
        armBar.rotation.z = Math.PI / 2; // 圆柱轴转到 X，细端朝唱头
        armBar.position.x = ARM_LEN / 2;
        armBar.castShadow = true;
        armGroup.add(armBar);
        // 配重在枢轴另一侧短端
        const counterStub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 16), metalMat);
        counterStub.rotation.z = Math.PI / 2;
        counterStub.position.x = -0.11;
        armGroup.add(counterStub);
        const counterWeight = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 36), darkMetalMat);
        counterWeight.rotation.z = Math.PI / 2;
        counterWeight.position.x = -0.22;
        counterWeight.castShadow = true;
        armGroup.add(counterWeight);
        // 唱头：斜置小盒 + 唱针，针尖探到唱片面（本地 z ≈ RECORD_Z - ARM_Z）
        const headshell = new THREE.Group();
        headshell.position.set(ARM_LEN, 0, 0);
        headshell.rotation.z = -0.38; // 唱头偏角对齐沟槽切线
        armGroup.add(headshell);
        const shellBox = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.11, 0.055, 3, 0.02),
          new THREE.MeshPhysicalMaterial({ color: 0x1b1b2e, roughness: 0.3, metalness: 0.5, clearcoat: 0.6 }));
        shellBox.position.x = 0.1;
        shellBox.castShadow = true;
        headshell.add(shellBox);
        const cartridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.085, 0.13),
          new THREE.MeshStandardMaterial({ color: 0xff5f6d, roughness: 0.4, metalness: 0.3 }));
        cartridge.position.set(0.19, -0.035, -0.085);
        cartridge.castShadow = true;
        headshell.add(cartridge);
        const stylus = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.004, 0.05, 8), metalMat);
        stylus.rotation.x = Math.PI / 2;
        stylus.position.set(0.22, 0, -0.155); // 针尖 z ≈ ARM_Z-0.18 ≈ 唱片面
        headshell.add(stylus);
        const fingerLift = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 10), metalMat);
        fingerLift.rotation.z = Math.PI / 2 - 0.5;
        fingerLift.position.set(0.14, 0.085, 0.02);
        headshell.add(fingerLift);

        // 唱臂角度（绕 Z）：播放针落顶部沟槽（半径≈0.75），静止垂在右侧臂托
        const PLAY_ANGLE = -2.58; // 针尖约在 (0.07, 1.58)，距唱片中心半径≈0.80 落右侧外圈沟槽
        const REST_ANGLE = -1.5; // 唱臂近竖直垂在右侧臂托上
        // 臂托：右侧小柱 + 托叉，静止时臂杆靠在上面
        const armRestPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.38, 16), darkMetalMat);
        armRestPost.rotation.x = Math.PI / 2;
        armRestPost.position.set(1.62, 1.05, PANEL_Z + 0.19);
        armRestPost.castShadow = true;
        root.add(armRestPost);
        const armRestFork = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 10, 24, Math.PI), metalMat);
        armRestFork.position.set(1.62, 1.05, ARM_Z + 0.08);
        armRestFork.rotation.z = Math.PI; // 开口朝上托住臂杆
        root.add(armRestFork);

        // 机身下排控件：LED（左）+ 启停键 + 旋钮（右），轴线均朝相机（Z）
        const ledMat = new THREE.MeshStandardMaterial({ color: 0x331016, emissive: 0xff5f6d, emissiveIntensity: 0.25, roughness: 0.3 });
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.04, 18, 14), ledMat);
        led.position.set(-1.58, 0.52, PANEL_Z + 0.03);
        root.add(led);
        const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 10, 28), metalMat);
        ledRing.position.copy(led.position);
        root.add(ledRing);
        const startBtn = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.16, 0.07, 3, 0.03), darkMetalMat);
        startBtn.position.set(-1.08, 0.52, PANEL_Z + 0.035);
        startBtn.castShadow = true;
        root.add(startBtn);
        // 旋钮：圆柱轴朝相机，标记点随播放转动
        const knob = new THREE.Group();
        knob.position.set(1.5, 0.52, PANEL_Z);
        root.add(knob);
        const knobBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.13, 40), darkMetalMat);
        knobBody.rotation.x = Math.PI / 2;
        knobBody.position.z = 0.065;
        knobBody.castShadow = true;
        knob.add(knobBody);
        const knobMark = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.02),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
        knobMark.position.set(0, 0.085, 0.135);
        knob.add(knobMark);
        // 下排小字铭牌（像素字体 canvas，贴在面板上）
        const makePlateTexture = () => {
          const c = document.createElement('canvas');
          c.width = 512; c.height = 80;
          const g = c.getContext('2d')!;
          g.clearRect(0, 0, 512, 80);
          g.fillStyle = 'rgba(122,84,32,.9)';
          g.font = '400 40px "DotGothic16", monospace';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('VERTICAL · HELP!', 256, 42);
          const tex = new THREE.CanvasTexture(c);
          tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
          tex.colorSpace = THREE.SRGBColorSpace;
          return tex;
        };
        const plate = new THREE.Mesh(
          new THREE.PlaneGeometry(1.15, 0.18),
          new THREE.MeshBasicMaterial({ map: makePlateTexture(), transparent: true }),
        );
        plate.position.set(0.15, 0.52, PANEL_Z + 0.006);
        root.add(plate);
        // 真实产品细节：右侧喇叭格栅（圆孔阵）、顶部提手、转速拨杆
        const grilleMat = new THREE.MeshStandardMaterial({ color: 0x8a6a34, roughness: 0.7, metalness: 0.1 });
        for (let gx = 0; gx < 5; gx++) for (let gy = 0; gy < 4; gy++) {
          const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 12), grilleMat);
          hole.rotation.x = Math.PI / 2;
          hole.position.set(0.62 + gx * 0.13, 0.98 + gy * 0.13, PANEL_Z + 0.012);
          root.add(hole);
        }
        const handleMat = new THREE.MeshStandardMaterial({ color: 0x9a6b32, roughness: 0.55, metalness: 0.15 });
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 12, 40, Math.PI), handleMat);
        handle.position.set(0, 2.93, -0.05);
        handle.castShadow = true;
        root.add(handle);
        for (const hx of [-0.42, 0.42]) {
          const mount = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.1, 0.16, 2, 0.03), darkMetalMat);
          mount.position.set(hx, 2.94, -0.05);
          root.add(mount);
        }
        const speedLever = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.2, 0.06, 2, 0.025), darkMetalMat);
        speedLever.position.set(0.72, 0.52, PANEL_Z + 0.04);
        speedLever.rotation.z = -0.35;
        root.add(speedLever);
        // 面板底部蓝紫氛围光带
        const stripMat = new THREE.MeshStandardMaterial({ color: 0x3a2a10, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.4 });
        const strip = new THREE.Mesh(new RoundedBoxGeometry(3.25, 0.035, 0.03, 2, 0.015), stripMat);
        strip.position.set(0, 0.32, PANEL_Z + 0.01);
        root.add(strip);

        // 主题适配：浅色机身变浅、阴影变淡
        const applyTheme = () => {
          const light = document.documentElement.dataset.theme === 'light';
          bodyMat.color.set(light ? 0xeed9a8 : 0xf3dfae); // 米黄色亮暖机身，明暗都保持
          panelMat.color.set(light ? 0xf6e7c3 : 0xfaf0d7);
          (ground.material as InstanceType<typeof THREE.ShadowMaterial>).opacity = light ? 0.18 : 0.32;
          key.intensity = light ? 1.9 : 2.3;
        };
        applyTheme();
        const themeObs = new MutationObserver(() => { applyTheme(); renderOnceRef.current?.(); });
        themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        // 尺寸：跟随容器，按宽高比算相机距离保证整机入框不裁切
        const resize = () => {
          const w = wrap.clientWidth;
          const h = wrap.clientHeight;
          if (!w || !h) return;
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          const halfFovTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
          // 整机高约 3.0、宽约 3.95（含拖动转角余量），上下左右各留边
          camDist = Math.max(3.35, 4.4 / camera.aspect) / (2 * halfFovTan);
          camera.updateProjectionMatrix();
          renderOnceRef.current?.();
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(wrap);

        // 动画状态：转速/唱臂角度/抬臂/视角全部阻尼过渡
        let spinVel = 0;
        let armAngle = REST_ANGLE;
        let lift = 1; // 1 = 抬离唱片面，0 = 落针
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
          platterGroup.rotation.z -= spinVel * dt; // 绕法线轴，正面看顺时针
          armAngle = damp(armAngle, playingNow ? PLAY_ANGLE : REST_ANGLE, 2.0);
          // 落针顺序：先摆到位再落下；暂停先抬臂再回托，避免针尖刮过唱片面
          const settled = Math.abs(armAngle - PLAY_ANGLE) < 0.05;
          lift = damp(lift, playingNow && settled ? 0 : 1, 5.5);
          armGroup.rotation.z = armAngle;
          armGroup.position.z = ARM_Z + lift * 0.16;
          knobRot = damp(knobRot, playingNow ? -0.7 : 0, 3);
          knob.rotation.z = knobRot;
          ledMat.emissive.set(playingNow ? 0x4ade80 : 0xff5f6d);
          ledMat.emissiveIntensity = playingNow ? 2.2 : 0.25;
          stripMat.emissiveIntensity = playingNow ? 1.8 : 0.9;

          drag.yaw = damp(drag.yaw, drag.tYaw, 7);
          drag.pitch = damp(drag.pitch, drag.tPitch, 7);
          const elev = 0.1 + drag.pitch; // 正对微俯约 6°
          camera.position.set(
            camTarget.x + Math.sin(drag.yaw) * Math.cos(elev) * camDist,
            camTarget.y + Math.sin(elev) * camDist,
            Math.cos(drag.yaw) * Math.cos(elev) * camDist,
          );
          camera.lookAt(camTarget);
          renderer.render(scene, camera);
        };
        renderOnceRef.current = () => { if (reduced && visible) renderFrame(performance.now()); };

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
          renderOnceRef.current = null;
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
    d.tYaw = Math.max(-0.42, Math.min(0.42, d.tYaw - dx * 0.005));
    d.tPitch = Math.max(-0.14, Math.min(0.18, d.tPitch + dy * 0.003));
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
          <span className="tt3d-fallback"><span className="tt3d-fallback-disc">HELP!</span></span>
        ) : (
          <canvas ref={canvasRef} />
        )}
      </div>
      <span className="tt-caption">{playing ? '▶ 播放中 · 拖动转视角' : '点我播放 · 可拖动'}</span>
    </div>
  );
}
