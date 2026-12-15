import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  Flame,
  Heart,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { animateCharacterRig, buildChibiCharacter, createHeartGeometry } from '../tour/coupleModels';
import { buildCandlelightWorld } from '../tour/candlelightWorld';
import { playCelebrationChime, startDanceMelody } from '../utils/soundChime';
import type { PartnerRole } from './PrivateWorld';

interface CandlelightDinnerPageProps {
  activeRole: PartnerRole;
  onChangeRole: (role: PartnerRole) => void;
  onBack: () => void;
}

type DinnerAction = 'dine' | 'cheers' | 'holdhands' | 'feed' | 'flower' | 'kiss' | 'hug' | 'dance';

export function CandlelightDinnerPage({
  activeRole,
  onChangeRole,
  onBack,
}: CandlelightDinnerPageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const actionRef = useRef<DinnerAction>('dine');
  const activeRoleRef = useRef<PartnerRole>(activeRole);
  const heartBurstTriggerRef = useRef<((count?: number) => void) | null>(null);
  const camPresetRef = useRef<{ pos: [number, number, number]; target: [number, number, number] } | null>(
    null,
  );

  const [currentAction, setCurrentAction] = useState<DinnerAction>('dine');
  const [musicOn, setMusicOn] = useState<boolean>(false);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);
  const [toastText, setToastText] = useState<string>(
    'A starlit candlelight dinner for just us two 🕯️🍷',
  );

  useEffect(() => {
    activeRoleRef.current = activeRole;
  }, [activeRole]);

  useEffect(() => {
    actionRef.current = currentAction;
  }, [currentAction]);

  // Optional Parisian Waltz Music
  useEffect(() => {
    if (!musicOn) return;
    const stopMusic = startDanceMelody();
    return () => stopMusic();
  }, [musicOn]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0b1a);
    scene.fog = new THREE.FogExp2(0x161124, 0.018);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(2.35, 2.02, 2.15);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Mandatory studio environment reflection map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Warm candlelight + cool moonlight lighting rig
    const hemiLight = new THREE.HemisphereLight(0x7c78b8, 0x3b2126, 0.92);
    scene.add(hemiLight);

    const moonKey = new THREE.DirectionalLight(0xcddaff, 1.05);
    moonKey.position.set(-6, 9, -6);
    if (!isSoftwareGl) {
      moonKey.castShadow = true;
      moonKey.shadow.mapSize.width = 1024;
      moonKey.shadow.mapSize.height = 1024;
      moonKey.shadow.camera.left = -6;
      moonKey.shadow.camera.right = 6;
      moonKey.shadow.camera.top = 6;
      moonKey.shadow.camera.bottom = -6;
      moonKey.shadow.bias = -0.0005;
    }
    scene.add(moonKey);

    const terraceWarmFill = new THREE.PointLight(0xffb56b, 1.35, 12);
    terraceWarmFill.position.set(2.4, 2.6, 2.0);
    scene.add(terraceWarmFill);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.8;
    controls.maxDistance = 8.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(0, 1.02, 0);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const world = buildCandlelightWorld(scene, maxAniso, isSoftwareGl);

    const harshit = buildChibiCharacter('harshit', world.shadowTex, maxAniso);
    const khushi = buildChibiCharacter('khushi', world.shadowTex, maxAniso);
    harshit.root.position.set(0, 0, -0.73);
    harshit.root.rotation.y = 0;
    khushi.root.position.set(0, 0, 0.73);
    khushi.root.rotation.y = Math.PI;
    scene.add(harshit.root, khushi.root);

    // Pooled 3D floating hearts
    const HEART_POOL_SIZE = 20;
    const burstHeartGeo = createHeartGeometry(0.1);
    const burstHeartColors = [0xff4d6d, 0xff8fab, 0xffd166, 0xe03b5a];
    const burstHeartMats = burstHeartColors.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.95,
          roughness: 0.25,
          transparent: true,
          opacity: 0.95,
        }),
    );
    interface HeartParticle {
      mesh: THREE.Mesh;
      active: boolean;
      age: number;
      life: number;
      vx: number;
      vy: number;
      vz: number;
      spin: number;
    }
    const heartParticles: HeartParticle[] = [];
    for (let i = 0; i < HEART_POOL_SIZE; i++) {
      const mesh = new THREE.Mesh(burstHeartGeo, burstHeartMats[i % burstHeartMats.length]);
      mesh.visible = false;
      scene.add(mesh);
      heartParticles.push({
        mesh,
        active: false,
        age: 0,
        life: 1.8,
        vx: 0,
        vy: 0.9,
        vz: 0,
        spin: 2,
      });
    }

    const spawnHeartBurst = (count = 10) => {
      const cx = (harshit.root.position.x + khushi.root.position.x) * 0.5;
      const cz = (harshit.root.position.z + khushi.root.position.z) * 0.5;
      let spawned = 0;
      for (const p of heartParticles) {
        if (spawned >= count) break;
        if (!p.active) {
          p.active = true;
          p.age = 0;
          p.life = 1.4 + Math.random() * 0.8;
          const angle = Math.random() * Math.PI * 2;
          const radius = 0.08 + Math.random() * 0.28;
          p.mesh.position.set(
            cx + Math.cos(angle) * radius,
            1.45 + Math.random() * 0.2,
            cz + Math.sin(angle) * radius,
          );
          p.vx = Math.cos(angle) * (0.2 + Math.random() * 0.26);
          p.vy = 0.72 + Math.random() * 0.55;
          p.vz = Math.sin(angle) * (0.2 + Math.random() * 0.26);
          p.spin = (Math.random() > 0.5 ? 1 : -1) * (2.2 + Math.random() * 2.5);
          p.mesh.scale.setScalar(0.45);
          p.mesh.visible = true;
          spawned++;
        }
      }
    };
    heartBurstTriggerRef.current = spawnHeartBurst;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function dampAngle(current: number, target: number, lambda: number, delta: number): number {
      let diff = target - current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return current + diff * Math.min(1, delta * lambda);
    }

    function tick() {
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const act = actionRef.current;

      const isSeated =
        act === 'dine' || act === 'cheers' || act === 'holdhands' || act === 'feed';
      world.setTableGlassesVisible(isSeated && act !== 'cheers');

      let hTargetX = 0;
      let hTargetZ = -0.73;
      let hTargetRot = 0;
      let kTargetX = 0;
      let kTargetZ = 0.73;
      let kTargetRot = Math.PI;
      let danceMoving = false;
      let desiredTargetX = 0;
      let desiredTargetY = 1.02;
      let desiredTargetZ = 0;

      if (isSeated) {
        hTargetX = 0;
        hTargetZ = -0.73;
        hTargetRot = 0;
        kTargetX = 0;
        kTargetZ = 0.73;
        kTargetRot = Math.PI;
        desiredTargetX = 0;
        desiredTargetY = 1.02;
        desiredTargetZ = 0;
      } else if (act === 'hug') {
        // Cozy close hug beside the candlelit table under the fairy lights
        hTargetX = 1.48;
        hTargetZ = -0.155;
        hTargetRot = 0;
        kTargetX = 1.7;
        kTargetZ = 0.155;
        kTargetRot = Math.PI;
        desiredTargetX = 1.59;
        desiredTargetY = 1.1;
        desiredTargetZ = 0;
      } else if (act === 'kiss') {
        const kissPulse = 0.5 - 0.5 * Math.cos(elapsed * 2.5);
        const halfDist = (0.43 - kissPulse * 0.056) * 0.5;
        hTargetX = 1.55;
        hTargetZ = -halfDist;
        hTargetRot = 0;
        kTargetX = 1.55;
        kTargetZ = halfDist;
        kTargetRot = Math.PI;
        desiredTargetX = 1.55;
        desiredTargetY = 1.14;
        desiredTargetZ = 0;
      } else if (act === 'flower') {
        hTargetX = 1.55;
        hTargetZ = -0.37;
        hTargetRot = 0;
        kTargetX = 1.55;
        kTargetZ = 0.37;
        kTargetRot = Math.PI;
        desiredTargetX = 1.55;
        desiredTargetY = 1.02;
        desiredTargetZ = 0;
      } else if (act === 'dance') {
        const orbitAngle = elapsed * 1.15;
        const span = 0.62;
        const pivotX = 1.65;
        const pivotZ = 0;
        hTargetX = pivotX + Math.sin(orbitAngle) * (span * 0.5);
        hTargetZ = pivotZ + Math.cos(orbitAngle) * (span * 0.5);
        hTargetRot = orbitAngle + Math.PI;
        kTargetX = pivotX - Math.sin(orbitAngle) * (span * 0.5);
        kTargetZ = pivotZ - Math.cos(orbitAngle) * (span * 0.5);
        kTargetRot = orbitAngle;
        danceMoving = true;
        desiredTargetX = pivotX;
        desiredTargetY = 1.08;
        desiredTargetZ = pivotZ;
      }

      harshit.root.position.x = THREE.MathUtils.damp(harshit.root.position.x, hTargetX, 8, delta);
      harshit.root.position.z = THREE.MathUtils.damp(harshit.root.position.z, hTargetZ, 8, delta);
      harshit.root.rotation.y = dampAngle(harshit.root.rotation.y, hTargetRot, 10, delta);

      khushi.root.position.x = THREE.MathUtils.damp(khushi.root.position.x, kTargetX, 8, delta);
      khushi.root.position.z = THREE.MathUtils.damp(khushi.root.position.z, kTargetZ, 8, delta);
      khushi.root.rotation.y = dampAngle(khushi.root.rotation.y, kTargetRot, 10, delta);

      animateCharacterRig(harshit, elapsed, danceMoving, act, 'harshit');
      animateCharacterRig(khushi, elapsed, danceMoving, act, 'khushi');

      if (
        (act === 'cheers' ||
          act === 'holdhands' ||
          act === 'feed' ||
          act === 'hug' ||
          act === 'kiss' ||
          act === 'flower' ||
          act === 'dance') &&
        Math.random() < delta * 2.1
      ) {
        spawnHeartBurst(1);
      }

      for (const p of heartParticles) {
        if (!p.active) continue;
        p.age += delta;
        if (p.age >= p.life) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        const t = p.age / p.life;
        p.mesh.position.x += p.vx * delta;
        p.mesh.position.y += p.vy * delta;
        p.mesh.position.z += p.vz * delta;
        p.mesh.rotation.y += p.spin * delta;
        const scale =
          t < 0.2
            ? THREE.MathUtils.lerp(0.4, 1.1, t / 0.2)
            : THREE.MathUtils.lerp(1.1, 0.1, (t - 0.2) / 0.8);
        p.mesh.scale.setScalar(Math.max(0.05, scale));
      }

      if (camPresetRef.current) {
        const [px, py, pz] = camPresetRef.current.pos;
        const [tx, ty, tz] = camPresetRef.current.target;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, px, 7, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, py, 7, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, pz, 7, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, tx, 7, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, ty, 7, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, tz, 7, delta);
        if (Math.hypot(camera.position.x - px, camera.position.z - pz) < 0.05) {
          camPresetRef.current = null;
        }
      } else {
        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTargetX, 6, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTargetY, 6, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTargetZ, 6, delta);
      }
      controls.update();

      world.update(delta, elapsed);
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.LineSegments ||
          obj instanceof THREE.Points ||
          obj instanceof THREE.Sprite
        ) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      harshit.faceTextures.normal.dispose();
      harshit.faceTextures.happy.dispose();
      harshit.faceTextures.kiss.dispose();
      khushi.faceTextures.normal.dispose();
      khushi.faceTextures.happy.dispose();
      khushi.faceTextures.kiss.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  function selectDinnerAction(action: DinnerAction, msg: string) {
    setCurrentAction(action);
    actionRef.current = action;
    playCelebrationChime();
    if (action !== 'dine') {
      heartBurstTriggerRef.current?.(12);
    }
    if (action === 'hug' || action === 'kiss' || action === 'flower' || action === 'dance') {
      camPresetRef.current = {
        pos: [3.2, 1.75, 1.65],
        target: [1.55, 1.08, 0],
      };
    } else {
      camPresetRef.current = {
        pos: [2.25, 1.95, 2.05],
        target: [0, 1.02, 0],
      };
    }
    setToastText(msg);
  }

  return (
    <div className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#090814] select-none">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Top Bar */}
      <div className="pointer-events-none fixed top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#342338] bg-[#120E19]/92 px-3 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.6)]">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-[#3A283F] bg-[#1C1424] px-3 py-1.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#271C33] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div className="pr-1">
            <p className="font-serif text-sm sm:text-base font-medium text-[#FAF6EE] leading-tight flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-[#F4B45A]" aria-hidden="true" />
              <span>Candlelight Dinner Date</span>
            </p>
            <p className="text-[11px] text-[#C2B4C4] leading-tight">{toastText}</p>
          </div>
        </div>

        {/* Camera Angle Presets */}
        <div className="pointer-events-auto hidden sm:flex items-center gap-1.5 rounded-xl border border-[#342338] bg-[#120E19]/90 px-2.5 py-1.5 text-[11px] text-[#D8CBD9]">
          <Camera className="h-3.5 w-3.5 text-[#E88A97] mr-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              camPresetRef.current = { pos: [2.25, 1.95, 2.05], target: [0, 1.02, 0] };
            }}
            className="rounded-md px-2 py-1 hover:bg-[#251A2E] cursor-pointer"
          >
            Table View
          </button>
          <button
            type="button"
            onClick={() => {
              camPresetRef.current = { pos: [1.55, 1.48, 0.95], target: [0, 1.06, 0.05] };
            }}
            className="rounded-md px-2 py-1 hover:bg-[#251A2E] cursor-pointer"
          >
            Close Up
          </button>
          <button
            type="button"
            onClick={() => {
              camPresetRef.current = { pos: [3.4, 2.55, 3.3], target: [0.4, 1.0, 0] };
            }}
            className="rounded-md px-2 py-1 hover:bg-[#251A2E] cursor-pointer"
          >
            Rooftop View
          </button>
        </div>
      </div>

      {/* Bottom Interactive Candlelight Date Dock */}
      <div className="fixed bottom-4 left-1/2 z-20 w-[min(880px,95vw)] -translate-x-1/2 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setHudCollapsed((c) => !c)}
          className="mb-1.5 inline-flex items-center gap-1 rounded-lg border border-[#36253A] bg-[#120E19]/92 px-3 py-1 text-[11px] text-[#C8C0CC] hover:text-[#FAF6EE] cursor-pointer"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Date Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="w-full rounded-2xl border border-[#342338] bg-[#120E19]/94 px-3.5 py-2.5 shadow-[0_16px_44px_rgba(0,0,0,0.7)] flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() =>
                selectDinnerAction('dine', 'Gazing warmly at each other by candlelight 😍🕯️')
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'dine'
                  ? 'bg-[#A62D3F] text-[#FAF6EE]'
                  : 'border border-[#38273C] bg-[#1B1422] text-[#FAF6EE] hover:bg-[#261B30]'
              }`}
            >
              <span>Dine 😍</span>
            </button>

            <button
              type="button"
              onClick={() =>
                selectDinnerAction('cheers', 'Cheers to us — 12 December 2026 & forever 🥂✨')
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'cheers'
                  ? 'bg-[#C48236] text-[#1A1109]'
                  : 'border border-[#38273C] bg-[#1B1422] text-[#F7DFBE] hover:bg-[#261B30]'
              }`}
            >
              <span>Cheers 🥂</span>
            </button>

            <button
              type="button"
              onClick={() =>
                selectDinnerAction('holdhands', 'Holding hands across the glowing candles 🤝💖')
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'holdhands'
                  ? 'bg-[#B33951] text-[#FAF6EE]'
                  : 'border border-[#38273C] bg-[#1B1422] text-[#F4D9DF] hover:bg-[#261B30]'
              }`}
            >
              <span>Hold Hands 🤝</span>
            </button>

            <button
              type="button"
              onClick={() =>
                selectDinnerAction('feed', 'Harshit feeds Khushi a sweet strawberry dessert bite 🍰💖')
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'feed'
                  ? 'bg-[#C44569] text-[#FAF6EE]'
                  : 'border border-[#38273C] bg-[#1B1422] text-[#F4D9DF] hover:bg-[#261B30]'
              }`}
            >
              <span>Feed Cake 🍰</span>
            </button>

            <button
              type="button"
              onClick={() =>
                selectDinnerAction('flower', 'Kneeling with a red rose under the starlight 🌹✨')
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'flower'
                  ? 'bg-[#B8324F] text-[#FAF6EE]'
                  : 'border border-[#38273C] bg-[#1B1422] text-[#F4D9DF] hover:bg-[#261B30]'
              }`}
            >
              <span>Rose 🌹</span>
            </button>

            <button
              type="button"
              onClick={() =>
                selectDinnerAction('kiss', 'Sweet moonlight kiss under the fairy lights 😘💖')
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'kiss'
                  ? 'bg-[#A62D3F] text-[#FAF6EE]'
                  : 'border border-[#38273C] bg-[#1B1422] text-[#F4D9DF] hover:bg-[#261B30]'
              }`}
            >
              <span>Kiss 😘</span>
            </button>

            <button
              type="button"
              onClick={() =>
                selectDinnerAction('hug', 'Tight warm hug beside the candlelit terrace 🤗💖')
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'hug'
                  ? 'bg-[#9E2B48] text-[#FAF6EE]'
                  : 'border border-[#38273C] bg-[#1B1422] text-[#FAF6EE] hover:bg-[#261B30]'
              }`}
            >
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hug 🤗</span>
            </button>

            <button
              type="button"
              onClick={() =>
                selectDinnerAction('dance', 'Slow romantic dance under the night sky 💃🕺')
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'dance'
                  ? 'bg-[#8F385A] text-[#FAF6EE]'
                  : 'border border-[#38273C] bg-[#1B1422] text-[#F4D9DF] hover:bg-[#261B30]'
              }`}
            >
              <span>Slow Dance 💃</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playCelebrationChime();
                heartBurstTriggerRef.current?.(16);
                setToastText(
                  activeRole === 'khushi'
                    ? 'Khushi sent a shower of love across the table ❤️'
                    : 'Harshit sent a shower of love across the table ❤️',
                );
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#38273C] bg-[#1B1422] px-3 py-1.5 text-xs text-[#F4D9DF] hover:bg-[#261B30] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E05A6D]" aria-hidden="true" />
              <span>Heart ❤️</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next: PartnerRole = activeRole === 'khushi' ? 'partner' : 'khushi';
                onChangeRole(next);
                setToastText(`Date POV: ${next === 'khushi' ? 'Khushi 🌸' : 'Harshit 💙'}`);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#38273C] bg-[#1B1422] px-3 py-1.5 text-xs text-[#E2DBE6] hover:bg-[#261B30] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{activeRole === 'khushi' ? 'Khushi 🌸' : 'Harshit 💙'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMusicOn((m) => !m)}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                musicOn
                  ? 'border-[#5A2D3F] bg-[#26141D] text-[#F4D9DF]'
                  : 'border-[#38273C] bg-[#1B1422] text-[#C8C0CC]'
              }`}
            >
              {musicOn ? (
                <Volume2 className="h-3.5 w-3.5 text-[#E88A97]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{musicOn ? 'Waltz On 🎻' : 'Waltz Off'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
