import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Coffee,
  Heart,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db, ensureAnonymousSession, SECRET_PASSCODE, SECRET_ROOM_ID } from '../firebase';
import { animateCharacterRig, buildChibiCharacter, createHeartGeometry } from '../tour/coupleModels';
import {
  buildRainyParkWorld,
  PARK_SPOTS,
  resolveParkObstacles,
  type ParkSpot,
  type SeatPose,
} from '../tour/parkWorld';
import { playCelebrationChime, startDanceMelody } from '../utils/soundChime';
import type { PartnerRole } from './PrivateWorld';

interface RainyTourPageProps {
  activeRole: PartnerRole;
  isUnlocked: boolean;
  onChangeRole: (role: PartnerRole) => void;
  onEnsureRoomReady: () => Promise<string | null>;
  onBack: () => void;
}

interface RemotePlayerState {
  x: number;
  z: number;
  rotY: number;
  action: string;
  updatedAtMs: number;
}

// Pre-allocated scratch vectors (zero per-frame allocations)
const _camDir = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

export function RainyTourPage({
  activeRole,
  isUnlocked,
  onChangeRole,
  onEnsureRoomReady,
  onBack,
}: RainyTourPageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const activeRoleRef = useRef<PartnerRole>(activeRole);
  const localActionRef = useRef<string>('walk');
  const companionFollowRef = useRef<boolean>(true);
  const sitSpotsRef = useRef<{ seatA: SeatPose; seatB: SeatPose; isSwing: boolean } | null>(null);
  const selfPosRef = useRef<{ x: number; z: number; rotY: number }>({ x: 0, z: 2.2, rotY: 0 });
  const heartBurstTriggerRef = useRef<((count?: number) => void) | null>(null);
  const roomReadyRef = useRef<boolean>(false);
  const remotePlayersRef = useRef<{ khushi: RemotePlayerState | null; partner: RemotePlayerState | null }>({
    khushi: null,
    partner: null,
  });

  const [nearbySpot, setNearbySpot] = useState<ParkSpot | null>(null);
  const [currentAction, setCurrentAction] = useState<string>('walk');
  const [companionFollow, setCompanionFollow] = useState<boolean>(true);
  const [partnerOnline, setPartnerOnline] = useState<boolean>(false);
  const [musicOn, setMusicOn] = useState<boolean>(false);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);
  const [toastText, setToastText] = useState<string>('Walk together in the sunny park ☀️💖');
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const joyActiveRef = useRef<boolean>(false);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    activeRoleRef.current = activeRole;
  }, [activeRole]);

  useEffect(() => {
    companionFollowRef.current = companionFollow;
  }, [companionFollow]);

  useEffect(() => {
    localActionRef.current = currentAction;
  }, [currentAction]);

  function showToast(msg: string) {
    setToastText(msg);
  }

  // Optional Parisian Waltz Background Music
  useEffect(() => {
    if (!musicOn) return;
    const stopMusic = startDanceMelody();
    return () => stopMusic();
  }, [musicOn]);

  // Live Firestore Player Sync Subscription
  useEffect(() => {
    if (!isUnlocked) return;
    let unsub: (() => void) | undefined;
    let cancelled = false;

    void onEnsureRoomReady()
      .then((uid) => {
        if (cancelled || !uid) return;
        roomReadyRef.current = true;
        const playersQuery = query(
          collection(db, 'rooms', SECRET_ROOM_ID, 'players'),
          where('roomCode', '==', SECRET_PASSCODE),
        );
        unsub = onSnapshot(
          playersQuery,
          (snapshot) => {
            const nowMs = Date.now();
            const otherRole: PartnerRole = activeRoleRef.current === 'khushi' ? 'partner' : 'khushi';
            let otherFresh = false;

            snapshot.docs.forEach((d) => {
              const data = d.data();
              const role = data.role === 'partner' ? 'partner' : 'khushi';
              const updatedAtMs =
                data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : nowMs;
              const state: RemotePlayerState = {
                x: typeof data.x === 'number' ? data.x : 0,
                z: typeof data.z === 'number' ? data.z : 2,
                rotY: typeof data.rotY === 'number' ? data.rotY : 0,
                action: typeof data.action === 'string' ? data.action : 'walk',
                updatedAtMs,
              };
              remotePlayersRef.current[role] = state;
              if (role === otherRole && nowMs - updatedAtMs < 20000) {
                otherFresh = true;
              }
            });
            setPartnerOnline(otherFresh);
          },
          () => {
            // Silently ignore sync read errors so 3D world never freezes
          },
        );
      })
      .catch(() => {
        // Offline / local mode still works seamlessly
      });

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [isUnlocked, onEnsureRoomReady]);

  // Helper to publish own position + action to Firestore
  const lastSyncMsRef = useRef<number>(0);
  function publishPlayerState(x: number, z: number, rotY: number, action: string, force = false) {
    if (!isUnlocked || !roomReadyRef.current) return;
    const now = performance.now();
    if (!force && now - lastSyncMsRef.current < 240) return;
    lastSyncMsRef.current = now;

    const role = activeRoleRef.current;
    void ensureAnonymousSession()
      .then(() =>
        setDoc(doc(db, 'rooms', SECRET_ROOM_ID, 'players', role), {
          role,
          x: Number(x.toFixed(2)),
          z: Number(z.toFixed(2)),
          rotY: Number(rotY.toFixed(2)),
          action: action.slice(0, 24),
          roomCode: SECRET_PASSCODE,
          updatedAt: serverTimestamp(),
        }),
      )
      .catch(() => {
        // Ignore network errors during movement ticks
      });
  }

  // Three.js Scene & Game Loop Lifecycle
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
    scene.background = new THREE.Color(0x9bd6ff);
    scene.fog = new THREE.FogExp2(0xc4e8ff, 0.0055);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 140);
    camera.position.set(0, 4.1, 8.6);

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

    // Mandatory studio environment reflection map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Warm, bright Sunny Daylight rig
    const hemiLight = new THREE.HemisphereLight(0xdaf1ff, 0x4b8a42, 1.35);
    scene.add(hemiLight);

    const sunKey = new THREE.DirectionalLight(0xfff1cc, 2.25);
    sunKey.position.set(18, 24, 14);
    if (!isSoftwareGl) {
      sunKey.castShadow = true;
      sunKey.shadow.mapSize.width = 1024;
      sunKey.shadow.mapSize.height = 1024;
      sunKey.shadow.camera.left = -20;
      sunKey.shadow.camera.right = 20;
      sunKey.shadow.camera.top = 20;
      sunKey.shadow.camera.bottom = -20;
      sunKey.shadow.bias = -0.0005;
      sunKey.shadow.normalBias = 0.02;
    }
    scene.add(sunKey);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.2;
    controls.maxDistance = 15.5;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.455;
    controls.target.set(0, 1.0, 2.2);

    // Build 3D Rainy Park & Couple Actors
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const park = buildRainyParkWorld(scene, maxAniso, isSoftwareGl);

    const harshit = buildChibiCharacter('harshit', park.shadowTex, maxAniso);
    const khushi = buildChibiCharacter('khushi', park.shadowTex, maxAniso);
    harshit.root.position.set(-0.24, 0, 2.2);
    khushi.root.position.set(0.24, 0, 2.2);
    scene.add(harshit.root, khushi.root);

    // Pooled 3D floating hearts for Hug / Kiss / Dance / Heart bursts (zero runtime allocation)
    const HEART_POOL_SIZE = 20;
    const burstHeartGeo = createHeartGeometry(0.11);
    const burstHeartColors = [0xff4d6d, 0xff8fab, 0xffc663, 0xe03b5a];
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
        life: 1.8,
        vx: 0,
        vy: 1,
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
          p.life = 1.4 + Math.random() * 0.9;
          const angle = Math.random() * Math.PI * 2;
          const radius = 0.1 + Math.random() * 0.35;
          p.mesh.position.set(
            cx + Math.cos(angle) * radius,
            1.65 + Math.random() * 0.25,
            cz + Math.sin(angle) * radius,
          );
          p.vx = Math.cos(angle) * (0.28 + Math.random() * 0.35);
          p.vy = 0.85 + Math.random() * 0.75;
          p.vz = Math.sin(angle) * (0.28 + Math.random() * 0.35);
          p.spin = (Math.random() > 0.5 ? 1 : -1) * (2.2 + Math.random() * 2.5);
          p.mesh.scale.setScalar(0.5);
          p.mesh.visible = true;
          spawned++;
        }
      }
    };
    heartBurstTriggerRef.current = spawnHeartBurst;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Keyboard State
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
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
    let lastSpotId: string | null = null;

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

    function tick() {
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      const controllingHarshit = activeRoleRef.current === 'partner';
      const selfRig = controllingHarshit ? harshit : khushi;
      const partnerRig = controllingHarshit ? khushi : harshit;

      // Compute input vector from keyboard + virtual touch joystick
      let ix = joystickVecRef.current.x;
      let iy = joystickVecRef.current.y;
      if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ix += 1;

      const inputMag = Math.hypot(ix, iy);
      const isMoving = inputMag > 0.12;

      if (isMoving) {
        // Walking cancels stationary poses automatically, except Piggyback ride ('carry')
        if (localActionRef.current !== 'walk' && localActionRef.current !== 'carry') {
          localActionRef.current = 'walk';
          sitSpotsRef.current = null;
          setCurrentAction('walk');
        }

        const nx = ix / Math.max(1, inputMag);
        const ny = iy / Math.max(1, inputMag);

        camera.getWorldDirection(_camDir);
        _camDir.y = 0;
        if (_camDir.lengthSq() < 0.0001) _camDir.set(0, 0, -1);
        _camDir.normalize();

        _camRight.crossVectors(_camDir, _upAxis).normalize();
        _moveDir.set(0, 0, 0).addScaledVector(_camRight, nx).addScaledVector(_camDir, -ny).normalize();

        const speed = localActionRef.current === 'carry' ? 3.2 : 3.9;
        const moverRig = localActionRef.current === 'carry' ? harshit : selfRig;
        const nextX = moverRig.root.position.x + _moveDir.x * speed * delta;
        const nextZ = moverRig.root.position.z + _moveDir.z * speed * delta;
        const clamped = resolveParkObstacles(nextX, nextZ);

        const dx = clamped.x - moverRig.root.position.x;
        const dz = clamped.z - moverRig.root.position.z;
        moverRig.root.position.x = clamped.x;
        moverRig.root.position.z = clamped.z;

        // Keep orbit camera gliding along with the player
        camera.position.x += dx;
        camera.position.z += dz;

        const targetAngle = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = targetAngle - moverRig.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        moverRig.root.rotation.y += diff * Math.min(1, delta * 12);
        selfPosRef.current = {
          x: moverRig.root.position.x,
          z: moverRig.root.position.z,
          rotY: moverRig.root.rotation.y,
        };

        publishPlayerState(
          moverRig.root.position.x,
          moverRig.root.position.z,
          moverRig.root.rotation.y,
          localActionRef.current,
        );
      } else if (localActionRef.current === 'sit' && sitSpotsRef.current) {
        // Place selfRig cleanly on Harshit/Khushi's assigned side of the bench or swing
        const selfSeat = controllingHarshit ? sitSpotsRef.current.seatA : sitSpotsRef.current.seatB;
        const swingRock = sitSpotsRef.current.isSwing ? -Math.sin(elapsed * 1.6) * 0.25 : 0;
        const targetSX = selfSeat.x + Math.sin(selfSeat.rotY) * swingRock;
        const targetSZ = selfSeat.z + Math.cos(selfSeat.rotY) * swingRock;

        selfRig.root.position.x = THREE.MathUtils.damp(selfRig.root.position.x, targetSX, 9, delta);
        selfRig.root.position.z = THREE.MathUtils.damp(selfRig.root.position.z, targetSZ, 9, delta);

        let sRotDiff = selfSeat.rotY - selfRig.root.rotation.y;
        while (sRotDiff > Math.PI) sRotDiff -= Math.PI * 2;
        while (sRotDiff < -Math.PI) sRotDiff += Math.PI * 2;
        selfRig.root.rotation.y += sRotDiff * Math.min(1, delta * 12);

        selfPosRef.current = {
          x: selfRig.root.position.x,
          z: selfRig.root.position.z,
          rotY: selfRig.root.rotation.y,
        };
      }

      // Update Partner Avatar: either live remote position OR cozy companion interactions
      const selfRoleKey: 'harshit' | 'khushi' = controllingHarshit ? 'harshit' : 'khushi';
      const partnerRoleKey: 'harshit' | 'khushi' = controllingHarshit ? 'khushi' : 'harshit';
      const partnerRole: PartnerRole = controllingHarshit ? 'khushi' : 'partner';
      const remotePartner = remotePlayersRef.current[partnerRole];
      const remoteFresh = Boolean(remotePartner && Date.now() - remotePartner.updatedAtMs < 20000);

      let partnerMoving = false;
      let partnerAction = localActionRef.current;

      if (localActionRef.current === 'carry') {
        // Piggyback ride: Harshit carries Khushi securely on his back anywhere in the park
        const hCos = Math.cos(harshit.root.rotation.y);
        const hSin = Math.sin(harshit.root.rotation.y);
        harshit.root.position.y = THREE.MathUtils.damp(harshit.root.position.y, 0, 12, delta);
        khushi.root.position.x = THREE.MathUtils.damp(
          khushi.root.position.x,
          harshit.root.position.x - hSin * 0.25,
          16,
          delta,
        );
        khushi.root.position.z = THREE.MathUtils.damp(
          khushi.root.position.z,
          harshit.root.position.z - hCos * 0.25,
          16,
          delta,
        );
        khushi.root.position.y = THREE.MathUtils.damp(khushi.root.position.y, 0.34, 14, delta);

        let kRotDiff = harshit.root.rotation.y - khushi.root.rotation.y;
        while (kRotDiff > Math.PI) kRotDiff -= Math.PI * 2;
        while (kRotDiff < -Math.PI) kRotDiff += Math.PI * 2;
        khushi.root.rotation.y += kRotDiff * Math.min(1, delta * 14);
        partnerMoving = isMoving;
      } else {
        harshit.root.position.y = THREE.MathUtils.damp(harshit.root.position.y, 0, 12, delta);
        khushi.root.position.y = THREE.MathUtils.damp(khushi.root.position.y, 0, 12, delta);

        if (!companionFollowRef.current && remoteFresh && remotePartner) {
          const pdx = remotePartner.x - partnerRig.root.position.x;
          const pdz = remotePartner.z - partnerRig.root.position.z;
          partnerMoving = Math.hypot(pdx, pdz) > 0.08;
          partnerRig.root.position.x = THREE.MathUtils.damp(
            partnerRig.root.position.x,
            remotePartner.x,
            8,
            delta,
          );
          partnerRig.root.position.z = THREE.MathUtils.damp(
            partnerRig.root.position.z,
            remotePartner.z,
            8,
            delta,
          );
          partnerRig.root.rotation.y = remotePartner.rotY;
          partnerAction = remotePartner.action;
        } else {
          const activeAct = localActionRef.current;
          const cosR = Math.cos(selfRig.root.rotation.y);
          const sinR = Math.sin(selfRig.root.rotation.y);

          let targetPX = selfRig.root.position.x;
          let targetPZ = selfRig.root.position.z;
          let targetPRot = selfRig.root.rotation.y;

          if (activeAct === 'sit' && sitSpotsRef.current) {
            // Sit cleanly on the opposite half of the bench/swing with zero overlap
            const partnerSeat = controllingHarshit ? sitSpotsRef.current.seatB : sitSpotsRef.current.seatA;
            const swingRock = sitSpotsRef.current.isSwing ? -Math.sin(elapsed * 1.6) * 0.25 : 0;
            targetPX = partnerSeat.x + Math.sin(partnerSeat.rotY) * swingRock;
            targetPZ = partnerSeat.z + Math.cos(partnerSeat.rotY) * swingRock;
            targetPRot = partnerSeat.rotY;
            partnerMoving = false;
          } else if (activeAct === 'hug') {
            // Very close chest-to-chest hug with lateral cheek offset so heads never clip
            const faceDist = 0.31;
            const cheekOffset = 0.22;
            targetPX = selfRig.root.position.x + sinR * faceDist + cosR * cheekOffset;
            targetPZ = selfRig.root.position.z + cosR * faceDist - sinR * cheekOffset;
            targetPRot = selfRig.root.rotation.y + Math.PI;
            partnerMoving = false;
          } else if (activeAct === 'kiss') {
            // Rhythmic lean-in romantic kiss so lips visibly meet cleanly
            const kissPulse = 0.5 - 0.5 * Math.cos(elapsed * 2.5);
            const faceDist = 0.43 - kissPulse * 0.056;
            targetPX = selfRig.root.position.x + sinR * faceDist;
            targetPZ = selfRig.root.position.z + cosR * faceDist;
            targetPRot = selfRig.root.rotation.y + Math.PI;
            partnerMoving = false;
          } else if (activeAct === 'flower') {
            // Face-to-face spacing for kneeling rose proposal
            const faceDist = 0.74;
            targetPX = selfRig.root.position.x + sinR * faceDist;
            targetPZ = selfRig.root.position.z + cosR * faceDist;
            targetPRot = selfRig.root.rotation.y + Math.PI;
            partnerMoving = false;
          } else if (activeAct === 'selfie') {
            // Cozy close side-by-side selfie framing
            const sideOffset = controllingHarshit ? 0.37 : -0.37;
            targetPX = selfRig.root.position.x + cosR * sideOffset;
            targetPZ = selfRig.root.position.z - sinR * sideOffset;
            targetPRot = selfRig.root.rotation.y;
            partnerMoving = false;
          } else if (activeAct === 'dance') {
            const orbitAngle = elapsed * 1.15;
            const danceSpan = 0.62;
            const pivotX = selfPosRef.current.x;
            const pivotZ = selfPosRef.current.z;
            const sx = pivotX + Math.sin(orbitAngle) * (danceSpan * 0.5);
            const sz = pivotZ + Math.cos(orbitAngle) * (danceSpan * 0.5);
            selfRig.root.position.x = THREE.MathUtils.damp(selfRig.root.position.x, sx, 6, delta);
            selfRig.root.position.z = THREE.MathUtils.damp(selfRig.root.position.z, sz, 6, delta);
            const selfDanceRot = orbitAngle + Math.PI;
            let sDiff = selfDanceRot - selfRig.root.rotation.y;
            while (sDiff > Math.PI) sDiff -= Math.PI * 2;
            while (sDiff < -Math.PI) sDiff += Math.PI * 2;
            selfRig.root.rotation.y += sDiff * Math.min(1, delta * 9);

            targetPX = pivotX - Math.sin(orbitAngle) * (danceSpan * 0.5);
            targetPZ = pivotZ - Math.cos(orbitAngle) * (danceSpan * 0.5);
            targetPRot = orbitAngle;
            partnerMoving = true;
          } else {
            // Cozy side-by-side walk together
            const sideOffset = controllingHarshit ? 0.54 : -0.54;
            targetPX = selfRig.root.position.x + cosR * sideOffset;
            targetPZ = selfRig.root.position.z - sinR * sideOffset;
            targetPRot = selfRig.root.rotation.y;
            const pdx = targetPX - partnerRig.root.position.x;
            const pdz = targetPZ - partnerRig.root.position.z;
            partnerMoving = Math.hypot(pdx, pdz) > 0.11 || isMoving;
          }

          partnerRig.root.position.x = THREE.MathUtils.damp(partnerRig.root.position.x, targetPX, 9, delta);
          partnerRig.root.position.z = THREE.MathUtils.damp(partnerRig.root.position.z, targetPZ, 9, delta);

          let rotDiff = targetPRot - partnerRig.root.rotation.y;
          while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
          while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
          partnerRig.root.rotation.y += rotDiff * Math.min(1, delta * 11);
        }
      }

      if (localActionRef.current === 'carry') {
        animateCharacterRig(harshit, elapsed, isMoving, 'carry', 'harshit');
        animateCharacterRig(khushi, elapsed, isMoving, 'carry', 'khushi');
      } else {
        const syncedPose =
          localActionRef.current === 'hug' ||
          localActionRef.current === 'kiss' ||
          localActionRef.current === 'flower' ||
          localActionRef.current === 'selfie';
        animateCharacterRig(
          selfRig,
          elapsed,
          isMoving || localActionRef.current === 'dance',
          localActionRef.current,
          selfRoleKey,
        );
        animateCharacterRig(
          partnerRig,
          elapsed + (syncedPose ? 0 : 0.35),
          partnerMoving,
          partnerAction,
          partnerRoleKey,
        );
      }

      // Gentle ongoing hearts during romantic couple activities
      if (
        (localActionRef.current === 'hug' ||
          localActionRef.current === 'kiss' ||
          localActionRef.current === 'dance' ||
          localActionRef.current === 'flower' ||
          localActionRef.current === 'carry') &&
        Math.random() < delta * 2.4
      ) {
        spawnHeartBurst(1);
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
        const scale = t < 0.2 ? THREE.MathUtils.lerp(0.4, 1.15, t / 0.2) : THREE.MathUtils.lerp(1.15, 0.1, (t - 0.2) / 0.8);
        p.mesh.scale.setScalar(Math.max(0.05, scale));
      }

      // Smoothly damp OrbitControls target to follow active character
      const camFocusRig = localActionRef.current === 'carry' ? harshit : selfRig;
      controls.target.x = THREE.MathUtils.damp(controls.target.x, camFocusRig.root.position.x, 8, delta);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, camFocusRig.root.position.z, 8, delta);
      controls.target.y = THREE.MathUtils.damp(
        controls.target.y,
        localActionRef.current === 'carry' ? 1.24 : 1.12,
        8,
        delta,
      );
      controls.update();

      // Check proximity to interactive park landmarks
      let closestSpot: ParkSpot | null = null;
      let closestDist = Infinity;
      for (const spot of PARK_SPOTS) {
        const d = Math.hypot(selfRig.root.position.x - spot.x, selfRig.root.position.z - spot.z);
        if (d <= spot.radius && d < closestDist) {
          closestDist = d;
          closestSpot = spot;
        }
      }
      const nextSpotId = closestSpot?.id ?? null;
      if (nextSpotId !== lastSpotId) {
        lastSpotId = nextSpotId;
        setNearbySpot(closestSpot);
      }

      park.update(delta, elapsed, selfRig.root.position.x, selfRig.root.position.z);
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
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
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

  function triggerAction(action: string, message: string, sitSpot?: ParkSpot) {
    setCurrentAction(action);
    localActionRef.current = action;
    sitSpotsRef.current =
      sitSpot?.seatA && sitSpot?.seatB
        ? { seatA: sitSpot.seatA, seatB: sitSpot.seatB, isSwing: sitSpot.id === 'swing' }
        : null;
    playCelebrationChime();
    if (
      action === 'hug' ||
      action === 'kiss' ||
      action === 'dance' ||
      action === 'flower' ||
      action === 'carry' ||
      action === 'selfie'
    ) {
      heartBurstTriggerRef.current?.(12);
    }
    showToast(message);
    publishPlayerState(
      selfPosRef.current.x,
      selfPosRef.current.z,
      selfPosRef.current.rotY,
      action,
      true,
    );
  }

  function handleSpotAction(spot: ParkSpot) {
    if (spot.id === 'chai') {
      triggerAction('chai', 'Sipping warm chai together at the Sunny Café ☕💖');
    } else if (spot.id === 'gazebo') {
      triggerAction('hug', 'Wrapped in a tight hug inside the Flower Gazebo 🌸💖');
    } else if (spot.id === 'pond') {
      triggerAction('wave', 'Waving & feeding the cute ducks together 🦆💖');
    } else if (spot.seatA && spot.seatB) {
      triggerAction(
        'sit',
        spot.id === 'swing'
          ? 'Swinging together in the warm breeze 🌿💖'
          : 'Sitting side-by-side in the sunshine ☀️🪑',
        spot,
      );
    }
  }

  // Virtual Touch Joystick Handlers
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

  return (
    <div className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#080912] select-none">
      {/* Isolated 3D WebGL Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Minimal Top-Left Bar (Zero Viewport Occlusion) */}
      <div className="pointer-events-none fixed top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#2C2438] bg-[#100E19]/92 px-3 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.55)]">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-[#32293F] bg-[#181424] px-3 py-1.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#231D34] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div className="pr-1">
            <p className="font-serif text-sm sm:text-base font-medium text-[#FAF6EE] leading-tight">
              Sunny Park Walk ☀️
            </p>
            <p className="text-[11px] text-[#B8AFB9] leading-tight">{toastText}</p>
          </div>
        </div>

        <div className="pointer-events-auto hidden sm:flex items-center gap-2 rounded-xl border border-[#2C2438] bg-[#100E19]/90 px-3.5 py-2 text-[11px] text-[#C8C0CC]">
          <span>WASD / Joystick to walk · Drag to look around</span>
          {partnerOnline && (
            <span className="border-l border-[#342B40] pl-2 text-[#E88A97]">
              Partner live in park 💖
            </span>
          )}
        </div>
      </div>

      {/* Bottom-Left Touch Joystick */}
      <div
        onPointerDown={handleJoystickDown}
        onPointerMove={handleJoystickMove}
        onPointerUp={handleJoystickUp}
        onPointerCancel={handleJoystickUp}
        aria-label="Walk joystick"
        className="fixed bottom-24 sm:bottom-6 left-4 z-20 flex h-24 w-24 touch-none items-center justify-center rounded-full border border-[#393048] bg-[#110F1B]/85 shadow-[0_8px_24px_rgba(0,0,0,0.55)] cursor-grab active:cursor-grabbing"
      >
        <div
          style={{
            transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
          }}
          className="h-10 w-10 rounded-full border border-[#F4C2CB]/50 bg-[#A62D3F] shadow-md"
        />
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Side-Panel Clutter) */}
      <div className="fixed bottom-4 left-1/2 z-20 w-[min(880px,95vw)] -translate-x-1/2 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setHudCollapsed((c) => !c)}
          className="mb-1.5 inline-flex items-center gap-1 rounded-lg border border-[#30273C] bg-[#110F1B]/92 px-3 py-1 text-[11px] text-[#C8C0CC] hover:text-[#FAF6EE] cursor-pointer"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="w-full rounded-2xl border border-[#2F273B] bg-[#100E19]/94 px-3.5 py-2.5 shadow-[0_16px_44px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-center gap-2">
            {/* Contextual Landmark Prompt when near Chai Stall / Gazebo / Bench */}
            {nearbySpot && (
              <button
                type="button"
                onClick={() => handleSpotAction(nearbySpot)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[#D48C3B] px-3.5 py-1.5 text-xs font-medium text-[#1A120B] hover:bg-[#E29C4A] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{nearbySpot.actionLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                triggerAction(
                  currentAction === 'hug' ? 'walk' : 'hug',
                  currentAction === 'hug'
                    ? 'Walking hand-in-hand in the sunshine ☀️'
                    : 'Tight warm hug together 🤗💖',
                )
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'hug'
                  ? 'bg-[#A62D3F] text-[#FAF6EE]'
                  : 'border border-[#342B40] bg-[#181422] text-[#FAF6EE] hover:bg-[#241D32]'
              }`}
            >
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{currentAction === 'hug' ? 'Stop Hug' : 'Hug 🤗'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                triggerAction(
                  currentAction === 'kiss' ? 'walk' : 'kiss',
                  currentAction === 'kiss'
                    ? 'Back to walking together ☀️'
                    : 'Sweet sunny-day kiss 😘💖',
                )
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'kiss'
                  ? 'bg-[#B33951] text-[#FAF6EE]'
                  : 'border border-[#342B40] bg-[#181422] text-[#F4D9DF] hover:bg-[#241D32]'
              }`}
            >
              <span>{currentAction === 'kiss' ? 'Stop Kiss' : 'Kiss 😘'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                triggerAction(
                  currentAction === 'carry' ? 'walk' : 'carry',
                  currentAction === 'carry'
                    ? 'Hopped down gently 🌸'
                    : 'Piggyback ride! Walk around the park together 💞',
                )
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'carry'
                  ? 'bg-[#C44569] text-[#FAF6EE]'
                  : 'border border-[#342B40] bg-[#181422] text-[#F4D9DF] hover:bg-[#241D32]'
              }`}
            >
              <span>{currentAction === 'carry' ? 'Put Down' : 'Piggyback 💞'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                triggerAction(
                  currentAction === 'flower' ? 'walk' : 'flower',
                  currentAction === 'flower'
                    ? 'Back to strolling ☀️'
                    : 'A fresh red rose just for Khushi 🌹💖',
                )
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'flower'
                  ? 'bg-[#B8324F] text-[#FAF6EE]'
                  : 'border border-[#342B40] bg-[#181422] text-[#F4D9DF] hover:bg-[#241D32]'
              }`}
            >
              <span>{currentAction === 'flower' ? 'Stop Rose' : 'Rose 🌹'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                triggerAction(
                  currentAction === 'selfie' ? 'walk' : 'selfie',
                  currentAction === 'selfie'
                    ? 'Saved the memory! 📸'
                    : 'Say cheese! Cute park selfie together 📸💖',
                )
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'selfie'
                  ? 'bg-[#8F4B91] text-[#FAF6EE]'
                  : 'border border-[#342B40] bg-[#181422] text-[#EFE0F2] hover:bg-[#241D32]'
              }`}
            >
              <span>{currentAction === 'selfie' ? 'Stop Selfie' : 'Selfie 📸'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                triggerAction(
                  currentAction === 'dance' ? 'walk' : 'dance',
                  currentAction === 'dance'
                    ? 'Walked out of the waltz 🌸'
                    : 'Dancing together in the sunlit garden 💃🕺',
                )
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'dance'
                  ? 'bg-[#94385A] text-[#FAF6EE]'
                  : 'border border-[#342B40] bg-[#181422] text-[#F4D9DF] hover:bg-[#241D32]'
              }`}
            >
              <span>{currentAction === 'dance' ? 'Stop Dance' : 'Dance 💃'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                triggerAction(
                  currentAction === 'wave' ? 'walk' : 'wave',
                  currentAction === 'wave'
                    ? 'Stopped waving 👋'
                    : 'Waving cheerfully together 👋☀️',
                )
              }
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentAction === 'wave'
                  ? 'bg-[#386B94] text-[#FAF6EE]'
                  : 'border border-[#342B40] bg-[#181422] text-[#DCEAF7] hover:bg-[#241D32]'
              }`}
            >
              <span>{currentAction === 'wave' ? 'Stop Wave' : 'Wave 👋'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playCelebrationChime();
                heartBurstTriggerRef.current?.(16);
                showToast(
                  activeRole === 'khushi'
                    ? 'Khushi sent a shower of love to Harshit ❤️'
                    : 'Harshit sent a shower of love to Khushi ❤️',
                );
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#342B40] bg-[#181422] px-3 py-1.5 text-xs text-[#F4D9DF] hover:bg-[#241D32] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E05A6D]" aria-hidden="true" />
              <span>Heart ❤️</span>
            </button>

            {/* Switch Controlling Character (Harshit / Khushi) */}
            <button
              type="button"
              onClick={() => {
                const next: PartnerRole = activeRole === 'khushi' ? 'partner' : 'khushi';
                onChangeRole(next);
                showToast(`Now walking as ${next === 'khushi' ? 'Khushi 🌸' : 'Harshit 💙'}`);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#342B40] bg-[#181422] px-3 py-1.5 text-xs text-[#E2DBE6] hover:bg-[#241D32] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{activeRole === 'khushi' ? 'Control: Khushi 🌸' : 'Control: Harshit 💙'}</span>
            </button>

            {/* Side-by-side Companion Follow vs Live Separate Walk */}
            <button
              type="button"
              onClick={() => {
                const next = !companionFollow;
                setCompanionFollow(next);
                showToast(
                  next
                    ? 'Walking together side-by-side ☀️'
                    : 'Live separate 2-player walk enabled 📱📱',
                );
              }}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                companionFollow
                  ? 'border-[#542D3D] bg-[#24141C] text-[#F4D9DF]'
                  : 'border-[#342B40] bg-[#181422] text-[#C8C0CC]'
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{companionFollow ? 'Together ☀️' : '2-Phone Sync'}</span>
            </button>

            {/* Waltz Music Toggle */}
            <button
              type="button"
              onClick={() => setMusicOn((m) => !m)}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                musicOn
                  ? 'border-[#542D3D] bg-[#24141C] text-[#F4D9DF]'
                  : 'border-[#342B40] bg-[#181422] text-[#C8C0CC]'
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
