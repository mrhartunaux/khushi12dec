import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  Handshake,
  Heart,
  Keyboard,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { animateCharacterRig, buildChibiCharacter, createHeartGeometry } from '../tour/coupleModels';
import {
  animateBeachBot,
  BALL_RADIUS,
  buildVolleyballWorld,
  COURT_HALF_L,
  COURT_HALF_W,
  NET_TOP_Y,
} from '../tour/volleyballWorld';
import {
  playCelebrationChime,
  playVolleyballHit,
  playVolleyballWhistle,
  startDanceMelody,
} from '../utils/soundChime';
import type { PartnerRole } from './PrivateWorld';

export type VolleyballMode = 'coop' | 'allies' | 'opponents';

interface VolleyballPageProps {
  activeRole: PartnerRole;
  onChangeRole: (role: PartnerRole) => void;
  onBack: () => void;
}

interface ActorState {
  x: number;
  y: number;
  z: number;
  vy: number;
  rotY: number;
  hitCooldown: number;
  animAction: 'vb_idle' | 'vb_bump' | 'vb_jump' | 'vb_celebrate';
  animTimer: number;
}

const GRAVITY = 10.8;
const WIN_SCORE = 7;
const BEST_RALLY_KEY = 'khushi_volleyball_best_rally_2026';

// Scratch vectors (zero GC allocations inside render loop)
const _camDir = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

function predictLanding(
  bx: number,
  by: number,
  bz: number,
  bvx: number,
  bvy: number,
  bvz: number,
  targetY = BALL_RADIUS,
): { x: number; z: number; t: number } {
  const disc = bvy * bvy + 2 * GRAVITY * Math.max(0, by - targetY);
  const t = Math.max(0.05, (bvy + Math.sqrt(disc)) / GRAVITY);
  return {
    x: bx + bvx * t,
    z: bz + bvz * t,
    t,
  };
}

function computeNetSafeArc(
  fromX: number,
  fromY: number,
  fromZ: number,
  toX: number,
  toY: number,
  toZ: number,
  desiredTime: number,
): { vx: number; vy: number; vz: number } {
  let flightTime = Math.max(0.5, desiredTime);
  const crossesNet = (fromZ > 0 && toZ < 0) || (fromZ < 0 && toZ > 0);
  if (crossesNet && Math.abs(toZ - fromZ) > 0.2) {
    // Ensure arc clears NET_TOP_Y cleanly at z = 0
    for (let attempt = 0; attempt < 4; attempt++) {
      const tCross = (Math.abs(fromZ) / Math.abs(toZ - fromZ)) * flightTime;
      const vyCheck = (toY - fromY + 0.5 * GRAVITY * flightTime * flightTime) / flightTime;
      const yAtNet = fromY + vyCheck * tCross - 0.5 * GRAVITY * tCross * tCross;
      if (yAtNet >= NET_TOP_Y + 0.24) break;
      flightTime += 0.16;
    }
  }
  return {
    vx: (toX - fromX) / flightTime,
    vy: (toY - fromY + 0.5 * GRAVITY * flightTime * flightTime) / flightTime,
    vz: (toZ - fromZ) / flightTime,
  };
}

function dampAngle(current: number, target: number, lambda: number, delta: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, delta * lambda);
}

export function VolleyballPage({ activeRole, onChangeRole, onBack }: VolleyballPageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<VolleyballMode>('allies');
  const activeRoleRef = useRef<PartnerRole>(activeRole);
  const twoPlayerRef = useRef<boolean>(false);
  const autoBumpRef = useRef<boolean>(true);
  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const p1HitTriggerRef = useRef<boolean>(false);
  const p2HitTriggerRef = useRef<boolean>(false);
  const resetMatchTriggerRef = useRef<((serveRightAway?: boolean) => void) | null>(null);
  const heartBurstTriggerRef = useRef<((count?: number) => void) | null>(null);
  const camPresetRef = useRef<{ pos: [number, number, number]; target: [number, number, number] } | null>(
    null,
  );

  const [mode, setMode] = useState<VolleyballMode>('allies');
  const [twoPlayer, setTwoPlayer] = useState<boolean>(false);
  const [autoBump, setAutoBump] = useState<boolean>(true);
  const [musicOn, setMusicOn] = useState<boolean>(false);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);

  const [nearScore, setNearScore] = useState<number>(0);
  const [farScore, setFarScore] = useState<number>(0);
  const [rallyStreak, setRallyStreak] = useState<number>(0);
  const [bestRally, setBestRally] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_RALLY_KEY) || '0');
      return Number.isFinite(saved) ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [winnerBanner, setWinnerBanner] = useState<string | null>(null);
  const [waitingToServe, setWaitingToServe] = useState<boolean>(true);
  const [toastText, setToastText] = useState<string>(
    'Harshit & Khushi teamed up as Allies! Tap Hit / Space to serve 🏐💛',
  );
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const joyActiveRef = useRef<boolean>(false);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const bestRallyRef = useRef<number>(bestRally);

  useEffect(() => {
    bestRallyRef.current = bestRally;
  }, [bestRally]);

  useEffect(() => {
    activeRoleRef.current = activeRole;
  }, [activeRole]);

  useEffect(() => {
    twoPlayerRef.current = twoPlayer;
  }, [twoPlayer]);

  useEffect(() => {
    autoBumpRef.current = autoBump;
  }, [autoBump]);

  useEffect(() => {
    if (!musicOn) return;
    const stopMusic = startDanceMelody();
    return () => stopMusic();
  }, [musicOn]);

  // Three.js Volleyball Physics & Game Loop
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
    scene.background = new THREE.Color(0xe6a787);
    scene.fog = new THREE.FogExp2(0xeab592, 0.008);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);
    camera.position.set(0, 5.15, 10.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Warm golden-hour beach key light + cool sky/sand bounce fill
    const hemiLight = new THREE.HemisphereLight(0xcce2ff, 0xd4a46a, 1.25);
    scene.add(hemiLight);

    const sunsetKey = new THREE.DirectionalLight(0xffdfb0, 2.2);
    sunsetKey.position.set(8, 15, -18);
    if (!isSoftwareGl) {
      sunsetKey.castShadow = true;
      sunsetKey.shadow.mapSize.width = 1024;
      sunsetKey.shadow.mapSize.height = 1024;
      sunsetKey.shadow.camera.left = -12;
      sunsetKey.shadow.camera.right = 12;
      sunsetKey.shadow.camera.top = 12;
      sunsetKey.shadow.camera.bottom = -12;
      sunsetKey.shadow.bias = -0.0005;
      sunsetKey.shadow.normalBias = 0.02;
    }
    scene.add(sunsetKey);

    const frontFill = new THREE.DirectionalLight(0xffeedd, 0.75);
    frontFill.position.set(-4, 7, 12);
    scene.add(frontFill);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.5;
    controls.maxDistance = 17.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.target.set(0, 1.15, -0.35);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const world = buildVolleyballWorld(scene, maxAniso, isSoftwareGl);

    const harshit = buildChibiCharacter('harshit', world.shadowTex, maxAniso);
    const khushi = buildChibiCharacter('khushi', world.shadowTex, maxAniso);
    scene.add(harshit.root, khushi.root);

    // Pooled floating 3D celebration hearts
    const HEART_POOL_SIZE = 20;
    const burstHeartGeo = createHeartGeometry(0.11);
    const burstHeartColors = [0xff4d6d, 0xff8fab, 0xffd166, 0xe03b5a];
    const burstHeartMats = burstHeartColors.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.9,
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
        life: 1.7,
        vx: 0,
        vy: 0.9,
        vz: 0,
        spin: 2,
      });
    }

    const spawnHeartBurst = (count = 10, cx = 0, cz = 2.0) => {
      let spawned = 0;
      for (const p of heartParticles) {
        if (spawned >= count) break;
        if (!p.active) {
          p.active = true;
          p.age = 0;
          p.life = 1.3 + Math.random() * 0.7;
          const angle = Math.random() * Math.PI * 2;
          const radius = 0.12 + Math.random() * 0.45;
          p.mesh.position.set(
            cx + Math.cos(angle) * radius,
            1.6 + Math.random() * 0.35,
            cz + Math.sin(angle) * radius,
          );
          p.vx = Math.cos(angle) * (0.3 + Math.random() * 0.35);
          p.vy = 0.9 + Math.random() * 0.7;
          p.vz = Math.sin(angle) * (0.3 + Math.random() * 0.35);
          p.spin = (Math.random() > 0.5 ? 1 : -1) * (2.2 + Math.random() * 2.5);
          p.mesh.scale.setScalar(0.5);
          p.mesh.visible = true;
          spawned++;
        }
      }
    };
    heartBurstTriggerRef.current = (c) =>
      spawnHeartBurst(c, khushi.root.position.x, khushi.root.position.z);

    // Match Physics & Actor State
    const khushiState: ActorState = {
      x: -1.1,
      y: 0,
      z: 3.0,
      vy: 0,
      rotY: Math.PI,
      hitCooldown: 0,
      animAction: 'vb_idle',
      animTimer: 0,
    };
    const harshitState: ActorState = {
      x: 1.1,
      y: 0,
      z: 3.4,
      vy: 0,
      rotY: Math.PI,
      hitCooldown: 0,
      animAction: 'vb_idle',
      animTimer: 0,
    };
    const leoState: ActorState = {
      x: -1.25,
      y: 0,
      z: -2.85,
      vy: 0,
      rotY: 0,
      hitCooldown: 0,
      animAction: 'vb_idle',
      animTimer: 0,
    };
    const mayaState: ActorState = {
      x: 1.25,
      y: 0,
      z: -3.35,
      vy: 0,
      rotY: 0,
      hitCooldown: 0,
      animAction: 'vb_idle',
      animTimer: 0,
    };

    const ball = {
      x: 0,
      y: 1.5,
      z: 2.8,
      vx: 0,
      vy: 0,
      vz: 0,
      spinX: 0,
      spinZ: 0,
      lastTouchSide: 'near' as 'near' | 'far',
      nearTouches: 0,
      farTouches: 0,
    };

    let phase: 'serve' | 'rally' | 'point_pause' | 'match_over' = 'serve';
    let serveSide: 'near' | 'far' = 'near';
    let pauseTimer = 0;
    let scoreNearLocal = 0;
    let scoreFarLocal = 0;
    let rallyLocal = 0;

    function syncBoardLabels() {
      const m = modeRef.current;
      if (m === 'coop') {
        world.updateScoreboard('RALLY', rallyLocal, 'BEST', bestRallyRef.current);
      } else if (m === 'allies') {
        world.updateScoreboard('US (2v2)', scoreNearLocal, 'BOTS', scoreFarLocal);
      } else {
        const nearName = activeRoleRef.current === 'khushi' ? 'KHUSHI' : 'HARSHIT';
        const farName = activeRoleRef.current === 'khushi' ? 'HARSHIT' : 'KHUSHI';
        world.updateScoreboard(nearName, scoreNearLocal, farName, scoreFarLocal);
      }
    }

    function placeActorsForPoint(m: VolleyballMode) {
      const controllingHarshit = activeRoleRef.current === 'partner';
      if (m === 'allies') {
        world.setBotsVisible(true);
        if (controllingHarshit) {
          harshitState.x = -1.2;
          harshitState.z = 2.95;
          khushiState.x = 1.25;
          khushiState.z = 3.35;
        } else {
          khushiState.x = -1.2;
          khushiState.z = 2.95;
          harshitState.x = 1.25;
          harshitState.z = 3.35;
        }
        harshitState.rotY = Math.PI;
        khushiState.rotY = Math.PI;
        leoState.x = -1.25;
        leoState.z = -2.8;
        leoState.rotY = 0;
        mayaState.x = 1.25;
        mayaState.z = -3.35;
        mayaState.rotY = 0;
      } else {
        world.setBotsVisible(false);
        const nearActor = controllingHarshit ? harshitState : khushiState;
        const farActor = controllingHarshit ? khushiState : harshitState;
        nearActor.x = 0;
        nearActor.z = 3.3;
        nearActor.rotY = Math.PI;
        farActor.x = 0;
        farActor.z = -3.3;
        farActor.rotY = 0;
      }
      [khushiState, harshitState, leoState, mayaState].forEach((a) => {
        a.y = 0;
        a.vy = 0;
        a.hitCooldown = 0;
        a.animAction = 'vb_idle';
        a.animTimer = 0;
      });
    }

    function setupServe(side: 'near' | 'far', fullReset = false) {
      const m = modeRef.current;
      if (fullReset) {
        scoreNearLocal = 0;
        scoreFarLocal = 0;
        rallyLocal = 0;
        setNearScore(0);
        setFarScore(0);
        setRallyStreak(0);
        setWinnerBanner(null);
      }
      serveSide = side;
      phase = 'serve';
      pauseTimer = side === 'far' && !twoPlayerRef.current ? 1.05 : 0;
      setWaitingToServe(true);
      placeActorsForPoint(m);
      ball.nearTouches = 0;
      ball.farTouches = 0;
      ball.lastTouchSide = side;
      syncBoardLabels();
    }

    resetMatchTriggerRef.current = (fullReset = true) => {
      setupServe('near', fullReset);
    };

    setupServe('near', true);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Keyboard State (Player 1: WASD + Space, Player 2: Arrows + Enter)
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        p1HitTriggerRef.current = true;
      }
      if ((e.code === 'Enter' || e.code === 'ShiftRight') && !e.repeat) {
        if (twoPlayerRef.current) {
          p2HitTriggerRef.current = true;
        } else {
          p1HitTriggerRef.current = true;
        }
      }
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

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

    function moveActor(
      actor: ActorState,
      ix: number,
      iy: number,
      minZ: number,
      maxZ: number,
      speed: number,
      delta: number,
      facingSign: number,
    ): boolean {
      const mag = Math.hypot(ix, iy);
      const isMoving = mag > 0.12;
      if (isMoving) {
        const nx = ix / Math.max(1, mag);
        const ny = iy / Math.max(1, mag);

        camera.getWorldDirection(_camDir);
        _camDir.y = 0;
        if (_camDir.lengthSq() < 0.0001) _camDir.set(0, 0, -1);
        _camDir.normalize();
        _camRight.crossVectors(_camDir, _upAxis).normalize();
        _moveDir.set(0, 0, 0).addScaledVector(_camRight, nx).addScaledVector(_camDir, -ny).normalize();

        actor.x = THREE.MathUtils.clamp(
          actor.x + _moveDir.x * speed * delta,
          -COURT_HALF_W - 0.55,
          COURT_HALF_W + 0.55,
        );
        actor.z = THREE.MathUtils.clamp(actor.z + _moveDir.z * speed * delta, minZ, maxZ);
        const moveRot = Math.atan2(_moveDir.x, _moveDir.z);
        actor.rotY = dampAngle(actor.rotY, moveRot, 12, delta);
      } else {
        const idleFacing = facingSign > 0 ? Math.PI : 0;
        actor.rotY = dampAngle(actor.rotY, idleFacing, 8, delta);
      }
      return isMoving;
    }

    function moveAiToward(
      actor: ActorState,
      tx: number,
      tz: number,
      minZ: number,
      maxZ: number,
      speed: number,
      delta: number,
      idleFacing: number,
    ): boolean {
      const dx = tx - actor.x;
      const dz = tz - actor.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.14) {
        const step = Math.min(dist, speed * delta);
        actor.x = THREE.MathUtils.clamp(
          actor.x + (dx / dist) * step,
          -COURT_HALF_W - 0.45,
          COURT_HALF_W + 0.45,
        );
        actor.z = THREE.MathUtils.clamp(actor.z + (dz / dist) * step, minZ, maxZ);
        actor.rotY = dampAngle(actor.rotY, Math.atan2(dx, dz), 10, delta);
        return true;
      }
      actor.rotY = dampAngle(actor.rotY, idleFacing, 8, delta);
      return false;
    }

    function updateActorJumpAndTimers(actor: ActorState, delta: number) {
      if (actor.hitCooldown > 0) actor.hitCooldown = Math.max(0, actor.hitCooldown - delta);
      if (actor.animTimer > 0) {
        actor.animTimer = Math.max(0, actor.animTimer - delta);
        if (actor.animTimer === 0 && actor.y <= 0.01) {
          actor.animAction = 'vb_idle';
        }
      }
      if (actor.y > 0 || actor.vy !== 0) {
        actor.vy -= 14.5 * delta;
        actor.y += actor.vy * delta;
        if (actor.y <= 0) {
          actor.y = 0;
          actor.vy = 0;
          if (actor.animTimer === 0) actor.animAction = 'vb_idle';
        }
      }
    }

    function performHit(
      actor: ActorState,
      side: 'near' | 'far',
      isSpike: boolean,
      targetX: number,
      targetZ: number,
      flightTime: number,
      countAsRallyCross: boolean,
      sameSideSet = false,
    ) {
      const arc = computeNetSafeArc(
        ball.x,
        Math.max(1.05, ball.y),
        ball.z,
        targetX,
        sameSideSet ? 0.35 : 0.22,
        targetZ,
        flightTime,
      );
      ball.vx = arc.vx;
      ball.vy = arc.vy;
      ball.vz = arc.vz;
      ball.spinX = isSpike ? -11 : -6;
      ball.spinZ = (Math.random() - 0.5) * 4;

      actor.hitCooldown = 0.42;
      actor.animAction = isSpike ? 'vb_jump' : 'vb_bump';
      actor.animTimer = 0.36;
      actor.rotY = side === 'near' ? Math.PI : 0;

      playVolleyballHit(isSpike ? 'spike' : 'soft');

      if (!sameSideSet) {
        if (side === 'near') {
          ball.nearTouches = 0;
          ball.farTouches = 0;
        } else {
          ball.farTouches = 0;
          ball.nearTouches = 0;
        }
        ball.lastTouchSide = side;

        if (countAsRallyCross && modeRef.current === 'coop') {
          rallyLocal += 1;
          setRallyStreak(rallyLocal);
          if (rallyLocal > bestRallyRef.current) {
            bestRallyRef.current = rallyLocal;
            setBestRally(rallyLocal);
            try {
              localStorage.setItem(BEST_RALLY_KEY, String(rallyLocal));
            } catch {
              // Ignore storage error
            }
          }
          if (rallyLocal % 5 === 0) {
            spawnHeartBurst(8, ball.x, ball.z);
          }
          syncBoardLabels();
        }
      }
    }

    function awardPoint(winnerSide: 'near' | 'far', reason: string) {
      const m = modeRef.current;
      playVolleyballWhistle();
      setWaitingToServe(false);

      if (m === 'coop') {
        phase = 'point_pause';
        pauseTimer = 1.6;
        serveSide = 'near';
        setToastText(`Rally ended at ${rallyLocal} touches! Press Hit/Space to rally again 💕`);
        rallyLocal = 0;
        setRallyStreak(0);
        syncBoardLabels();
        return;
      }

      if (winnerSide === 'near') {
        scoreNearLocal += 1;
        setNearScore(scoreNearLocal);
        khushiState.animAction = 'vb_celebrate';
        khushiState.animTimer = 1.4;
        if (m === 'allies') {
          harshitState.animAction = 'vb_celebrate';
          harshitState.animTimer = 1.4;
        }
        spawnHeartBurst(12, khushiState.x, khushiState.z);
      } else {
        scoreFarLocal += 1;
        setFarScore(scoreFarLocal);
        if (m === 'allies') {
          leoState.animAction = 'vb_celebrate';
          leoState.animTimer = 1.4;
          mayaState.animAction = 'vb_celebrate';
          mayaState.animTimer = 1.4;
        } else {
          const farActor = activeRoleRef.current === 'khushi' ? harshitState : khushiState;
          farActor.animAction = 'vb_celebrate';
          farActor.animTimer = 1.4;
          spawnHeartBurst(8, farActor.x, farActor.z);
        }
      }
      syncBoardLabels();

      if (scoreNearLocal >= WIN_SCORE || scoreFarLocal >= WIN_SCORE) {
        phase = 'match_over';
        playCelebrationChime();
        spawnHeartBurst(18, 0, 0);
        const nearWon = scoreNearLocal >= WIN_SCORE;
        const winText =
          m === 'allies'
            ? nearWon
              ? 'Harshit & Khushi Win Together! 🏆💛'
              : 'Sunny Bots took this set — Rematch? 🏐'
            : nearWon
              ? `${activeRoleRef.current === 'khushi' ? 'Khushi' : 'Harshit'} Wins the Set! 🏆💖`
              : `${activeRoleRef.current === 'khushi' ? 'Harshit' : 'Khushi'} Wins the Set! 🏆💙`;
        setWinnerBanner(winText);
        setToastText(winText);
      } else {
        phase = 'point_pause';
        pauseTimer = 1.5;
        serveSide = winnerSide;
        setToastText(reason);
      }
    }

    function tick() {
      const delta = Math.min(clock.getDelta(), 0.06);
      const elapsed = clock.getElapsedTime();
      const m = modeRef.current;
      const controllingHarshit = activeRoleRef.current === 'partner';

      const nearPrimary = controllingHarshit ? harshitState : khushiState;
      const partnerActor = controllingHarshit ? khushiState : harshitState;

      // Update jump & anim timers
      updateActorJumpAndTimers(khushiState, delta);
      updateActorJumpAndTimers(harshitState, delta);
      updateActorJumpAndTimers(leoState, delta);
      updateActorJumpAndTimers(mayaState, delta);

      // Player 1 Input (WASD + Touch Joystick; Arrows too when 1P mode)
      let p1x = joystickVecRef.current.x;
      let p1y = joystickVecRef.current.y;
      if (keys['KeyW']) p1y -= 1;
      if (keys['KeyS']) p1y += 1;
      if (keys['KeyA']) p1x -= 1;
      if (keys['KeyD']) p1x += 1;
      if (!twoPlayerRef.current) {
        if (keys['ArrowUp']) p1y -= 1;
        if (keys['ArrowDown']) p1y += 1;
        if (keys['ArrowLeft']) p1x -= 1;
        if (keys['ArrowRight']) p1x += 1;
      }

      const p1Moved = moveActor(nearPrimary, p1x, p1y, 0.55, COURT_HALF_L + 0.35, 5.2, delta, 1);

      // Player 1 Jump / Serve / Hit Action
      const p1Pressed = p1HitTriggerRef.current;
      p1HitTriggerRef.current = false;

      if (p1Pressed) {
        if (phase === 'serve' && serveSide === 'near') {
          phase = 'rally';
          setWaitingToServe(false);
          playVolleyballWhistle();
          ball.x = nearPrimary.x;
          ball.y = 1.55;
          ball.z = nearPrimary.z - 0.35;
          const serveTargetX =
            m === 'coop' ? 0 : THREE.MathUtils.clamp(-nearPrimary.x * 0.55 + (Math.random() - 0.5) * 2.2, -2.4, 2.4);
          const serveTargetZ = m === 'coop' ? -3.1 : -3.4 - Math.random() * 1.1;
          performHit(nearPrimary, 'near', true, serveTargetX, serveTargetZ, 1.38, false);
          setToastText(
            m === 'allies'
              ? 'Great serve! Work together with your partner 🤝🏐'
              : m === 'coop'
                ? 'Keep the rally going together! 💕'
                : 'Game on! Aim for the corners 🔥',
          );
        } else if (nearPrimary.y <= 0.02) {
          nearPrimary.vy = 5.45;
          nearPrimary.animAction = 'vb_jump';
          nearPrimary.animTimer = 0.42;
        }
      }

      // Secondary Actor Control (2P Keyboard vs Smart AI)
      let partnerMoved = false;
      let leoMoved = false;
      let mayaMoved = false;
      let p2Pressed = false;

      const pred =
        phase === 'rally'
          ? predictLanding(ball.x, ball.y, ball.z, ball.vx, ball.vy, ball.vz, BALL_RADIUS)
          : { x: 0, z: 2.5, t: 0.5 };

      if (twoPlayerRef.current) {
        let p2x = 0;
        let p2y = 0;
        if (keys['ArrowUp']) p2y -= 1;
        if (keys['ArrowDown']) p2y += 1;
        if (keys['ArrowLeft']) p2x -= 1;
        if (keys['ArrowRight']) p2x += 1;

        const minZ2 = m === 'allies' ? 0.55 : -COURT_HALF_L - 0.35;
        const maxZ2 = m === 'allies' ? COURT_HALF_L + 0.35 : -0.55;
        partnerMoved = moveActor(
          partnerActor,
          p2x,
          p2y,
          minZ2,
          maxZ2,
          5.2,
          delta,
          m === 'allies' ? 1 : -1,
        );

        p2Pressed = p2HitTriggerRef.current;
        p2HitTriggerRef.current = false;
        if (p2Pressed) {
          if (phase === 'serve' && serveSide === 'far' && m !== 'allies') {
            phase = 'rally';
            setWaitingToServe(false);
            playVolleyballWhistle();
            ball.x = partnerActor.x;
            ball.y = 1.55;
            ball.z = partnerActor.z + 0.35;
            performHit(partnerActor, 'far', true, nearPrimary.x * 0.4, 3.2, 1.38, false);
          } else if (partnerActor.y <= 0.02) {
            partnerActor.vy = 5.45;
            partnerActor.animAction = 'vb_jump';
            partnerActor.animTimer = 0.42;
          }
        }
      } else {
        // Smart AI for Partner (Ally in 2v2, Rival in 1v1, Rally Partner in Coop)
        if (m === 'allies') {
          const ballOnNear = phase === 'rally' && (ball.z > -0.6 || ball.vz > 0);
          const dSelf = Math.hypot(pred.x - nearPrimary.x, pred.z - nearPrimary.z);
          const dAlly = Math.hypot(pred.x - partnerActor.x, pred.z - partnerActor.z);
          const allyShouldCover = ballOnNear && (dAlly + 0.25 < dSelf || ball.nearTouches === 1);
          const tx = allyShouldCover ? pred.x : nearPrimary.x < 0 ? 1.45 : -1.45;
          const tz = allyShouldCover ? THREE.MathUtils.clamp(pred.z, 0.8, 4.9) : 3.25;
          partnerMoved = moveAiToward(partnerActor, tx, tz, 0.7, 5.0, 4.35, delta, Math.PI);
        } else {
          const ballComingFar = phase === 'rally' && (ball.z < 0.8 || ball.vz < 0);
          const tx = ballComingFar ? THREE.MathUtils.clamp(pred.x, -3.1, 3.1) : 0;
          const tz = ballComingFar ? THREE.MathUtils.clamp(pred.z, -5.0, -0.8) : -3.2;
          const aiSpeed = m === 'coop' ? 5.3 : 4.25;
          partnerMoved = moveAiToward(partnerActor, tx, tz, -5.1, -0.7, aiSpeed, delta, 0);
        }
      }

      // Sunset Beach Bots AI (Active ONLY in 2v2 Allies Mode)
      if (m === 'allies') {
        const ballComingFar = phase === 'rally' && (ball.z < 0.6 || ball.vz < 0);
        const leoCovers = ballComingFar && pred.x <= 0.25;
        const mayaCovers = ballComingFar && pred.x > 0.25;

        leoMoved = moveAiToward(
          leoState,
          leoCovers ? THREE.MathUtils.clamp(pred.x, -3.1, 1.2) : -1.35,
          leoCovers ? THREE.MathUtils.clamp(pred.z, -5.0, -0.75) : -2.85,
          -5.1,
          -0.7,
          3.95,
          delta,
          0,
        );
        mayaMoved = moveAiToward(
          mayaState,
          mayaCovers ? THREE.MathUtils.clamp(pred.x, -1.2, 3.1) : 1.35,
          mayaCovers ? THREE.MathUtils.clamp(pred.z, -5.0, -0.75) : -3.35,
          -5.1,
          -0.7,
          3.95,
          delta,
          0,
        );
      }

      // Phase Logic: Serve Hold, Point Pause, or Live Ball Physics
      if (phase === 'serve') {
        const serverActor =
          serveSide === 'near'
            ? nearPrimary
            : m === 'allies'
              ? leoState
              : partnerActor;
        const offsetZ = serveSide === 'near' ? -0.36 : 0.36;
        ball.x = serverActor.x + 0.12;
        ball.y = 1.24 + Math.sin(elapsed * 4) * 0.04;
        ball.z = serverActor.z + offsetZ;

        if (serveSide === 'far' && (!twoPlayerRef.current || m === 'allies')) {
          pauseTimer -= delta;
          if (pauseTimer <= 0) {
            phase = 'rally';
            setWaitingToServe(false);
            playVolleyballWhistle();
            const targetX = (Math.random() - 0.5) * 3.8;
            const targetZ = 2.6 + Math.random() * 1.6;
            performHit(serverActor, 'far', false, targetX, targetZ, 1.48, false);
          }
        }
      } else if (phase === 'point_pause') {
        pauseTimer -= delta;
        if (pauseTimer <= 0) {
          setupServe(serveSide, false);
        }
      } else if (phase === 'rally') {
        ball.vy -= GRAVITY * delta;
        ball.x += ball.vx * delta;
        ball.y += ball.vy * delta;
        ball.z += ball.vz * delta;
        world.ballMesh.rotation.x += ball.spinX * delta;
        world.ballMesh.rotation.z += ball.spinZ * delta;

        // Net collision check
        if (Math.abs(ball.z) < 0.2 && ball.y < NET_TOP_Y + 0.12 && ball.y > 0.9) {
          ball.vz = -ball.vz * 0.42;
          ball.vx *= 0.6;
          ball.vy = Math.min(ball.vy, 1.5);
          ball.z = ball.z >= 0 ? 0.22 : -0.22;
          playVolleyballHit('soft');
        }

        // Player Hit Checks (Near Court Actors)
        const checkPlayerHit = (
          actor: ActorState,
          side: 'near' | 'far',
          isHuman: boolean,
          isPressedNow: boolean,
        ) => {
          if (actor.hitCooldown > 0) return false;
          const distXZ = Math.hypot(ball.x - actor.x, ball.z - actor.z);
          const actorReachY = 1.42 + actor.y;
          const isJumping = actor.y > 0.18 || actor.animAction === 'vb_jump';
          const canHit =
            distXZ <= (isJumping ? 1.52 : 1.28) &&
            ball.y >= 0.4 &&
            ball.y <= actorReachY + (isJumping ? 1.25 : 0.65) &&
            (isPressedNow ||
              isJumping ||
              !isHuman ||
              (autoBumpRef.current && ball.vy < 0 && ball.y <= 1.85));

          if (!canHit) return false;

          const dirToNet = side === 'near' ? -1 : 1;
          // In Allies 2v2: if AI Ally catches touch 1 cleanly, set it up nicely toward you!
          if (m === 'allies' && side === 'near' && !isHuman && ball.nearTouches === 0) {
            ball.nearTouches = 1;
            const setX = THREE.MathUtils.clamp(nearPrimary.x * 0.85, -2.3, 2.3);
            const setZ = THREE.MathUtils.clamp(nearPrimary.z - 0.4, 1.1, 3.8);
            performHit(actor, 'near', false, setX, setZ, 1.05, false, true);
            setToastText('Nice set! Jump & Spike it over 🏐⚡');
            return true;
          }

          // Cross-court aim influenced by player lateral offset & jump-spike power
          const isPowerSpike = isJumping || isPressedNow;
          let targetX = THREE.MathUtils.clamp(
            -actor.x * 0.55 + (Math.random() - 0.5) * 1.9,
            -COURT_HALF_W + 0.55,
            COURT_HALF_W - 0.55,
          );
          let targetZ = dirToNet * (2.65 + Math.random() * 1.95);
          let flightTime = isPowerSpike ? 0.94 : 1.38;

          if (m === 'coop') {
            targetX = THREE.MathUtils.clamp((Math.random() - 0.5) * 2.4, -2.1, 2.1);
            targetZ = dirToNet * (2.7 + Math.random() * 1.1);
            flightTime = 1.46;
          } else if (!isHuman && m === 'opponents') {
            flightTime = 1.32;
          }

          performHit(actor, side, isPowerSpike, targetX, targetZ, flightTime, true);
          return true;
        };

        // Check human primary near player
        const nearHit = checkPlayerHit(nearPrimary, 'near', true, p1Pressed);

        if (!nearHit) {
          if (m === 'allies') {
            // Check AI or 2P ally on near side
            if (ball.z > -0.15) {
              checkPlayerHit(partnerActor, 'near', twoPlayerRef.current, p2Pressed);
            }
            // Check Sunset Bots on far side
            if (ball.z < 0.15) {
              if (!checkPlayerHit(leoState, 'far', false, false)) {
                checkPlayerHit(mayaState, 'far', false, false);
              }
            }
          } else {
            // Check far player (Harshit or Khushi)
            if (ball.z < 0.25) {
              checkPlayerHit(partnerActor, 'far', twoPlayerRef.current, p2Pressed);
            }
          }
        }

        // Ground Bounce / Point Detection
        if (ball.y <= BALL_RADIUS) {
          ball.y = BALL_RADIUS;
          const landedNear = ball.z >= 0;
          const inBounds =
            Math.abs(ball.x) <= COURT_HALF_W + 0.22 && Math.abs(ball.z) <= COURT_HALF_L + 0.22;

          if (m === 'coop') {
            awardPoint(landedNear ? 'far' : 'near', 'Ball touched the sand!');
          } else if (!inBounds) {
            // Last toucher hit out of bounds!
            const winner = ball.lastTouchSide === 'near' ? 'far' : 'near';
            awardPoint(
              winner,
              winner === 'near' ? 'Out of bounds — Point for you! 🎉' : 'Shot went wide — Point to opponent!',
            );
          } else {
            const winner = landedNear ? 'far' : 'near';
            awardPoint(
              winner,
              winner === 'near'
                ? m === 'allies'
                  ? 'Awesome team point for Harshit & Khushi! 💛🏐'
                  : 'Clean winner! Point scored 💖🔥'
                : m === 'allies'
                  ? 'Sunny Bots scored that point! Get the next one 💪'
                  : 'Nice point across the net! 🏐',
            );
          }
        }
      }

      // Sync 3D Ball & Character Transforms
      world.ballGroup.position.set(ball.x, ball.y, ball.z);

      khushi.root.position.set(khushiState.x, khushiState.y, khushiState.z);
      khushi.root.rotation.y = khushiState.rotY;
      harshit.root.position.set(harshitState.x, harshitState.y, harshitState.z);
      harshit.root.rotation.y = harshitState.rotY;

      const kMoving = controllingHarshit ? partnerMoved : p1Moved;
      const hMoving = controllingHarshit ? p1Moved : partnerMoved;
      animateCharacterRig(khushi, elapsed, kMoving, khushiState.animAction, 'khushi');
      animateCharacterRig(harshit, elapsed, hMoving, harshitState.animAction, 'harshit');

      if (m === 'allies') {
        world.bots[0].root.position.set(leoState.x, leoState.y, leoState.z);
        world.bots[0].root.rotation.y = leoState.rotY;
        world.bots[1].root.position.set(mayaState.x, mayaState.y, mayaState.z);
        world.bots[1].root.rotation.y = mayaState.rotY;
        animateBeachBot(world.bots[0], elapsed, leoMoved, leoState.animAction.replace('vb_', '') as 'idle' | 'bump' | 'jump' | 'celebrate');
        animateBeachBot(world.bots[1], elapsed, mayaMoved, mayaState.animAction.replace('vb_', '') as 'idle' | 'bump' | 'jump' | 'celebrate');
      }

      // Update pooled 3D floating hearts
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
            ? THREE.MathUtils.lerp(0.4, 1.15, t / 0.2)
            : THREE.MathUtils.lerp(1.15, 0.1, (t - 0.2) / 0.8);
        p.mesh.scale.setScalar(Math.max(0.05, scale));
      }

      // Camera Preset Damping
      if (camPresetRef.current) {
        const [px, py, pz] = camPresetRef.current.pos;
        const [tx, ty, tz] = camPresetRef.current.target;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, px, 7, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, py, 7, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, pz, 7, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, tx, 7, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, ty, 7, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, tz, 7, delta);
        if (Math.hypot(camera.position.x - px, camera.position.z - pz) < 0.08) {
          camPresetRef.current = null;
        }
      }
      controls.update();

      const showRing = phase === 'rally';
      world.update(delta, elapsed, ball.x, ball.y, ball.z, pred.x, pred.z, showRing);
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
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
            obj.material.forEach((mat) => mat.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      world.disposeExtra();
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

  function switchMode(nextMode: VolleyballMode) {
    setMode(nextMode);
    modeRef.current = nextMode;
    resetMatchTriggerRef.current?.(true);
    if (nextMode === 'coop') {
      setToastText('Together Rally: Keep the volleyball flying across the net together 💕');
    } else if (nextMode === 'allies') {
      setToastText('Allies 2v2: Harshit & Khushi team up vs Sunny Bots 🤝💛');
    } else {
      setToastText('1v1 Opponents: Harshit vs Khushi across the net 🔥🏐');
    }
  }

  function handleJoystickDown(e: ReactPointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyActiveRef.current = true;
    joyOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateJoystick(e.clientX, e.clientY);
  }

  function handleJoystickMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!joyActiveRef.current) return;
    updateJoystick(e.clientX, e.clientY);
  }

  function handleJoystickUp() {
    joyActiveRef.current = false;
    joystickVecRef.current = { x: 0, y: 0 };
    setJoyKnob({ x: 0, y: 0 });
  }

  function updateJoystick(clientX: number, clientY: number) {
    const maxR = 34;
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setJoyKnob({ x: kx, y: ky });
    joystickVecRef.current = { x: kx / maxR, y: ky / maxR };
  }

  const nearLabel =
    mode === 'allies'
      ? 'Harshit & Khushi'
      : activeRole === 'khushi'
        ? 'Khushi 🌸'
        : 'Harshit 💙';
  const farLabel =
    mode === 'allies'
      ? 'Sunny Bots'
      : activeRole === 'khushi'
        ? 'Harshit 💙'
        : 'Khushi 🌸';

  return (
    <div className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#1A1215] select-none">
      {/* Dedicated WebGL Container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Top Bar: Back + Scoreboard Strip + Camera Presets */}
      <div className="pointer-events-none fixed top-4 left-4 right-4 z-20 flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#3E2C2E] bg-[#161016]/92 px-3 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.55)]">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-[#473337] bg-[#211720] px-3 py-1.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#2C1F2B] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div className="pr-1">
            <p className="font-serif text-sm sm:text-base font-medium text-[#FAF6EE] leading-tight">
              Sunset Beach Volleyball 🏐
            </p>
            <p className="text-[11px] text-[#D2BFC4] leading-tight max-w-[290px] sm:max-w-none truncate">
              {toastText}
            </p>
          </div>
        </div>

        {/* Clean Tabular Scoreboard */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-[#3E2C2E] bg-[#161016]/94 px-4 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.55)] tabular-nums">
          {mode === 'coop' ? (
            <>
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-wider text-[#F2A6B3]">Rally</p>
                <p className="font-serif text-xl font-semibold text-[#FAF6EE] leading-none mt-0.5">
                  {rallyStreak}
                </p>
              </div>
              <span className="text-[#59444B]" aria-hidden="true">
                /
              </span>
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-wider text-[#F2C36B]">Best</p>
                <p className="font-serif text-xl font-semibold text-[#F6D37E] leading-none mt-0.5">
                  {bestRally}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="text-right">
                <p className="text-[10px] text-[#F2A6B3]">{nearLabel}</p>
                <p className="font-serif text-xl font-semibold text-[#FAF6EE] leading-none mt-0.5">
                  {nearScore}
                </p>
              </div>
              <span className="text-sm font-medium text-[#D4AF37]" aria-hidden="true">
                :
              </span>
              <div className="text-left">
                <p className="text-[10px] text-[#98D2F8]">{farLabel}</p>
                <p className="font-serif text-xl font-semibold text-[#FAF6EE] leading-none mt-0.5">
                  {farScore}
                </p>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => resetMatchTriggerRef.current?.(true)}
            title="Restart Match"
            className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#473337] bg-[#211720] text-[#E6D7DB] hover:bg-[#2F212D] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Camera Presets */}
        <div className="pointer-events-auto hidden md:flex items-center gap-1 rounded-xl border border-[#3E2C2E] bg-[#161016]/90 px-2.5 py-1.5 text-[11px] text-[#E2D6D9]">
          <Camera className="h-3.5 w-3.5 text-[#F2B866] mr-1" aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              camPresetRef.current = { pos: [0, 5.15, 10.6], target: [0, 1.15, -0.35] };
            }}
            className="rounded-md px-2 py-1 hover:bg-[#2B1F29] cursor-pointer"
          >
            Court
          </button>
          <button
            type="button"
            onClick={() => {
              camPresetRef.current = { pos: [7.4, 4.6, 6.2], target: [0, 1.1, 0] };
            }}
            className="rounded-md px-2 py-1 hover:bg-[#2B1F29] cursor-pointer"
          >
            Broadcast
          </button>
          <button
            type="button"
            onClick={() => {
              camPresetRef.current = { pos: [3.8, 2.75, 4.4], target: [0, 1.4, 0] };
            }}
            className="rounded-md px-2 py-1 hover:bg-[#2B1F29] cursor-pointer"
          >
            Net View
          </button>
        </div>
      </div>

      {/* Match Winner Banner Modal */}
      {winnerBanner && (
        <div className="fixed top-24 left-1/2 z-30 -translate-x-1/2 rounded-2xl border border-[#D4AF37]/50 bg-[#18111B]/96 px-6 py-4 text-center shadow-[0_20px_50px_rgba(0,0,0,0.75)] space-y-3">
          <div className="inline-flex items-center gap-2 text-[#F5CB6C]">
            <Trophy className="h-5 w-5" aria-hidden="true" />
            <span className="font-serif text-lg font-medium text-[#FAF6EE]">{winnerBanner}</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => resetMatchTriggerRef.current?.(true)}
              className="min-h-[38px] rounded-lg bg-[#A62D3F] px-4 py-1.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#B83549] cursor-pointer"
            >
              Play Again 🏐
            </button>
          </div>
        </div>
      )}

      {/* Bottom-Left Touch Joystick */}
      <div
        onPointerDown={handleJoystickDown}
        onPointerMove={handleJoystickMove}
        onPointerUp={handleJoystickUp}
        onPointerCancel={handleJoystickUp}
        aria-label="Move player joystick"
        className="fixed bottom-28 sm:bottom-6 left-4 z-20 flex h-24 w-24 touch-none items-center justify-center rounded-full border border-[#4D393B] bg-[#161016]/88 shadow-[0_8px_24px_rgba(0,0,0,0.55)] cursor-grab active:cursor-grabbing"
      >
        <div
          style={{
            transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
          }}
          className="h-10 w-10 rounded-full border border-[#F5D0A9]/50 bg-[#D48C3B] shadow-md"
        />
      </div>

      {/* Bottom-Right Tactile Serve / Jump-Spike Button */}
      <button
        type="button"
        onPointerDown={() => {
          p1HitTriggerRef.current = true;
        }}
        className="fixed bottom-28 sm:bottom-6 right-4 z-20 flex h-20 w-20 sm:h-22 sm:w-22 touch-none flex-col items-center justify-center rounded-full border-2 border-[#FFDFA8]/70 bg-[#A62D3F] text-[#FAF6EE] shadow-[0_10px_28px_rgba(166,45,63,0.6)] hover:bg-[#BA364A] active:scale-95 transition-transform cursor-pointer"
      >
        <span className="text-xl leading-none" aria-hidden="true">
          🏐
        </span>
        <span className="mt-1 text-[11px] font-semibold tracking-wide">
          {waitingToServe ? 'SERVE' : 'SPIKE'}
        </span>
      </button>

      {/* Unified Collapsible Bottom Dock */}
      <div className="fixed bottom-3 left-1/2 z-20 w-[min(920px,95vw)] -translate-x-1/2 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setHudCollapsed((c) => !c)}
          className="mb-1.5 inline-flex items-center gap-1 rounded-lg border border-[#412E31] bg-[#161016]/92 px-3 py-1 text-[11px] text-[#D7C9CC] hover:text-[#FAF6EE] cursor-pointer"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Match Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="w-full rounded-2xl border border-[#3E2C2E] bg-[#161016]/94 px-3.5 py-2.5 shadow-[0_16px_44px_rgba(0,0,0,0.7)] flex flex-wrap items-center justify-center gap-2">
            {/* 3 Playable Modes */}
            <div className="flex items-center gap-1 rounded-xl border border-[#3A292C] bg-[#0F0B10] p-1">
              <button
                type="button"
                onClick={() => switchMode('coop')}
                className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'coop'
                    ? 'bg-[#B83956] text-[#FAF6EE]'
                    : 'text-[#CBBEC2] hover:text-[#FAF6EE]'
                }`}
              >
                <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Together Rally</span>
              </button>

              <button
                type="button"
                onClick={() => switchMode('allies')}
                className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'allies'
                    ? 'bg-[#D48C3B] text-[#1A120B]'
                    : 'text-[#CBBEC2] hover:text-[#FAF6EE]'
                }`}
              >
                <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Allies (2v2)</span>
              </button>

              <button
                type="button"
                onClick={() => switchMode('opponents')}
                className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'opponents'
                    ? 'bg-[#2E74AE] text-[#FAF6EE]'
                    : 'text-[#CBBEC2] hover:text-[#FAF6EE]'
                }`}
              >
                <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Opponents (1v1)</span>
              </button>
            </div>

            {/* Switch Controlling Character */}
            <button
              type="button"
              onClick={() => {
                const next: PartnerRole = activeRole === 'khushi' ? 'partner' : 'khushi';
                onChangeRole(next);
                resetMatchTriggerRef.current?.(false);
                setToastText(`Playing as ${next === 'khushi' ? 'Khushi 🌸' : 'Harshit 💙'}`);
              }}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-[#453134] bg-[#211720] px-3 py-1.5 text-xs text-[#EDE0E3] hover:bg-[#2D202C] whitespace-nowrap cursor-pointer"
            >
              <Users className="h-3.5 w-3.5 text-[#F2A6B3]" aria-hidden="true" />
              <span>{activeRole === 'khushi' ? 'You: Khushi 🌸' : 'You: Harshit 💙'}</span>
            </button>

            {/* 1P + Smart AI vs 2P Same Keyboard */}
            <button
              type="button"
              onClick={() => {
                const next = !twoPlayer;
                setTwoPlayer(next);
                setToastText(
                  next
                    ? '2-Player Keyboard ON: P1 (WASD + Space) · P2 (Arrows + Enter) ⌨️'
                    : 'Smart AI Partner/Opponent ON (WASD/Arrows + Space) 🤖',
                );
              }}
              className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs whitespace-nowrap cursor-pointer ${
                twoPlayer
                  ? 'border-[#D48C3B]/70 bg-[#2C1E14] text-[#FADBA8]'
                  : 'border-[#453134] bg-[#211720] text-[#D8CACD] hover:bg-[#2D202C]'
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{twoPlayer ? '2P Keys (WASD / Arrows)' : '1P + AI'}</span>
            </button>

            {/* Auto-Bump Assist */}
            <button
              type="button"
              onClick={() => {
                const next = !autoBump;
                setAutoBump(next);
                setToastText(
                  next
                    ? 'Auto-Pass ON — step into the gold ring or press Spike!'
                    : 'Manual Hit ON — press Space/Spike at the right moment!',
                );
              }}
              className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs whitespace-nowrap cursor-pointer ${
                autoBump
                  ? 'border-[#542D3D] bg-[#26141D] text-[#F4D9DF]'
                  : 'border-[#453134] bg-[#211720] text-[#C8C0CC]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{autoBump ? 'Auto-Bump On' : 'Manual Hit'}</span>
            </button>

            {/* Music Toggle */}
            <button
              type="button"
              onClick={() => setMusicOn((mOn) => !mOn)}
              className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs whitespace-nowrap cursor-pointer ${
                musicOn
                  ? 'border-[#542D3D] bg-[#26141D] text-[#F4D9DF]'
                  : 'border-[#453134] bg-[#211720] text-[#C8C0CC]'
              }`}
            >
              {musicOn ? (
                <Volume2 className="h-3.5 w-3.5 text-[#E88A97]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{musicOn ? 'Music On' : 'Music Off'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
