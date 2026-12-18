import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Heart,
  Home,
  Moon,
  Sparkles,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { animateCharacterRig, buildChibiCharacter, createHeartGeometry } from '../tour/coupleModels';
import type { HomeCutawayMode, HomeFloorId, HomeSeatPose, HomeSpot, HomeStairHalf } from '../tour/homeWorld';
import { buildHomeWorld, HOME_SPOTS } from '../tour/homeWorld';
import {
  playAcousticChord,
  playCelebrationChime,
  playDoorbellChime,
  startDanceMelody,
} from '../utils/soundChime';
import type { PartnerRole } from './PrivateWorld';

interface HomeTourPageProps {
  activeRole: PartnerRole;
  onChangeRole: (role: PartnerRole) => void;
  onBack: () => void;
}

type ControlMode = 'together' | 'khushi' | 'harshit';

type HomeLocationKey =
  | 'front'
  | 'back'
  | 'lobby'
  | 'living'
  | 'khushi'
  | 'kitchen'
  | 'dining'
  | 'harshit'
  | 'cinema'
  | 'second'
  | 'rooftop';

interface CharRuntimeState {
  floor: HomeFloorId;
  stairHalf: HomeStairHalf;
  action: 'idle' | 'walk' | 'sit' | 'sleep' | 'hug' | 'kiss' | 'flower' | 'carry' | 'selfie' | 'dance';
  seatPose: HomeSeatPose | null;
  exitPose: HomeSeatPose | null;
}

interface FloatingHeart {
  mesh: THREE.Mesh;
  velY: number;
  driftX: number;
  life: number;
  maxLife: number;
}

interface RoomPresetItem {
  key: HomeLocationKey;
  label: string;
  group: 'Outdoor' | 'Ground Floor' | 'Upper Floors';
  toast: string;
  floor: HomeFloorId;
  pos: [number, number];
  rotY: number;
  camOffset: [number, number, number];
  targetYOffset: number;
}

const ROOM_PRESETS: RoomPresetItem[] = [
  {
    key: 'front',
    label: 'Front Courtyard',
    group: 'Outdoor',
    toast: 'Admiring the front villa facade & glowing courtyard',
    floor: 'ground',
    pos: [0.0, 9.6],
    rotY: Math.PI,
    camOffset: [11.5, 6.2, 16.5],
    targetYOffset: 3.4,
  },
  {
    key: 'back',
    label: 'Back Garden Lawn',
    group: 'Outdoor',
    toast: 'Relaxing in the back lawn overlooking the veranda & balconies',
    floor: 'ground',
    pos: [0.0, -21.5],
    rotY: 0,
    camOffset: [-10.0, 5.8, -14.5],
    targetYOffset: 3.1,
  },
  {
    key: 'lobby',
    label: 'Grand Lobby & Stairs',
    group: 'Ground Floor',
    toast: 'Welcome inside the grand central foyer & switchback stairs',
    floor: 'ground',
    pos: [0.8, -1.6],
    rotY: Math.PI,
    camOffset: [5.4, 6.8, 7.6],
    targetYOffset: 0.9,
  },
  {
    key: 'living',
    label: 'Living Room',
    group: 'Ground Floor',
    toast: 'Cozy Living Room — sit on the sofa or switch the TV scene',
    floor: 'ground',
    pos: [-6.6, -1.5],
    rotY: -Math.PI * 0.5,
    camOffset: [4.8, 6.4, 6.8],
    targetYOffset: 0.85,
  },
  {
    key: 'khushi',
    label: "Khushi's Suite",
    group: 'Ground Floor',
    toast: "Khushi's dream blush bedroom & glam vanity lights",
    floor: 'ground',
    pos: [-6.4, -5.8],
    rotY: Math.PI,
    camOffset: [4.6, 6.4, 6.6],
    targetYOffset: 0.85,
  },
  {
    key: 'kitchen',
    label: 'Kitchen & Coffee Bar',
    group: 'Ground Floor',
    toast: 'Modern island kitchen — brew warm hazelnut coffee together',
    floor: 'ground',
    pos: [-6.4, -13.6],
    rotY: 0,
    camOffset: [4.8, 6.4, 6.8],
    targetYOffset: 0.85,
  },
  {
    key: 'dining',
    label: 'Dining Hall',
    group: 'Ground Floor',
    toast: 'Candlelit dining table for two',
    floor: 'ground',
    pos: [6.4, -0.4],
    rotY: Math.PI,
    camOffset: [-4.6, 6.4, 6.8],
    targetYOffset: 0.85,
  },
  {
    key: 'harshit',
    label: "Harshit's Suite",
    group: 'Ground Floor',
    toast: "Harshit's suite — chill on the bed or strum the acoustic guitar",
    floor: 'ground',
    pos: [6.4, -5.8],
    rotY: Math.PI,
    camOffset: [-4.6, 6.4, 6.6],
    targetYOffset: 0.85,
  },
  {
    key: 'cinema',
    label: 'Home Cinema',
    group: 'Ground Floor',
    toast: 'Cozy Home Cinema — pick a movie and cuddle on the recliner',
    floor: 'ground',
    pos: [6.4, -12.0],
    rotY: Math.PI,
    camOffset: [-4.6, 6.4, 6.8],
    targetYOffset: 0.85,
  },
  {
    key: 'second',
    label: '2nd Floor & Balcony',
    group: 'Upper Floors',
    toast: 'Upstairs suites & walkable left/right front balcony doors',
    floor: 'second',
    pos: [0.0, -1.8],
    rotY: 0,
    camOffset: [6.2, 6.8, 7.8],
    targetYOffset: 0.9,
  },
  {
    key: 'rooftop',
    label: 'Rooftop Garden',
    group: 'Upper Floors',
    toast: 'Rooftop Mumty terrace garden under the night stars',
    floor: 'rooftop',
    pos: [0.0, -11.8],
    rotY: Math.PI,
    camOffset: [8.0, 5.8, -9.2],
    targetYOffset: 1.0,
  },
];

// Reusable math temporaries (zero per-frame allocations)
const _camDir = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _pivotPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

type CameraViewStyle = 'gta' | 'dollhouse';

export function HomeTourPage({
  activeRole,
  onChangeRole,
  onBack,
}: HomeTourPageProps) {
  const canvasMountRef = useRef<HTMLDivElement>(null);

  const [controlMode, setControlMode] = useState<ControlMode>('together');
  const [timeMode, setTimeMode] = useState<'night' | 'dusk'>('night');
  const [viewStyle, setViewStyle] = useState<CameraViewStyle>('gta');
  const [activeLoc, setActiveLoc] = useState<HomeLocationKey>('front');
  const [roomMenuOpen, setRoomMenuOpen] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [currentAction, setCurrentAction] = useState<CharRuntimeState['action']>('idle');
  const [nearbySpot, setNearbySpot] = useState<HomeSpot | null>(null);
  const [toastText, setToastText] = useState(
    'Drag to look around · Wheel to zoom · WASD to walk in TPS view',
  );
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  const controlModeRef = useRef<ControlMode>(controlMode);
  const activeRoleRef = useRef<PartnerRole>(activeRole);
  const musicOnRef = useRef<boolean>(musicOn);
  const viewStyleRef = useRef<CameraViewStyle>(viewStyle);
  const joystickVecRef = useRef({ x: 0, y: 0 });
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef({ x: 0, y: 0 });

  const actionTriggerRef = useRef<((act: CharRuntimeState['action']) => void) | null>(null);
  const interactionTriggerRef = useRef<((spot: HomeSpot, poseChoice?: 'sit' | 'sleep') => void) | null>(null);
  const locationJumpRef = useRef<((key: HomeLocationKey) => void) | null>(null);
  const timeModeTriggerRef = useRef<((mode: 'night' | 'dusk') => void) | null>(null);
  const viewStyleTriggerRef = useRef<((style: CameraViewStyle) => void) | null>(null);
  const danceStopRef = useRef<(() => void) | null>(null);

  controlModeRef.current = controlMode;
  activeRoleRef.current = activeRole;
  musicOnRef.current = musicOn;
  viewStyleRef.current = viewStyle;

  useEffect(() => {
    if (!musicOn && danceStopRef.current) {
      danceStopRef.current();
      danceStopRef.current = null;
    }
  }, [musicOn]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    // 1. Software WebGL probe & Modern PBR Renderer Setup
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const world = buildHomeWorld(scene, maxAnisotropy);

    // 2. GTA-Style Third-Person Camera (56deg wide indoor-friendly FOV)
    const camera = new THREE.PerspectiveCamera(
      56,
      Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight),
      0.12,
      190,
    );
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.cursor = 'grab';

    // 3. Couple Character Rigs (proportionately scaled 0.72 for spacious villa realism)
    const harshit = buildChibiCharacter('harshit', world.shadowTex, maxAnisotropy);
    const khushi = buildChibiCharacter('khushi', world.shadowTex, maxAnisotropy);
    harshit.root.scale.setScalar(0.72);
    khushi.root.scale.setScalar(0.72);
    harshit.root.position.set(-0.42, 0.0, 9.6);
    khushi.root.position.set(0.42, 0.0, 9.6);
    harshit.root.rotation.y = Math.PI;
    khushi.root.rotation.y = Math.PI;
    scene.add(harshit.root);
    scene.add(khushi.root);

    const harshitState: CharRuntimeState = {
      floor: 'ground',
      stairHalf: 'none',
      action: 'idle',
      seatPose: null,
      exitPose: null,
    };
    const khushiState: CharRuntimeState = {
      floor: 'ground',
      stairHalf: 'none',
      action: 'idle',
      seatPose: null,
      exitPose: null,
    };

    const getActivePair = () => {
      const mode = controlModeRef.current;
      const leaderIsHarshit =
        mode === 'harshit' || (mode === 'together' && activeRoleRef.current === 'partner');
      return {
        mode,
        leaderIsHarshit,
        selfRig: leaderIsHarshit ? harshit : khushi,
        partnerRig: leaderIsHarshit ? khushi : harshit,
        selfState: leaderIsHarshit ? harshitState : khushiState,
        partnerState: leaderIsHarshit ? khushiState : harshitState,
      };
    };

    // 4. Cutaway Sync & GTA Third-Person Chase Camera State
    let activeCutaway: HomeCutawayMode = 'full';
    const syncCutawayForActor = (x: number, z: number, floor: HomeFloorId) => {
      const inside = world.isInsideHouse(x, z);
      const desired: HomeCutawayMode =
        viewStyleRef.current === 'gta' || floor === 'rooftop' || !inside
          ? 'full'
          : floor === 'ground'
            ? 'ground_inside'
            : 'second_inside';
      if (desired !== activeCutaway) {
        activeCutaway = desired;
        world.setCutawayMode(desired);
      }
    };

    let camYaw = -0.34;
    let camPitch = 0.16;
    let camDist = 18.5;
    let preferredOutDist = 5.2;
    let preferredInDist = 2.75;
    let smoothClipDist = 18.5;
    let overviewMode = true;
    const overviewFocus = new THREE.Vector3(0, 3.6, 1.5);
    let wasInside = false;
    let lastDragTime = -10;

    camera.position.set(11.5, 6.4, 24.5);
    _lookTarget.copy(overviewFocus);
    camera.lookAt(_lookTarget);

    // Smooth Mouse & Touch Free-Look Drag + Wheel Zoom
    let dragPointerId: number | null = null;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const onCanvasPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragPointerId = e.pointerId;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onCanvasPointerMove = (e: PointerEvent) => {
      if (dragPointerId !== e.pointerId) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      camYaw -= dx * 0.0055;
      const minPitch = viewStyleRef.current === 'dollhouse' ? 0.25 : -0.05;
      const maxPitch = viewStyleRef.current === 'dollhouse' ? 1.18 : wasInside ? 0.45 : 0.92;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0044, minPitch, maxPitch);
      lastDragTime = performance.now() * 0.001;
    };

    const onCanvasPointerUp = (e: PointerEvent) => {
      if (dragPointerId !== e.pointerId) return;
      dragPointerId = null;
      renderer.domElement.style.cursor = 'grab';
    };

    const onCanvasWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomStep = e.deltaY * 0.0038;
      if (overviewMode) {
        camDist = THREE.MathUtils.clamp(camDist + zoomStep, 6.5, 36.0);
      } else if (wasInside && viewStyleRef.current === 'gta') {
        camDist = THREE.MathUtils.clamp(camDist + zoomStep * 0.55, 1.5, 4.2);
        preferredInDist = camDist;
      } else {
        camDist = THREE.MathUtils.clamp(camDist + zoomStep, 2.2, 28.0);
        preferredOutDist = camDist;
      }
    };

    renderer.domElement.addEventListener('pointerdown', onCanvasPointerDown);
    renderer.domElement.addEventListener('pointermove', onCanvasPointerMove);
    renderer.domElement.addEventListener('pointerup', onCanvasPointerUp);
    renderer.domElement.addEventListener('pointercancel', onCanvasPointerUp);
    renderer.domElement.addEventListener('wheel', onCanvasWheel, { passive: false });

    // 5. Floating 3D Hearts Pool
    const heartGeo = createHeartGeometry(0.14);
    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xff6b8b,
      emissive: new THREE.Color(0xc2385a),
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    const hearts: FloatingHeart[] = [];

    const spawnHearts = (x: number, y: number, z: number, count = 4) => {
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(heartGeo, heartMat);
        mesh.position.set(
          x + (Math.random() - 0.5) * 0.55,
          y + 1.15 + Math.random() * 0.25,
          z + (Math.random() - 0.5) * 0.55,
        );
        mesh.rotation.y = Math.random() * Math.PI * 2;
        scene.add(mesh);
        hearts.push({
          mesh,
          velY: 0.68 + Math.random() * 0.32,
          driftX: (Math.random() - 0.5) * 0.24,
          life: 0,
          maxLife: 1.5 + Math.random() * 0.5,
        });
      }
    };

    // 6. Action, Room Preset & Interaction Handlers
    let dancePivot = { x: harshit.root.position.x, z: harshit.root.position.z };

    // Helper to cleanly step characters off beds/sofas/chairs onto walkable floor
    const stepOffFurnitureIfNeeded = (
      mode: ControlMode,
      selfRig: ReturnType<typeof buildChibiCharacter>,
      partnerRig: ReturnType<typeof buildChibiCharacter>,
      selfState: CharRuntimeState,
      partnerState: CharRuntimeState,
    ) => {
      const sharedExit = partnerState.exitPose ?? selfState.exitPose;
      if (selfState.exitPose) {
        const ep = selfState.exitPose;
        const safeSelf = world.resolveObstacles(ep.x, ep.z, selfState.floor, 'none');
        selfRig.root.position.set(safeSelf.x, world.groundHeightAt(safeSelf.x, safeSelf.z, selfState.floor, 'none'), safeSelf.z);
        selfRig.root.rotation.y = ep.rotY;
      }
      selfState.seatPose = null;
      selfState.exitPose = null;
      selfState.stairHalf = 'none';

      if (mode === 'together') {
        if (sharedExit) {
          const safeP = world.resolveObstacles(sharedExit.x, sharedExit.z + 0.45, partnerState.floor, 'none');
          partnerRig.root.position.set(
            safeP.x,
            world.groundHeightAt(safeP.x, safeP.z, partnerState.floor, 'none'),
            safeP.z,
          );
          partnerRig.root.rotation.y = sharedExit.rotY;
        }
        partnerState.seatPose = null;
        partnerState.exitPose = null;
        partnerState.stairHalf = 'none';
      }
    };

    actionTriggerRef.current = (act) => {
      const { mode, selfRig, partnerRig, selfState, partnerState } = getActivePair();
      if (danceStopRef.current && act !== 'dance') {
        danceStopRef.current();
        danceStopRef.current = null;
      }
      if (act === 'dance' && musicOnRef.current && !danceStopRef.current) {
        danceStopRef.current = startDanceMelody();
      }

      const leavingFurniture =
        (selfState.action === 'sit' || selfState.action === 'sleep') &&
        act !== 'sit' &&
        act !== 'sleep';
      if (leavingFurniture) {
        stepOffFurnitureIfNeeded(mode, selfRig, partnerRig, selfState, partnerState);
      }

      selfState.action = act;
      if (act !== 'sit' && act !== 'sleep') {
        selfState.seatPose = null;
        selfState.exitPose = null;
      }
      if (mode === 'together') {
        partnerState.action = act;
        if (act !== 'sit' && act !== 'sleep') {
          partnerState.seatPose = null;
          partnerState.exitPose = null;
        }
      }
      setCurrentAction(act);

      if (act === 'dance') {
        dancePivot = {
          x: (selfRig.root.position.x + partnerRig.root.position.x) * 0.5,
          z: (selfRig.root.position.z + partnerRig.root.position.z) * 0.5,
        };
      }

      if (act === 'hug' || act === 'kiss' || act === 'flower' || act === 'dance') {
        spawnHearts(
          (harshit.root.position.x + khushi.root.position.x) * 0.5,
          harshit.root.position.y,
          (harshit.root.position.z + khushi.root.position.z) * 0.5,
          5,
        );
      }
    };

    interactionTriggerRef.current = (spot, poseChoice = 'sit') => {
      const { mode, leaderIsHarshit, selfRig, partnerRig, selfState, partnerState } = getActivePair();
      if (danceStopRef.current) {
        danceStopRef.current();
        danceStopRef.current = null;
      }

      if (poseChoice === 'sleep' && spot.hasSleep && spot.sleepA && spot.sleepB) {
        const mySleep = leaderIsHarshit ? spot.sleepA : spot.sleepB;
        const theirSleep = leaderIsHarshit ? spot.sleepB : spot.sleepA;

        selfState.floor = spot.floor;
        selfState.stairHalf = 'none';
        selfState.action = 'sleep';
        selfState.seatPose = mySleep;
        selfState.exitPose = spot.exitPose ?? null;

        if (mode === 'together') {
          partnerState.floor = spot.floor;
          partnerState.stairHalf = 'none';
          partnerState.action = 'sleep';
          partnerState.seatPose = theirSleep;
          partnerState.exitPose = spot.exitPose ?? null;
        } else {
          selfRig.root.position.set(mySleep.x, mySleep.y, mySleep.z);
          selfRig.root.rotation.y = mySleep.rotY;
        }

        setCurrentAction('sleep');
        setToastText(
          mode === 'together'
            ? `Sleeping cozy side-by-side in ${spot.label}`
            : `Resting cozy on ${spot.label}`,
        );
        spawnHearts(
          (spot.sleepA.x + spot.sleepB.x) * 0.5,
          spot.sleepA.y + 0.25,
          spot.sleepA.z,
          5,
        );
        if (musicOnRef.current) playCelebrationChime();
        return;
      }

      if (spot.kind === 'sit' && spot.seatA && spot.seatB) {
        const mySeat = leaderIsHarshit ? spot.seatA : spot.seatB;
        const theirSeat = leaderIsHarshit ? spot.seatB : spot.seatA;

        selfState.floor = spot.floor;
        selfState.stairHalf = 'none';
        selfState.action = 'sit';
        selfState.seatPose = mySeat;
        selfState.exitPose = spot.exitPose ?? null;

        if (mode === 'together') {
          partnerState.floor = spot.floor;
          partnerState.stairHalf = 'none';
          partnerState.action = 'sit';
          partnerState.seatPose = theirSeat;
          partnerState.exitPose = spot.exitPose ?? null;
        } else {
          selfRig.root.position.set(mySeat.x, mySeat.y, mySeat.z);
          selfRig.root.rotation.y = mySeat.rotY;
        }

        setCurrentAction('sit');
        setToastText(spot.prompt);
        spawnHearts(
          (spot.seatA.x + spot.seatB.x) * 0.5,
          spot.y,
          (spot.seatA.z + spot.seatB.z) * 0.5,
          4,
        );
        return;
      }

      const message = world.triggerInteraction(spot.kind);
      setToastText(message);
      spawnHearts(selfRig.root.position.x, selfRig.root.position.y, selfRig.root.position.z, 4);

      if (musicOnRef.current) {
        if (spot.kind === 'guitar') playAcousticChord();
        else if (spot.kind === 'doorbell') playDoorbellChime();
        else playCelebrationChime();
      }
    };

    locationJumpRef.current = (locKey) => {
      const preset = ROOM_PRESETS.find((r) => r.key === locKey);
      if (!preset) return;
      if (danceStopRef.current) {
        danceStopRef.current();
        danceStopRef.current = null;
      }

      const { mode, leaderIsHarshit, selfRig, partnerRig, selfState, partnerState } = getActivePair();
      const [px, pz] = preset.pos;
      const py = world.groundHeightAt(px, pz, preset.floor, 'none');

      selfState.floor = preset.floor;
      selfState.stairHalf = 'none';
      selfState.action = 'idle';
      selfState.seatPose = null;
      selfState.exitPose = null;
      selfRig.root.position.set(px, py, pz);
      selfRig.root.rotation.y = preset.rotY;

      if (mode === 'together') {
        const sideOffset = leaderIsHarshit ? 0.56 : -0.56;
        const ptx = px + Math.cos(preset.rotY) * sideOffset;
        const ptz = pz - Math.sin(preset.rotY) * sideOffset;
        partnerState.floor = preset.floor;
        partnerState.stairHalf = 'none';
        partnerState.action = 'idle';
        partnerState.seatPose = null;
        partnerState.exitPose = null;
        partnerRig.root.position.set(ptx, py, ptz);
        partnerRig.root.rotation.y = preset.rotY;
      }

      syncCutawayForActor(px, pz, preset.floor);
      setCurrentAction('idle');

      if (locKey === 'front') {
        overviewMode = true;
        overviewFocus.set(0, 3.6, 1.5);
        camYaw = -0.34;
        camPitch = 0.16;
        camDist = 18.5;
        smoothClipDist = 18.5;
      } else if (locKey === 'back') {
        overviewMode = true;
        overviewFocus.set(0, 3.6, -15.0);
        camYaw = 2.68;
        camPitch = 0.18;
        camDist = 16.5;
        smoothClipDist = 16.5;
      } else {
        overviewMode = false;
        camYaw = preset.rotY + Math.PI;
        if (viewStyleRef.current === 'dollhouse') {
          camPitch = 0.68;
          camDist = 7.4;
        } else {
          camPitch = 0.2;
          camDist = preset.floor === 'rooftop' ? 4.8 : preferredInDist;
        }
        smoothClipDist = camDist;
      }
    };

    timeModeTriggerRef.current = (m) => {
      world.setTimeMode(m);
      setToastText(
        m === 'night'
          ? 'Starry midnight twilight glow over the villa'
          : 'Warm romantic sunset dusk sky over the villa',
      );
    };

    viewStyleTriggerRef.current = (style) => {
      const { selfRig, selfState } = getActivePair();
      if (style === 'dollhouse') {
        overviewMode = false;
        camPitch = Math.max(camPitch, 0.64);
        camDist = Math.max(camDist, 7.2);
        setToastText('Dollhouse View — top-down floorplan cutaway');
      } else {
        const inside = world.isInsideHouse(selfRig.root.position.x, selfRig.root.position.z);
        camPitch = THREE.MathUtils.clamp(camPitch, 0.08, 0.36);
        camDist = inside ? preferredInDist : preferredOutDist;
        setToastText('TPS View — full ceilings, chandeliers & shoulder follow');
      }
      syncCutawayForActor(selfRig.root.position.x, selfRig.root.position.z, selfState.floor);
    };

    // 7. Keyboard Listeners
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
      if (!mount) return;
      camera.aspect = Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 8. Main Animation Loop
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

      const { mode, leaderIsHarshit, selfRig, partnerRig, selfState, partnerState } = getActivePair();

      // Read WASD / Arrow / Touch Joystick
      let ix = joystickVecRef.current.x;
      let iy = joystickVecRef.current.y;
      if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ix += 1;

      const inputMag = Math.hypot(ix, iy);
      const isMoving = inputMag > 0.12;

      if (isMoving) {
        if (overviewMode) {
          overviewMode = false;
          const insideNow = world.isInsideHouse(selfRig.root.position.x, selfRig.root.position.z);
          camDist = insideNow ? preferredInDist : preferredOutDist;
          camPitch = viewStyleRef.current === 'dollhouse' ? 0.65 : 0.2;
        }

        if (selfState.action === 'sit' || selfState.action === 'sleep') {
          stepOffFurnitureIfNeeded(mode, selfRig, partnerRig, selfState, partnerState);
        }

        if (selfState.action !== 'walk' && selfState.action !== 'carry') {
          selfState.action = 'walk';
          selfState.seatPose = null;
          selfState.exitPose = null;
          if (mode === 'together') {
            partnerState.action = 'walk';
            partnerState.seatPose = null;
            partnerState.exitPose = null;
          }
          setCurrentAction('walk');
        }

        const nx = ix / Math.max(1, inputMag);
        const ny = iy / Math.max(1, inputMag);

        // Horizontal movement aligned directly with GTA Third-Person camYaw!
        _camDir.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
        _camRight.crossVectors(_camDir, _upAxis).normalize();
        _moveDir.set(0, 0, 0).addScaledVector(_camRight, nx).addScaledVector(_camDir, -ny).normalize();

        // Subtle GTA gentle cornering follow when steering with WASD / joystick
        const nowSec = performance.now() * 0.001;
        if (viewStyleRef.current === 'gta' && nowSec - lastDragTime > 1.3 && ny <= 0.1) {
          camYaw -= nx * delta * 0.72;
        }

        const speed = selfState.action === 'carry' ? 3.3 : 4.1;
        const moverRig = mode === 'together' && selfState.action === 'carry' ? harshit : selfRig;
        const st = world.stair;
        const prevFloor = selfState.floor;
        let propX = moverRig.root.position.x + _moveDir.x * speed * delta;
        let propZ = moverRig.root.position.z + _moveDir.z * speed * delta;

        // Clean Stair Entry Detection across Ground <-> 2nd <-> Rooftop
        if (selfState.stairHalf === 'none' && _moveDir.z < -0.1 && propZ <= st.startZ + 0.28 && propZ >= st.startZ - 0.6) {
          const inLeftLane = propX >= st.f1MinX - 0.14 && propX <= st.f1MaxX + 0.14;
          const inRightLane = propX >= st.f2MinX - 0.14 && propX <= st.f2MaxX + 0.14;
          if (selfState.floor === 'ground' && inLeftLane) {
            selfState.stairHalf = 'lower';
            propX = THREE.MathUtils.clamp(propX, st.f1MinX + 0.16, st.f1MaxX - 0.16);
            propZ = Math.min(propZ, st.startZ - 0.06);
            setToastText('Climbing stairs to 2nd Floor');
          } else if (selfState.floor === 'second' && inLeftLane) {
            selfState.stairHalf = 'lower';
            propX = THREE.MathUtils.clamp(propX, st.f1MinX + 0.16, st.f1MaxX - 0.16);
            propZ = Math.min(propZ, st.startZ - 0.06);
            setToastText('Climbing stairs up to Rooftop Terrace');
          } else if (selfState.floor === 'second' && inRightLane) {
            selfState.floor = 'ground';
            selfState.stairHalf = 'upper';
            propX = THREE.MathUtils.clamp(propX, st.f2MinX + 0.16, st.f2MaxX - 0.16);
            propZ = Math.min(propZ, st.startZ - 0.06);
            setToastText('Walking down the stairs to Ground Lobby');
          } else if (selfState.floor === 'rooftop' && inRightLane) {
            selfState.floor = 'second';
            selfState.stairHalf = 'upper';
            propX = THREE.MathUtils.clamp(propX, st.f2MinX + 0.16, st.f2MaxX - 0.16);
            propZ = Math.min(propZ, st.startZ - 0.06);
            setToastText('Walking down the stairs to 2nd Floor');
          }
        }

        const clamped = world.resolveObstacles(propX, propZ, selfState.floor, selfState.stairHalf);
        let nextX = clamped.x;
        let nextZ = clamped.z;

        if (selfState.stairHalf !== 'none') {
          // Seamless U-Turn on rectangular mid-landing
          if (nextZ < st.landingZ) {
            const midSplit = (st.f1MaxX + st.f2MinX) * 0.5;
            selfState.stairHalf = nextX >= midSplit ? 'upper' : 'lower';
          }

          // Exiting the front stairwell mouth
          if (nextZ > st.startZ + 0.1 && _moveDir.z > 0.05) {
            if (selfState.stairHalf === 'lower') {
              // Walked back down onto the current floor
              selfState.stairHalf = 'none';
              nextZ = st.startZ + 0.34;
              if (selfState.floor === 'ground') {
                setActiveLoc('lobby');
                setToastText('Back in Ground Floor Lobby');
              } else {
                setActiveLoc('second');
                setToastText('Back on the 2nd Floor');
              }
            } else {
              // Reached top of Flight 2 -> step onto next floor up!
              selfState.stairHalf = 'none';
              nextZ = st.startZ + 0.34;
              if (selfState.floor === 'ground') {
                selfState.floor = 'second';
                setActiveLoc('second');
                setToastText('Arrived on 2nd Floor — left stairs go up to Rooftop!');
              } else if (selfState.floor === 'second') {
                selfState.floor = 'rooftop';
                setActiveLoc('rooftop');
                setToastText('Arrived on the Rooftop Garden Terrace!');
              }
            }
          }
        }

        if (prevFloor !== selfState.floor && mode === 'together') {
          partnerState.floor = selfState.floor;
          partnerState.stairHalf = selfState.stairHalf;
        }

        const nextY = world.groundHeightAt(nextX, nextZ, selfState.floor, selfState.stairHalf);
        const targetAngle = Math.atan2(_moveDir.x, _moveDir.z);

        moverRig.root.position.set(nextX, nextY, nextZ);

        let diff = targetAngle - moverRig.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        moverRig.root.rotation.y += diff * Math.min(1, delta * 12);

        dancePivot = { x: moverRig.root.position.x, z: moverRig.root.position.z };
      } else if ((selfState.action === 'sit' || selfState.action === 'sleep') && selfState.seatPose) {
        const s = selfState.seatPose;
        selfRig.root.position.x = THREE.MathUtils.damp(selfRig.root.position.x, s.x, 9, delta);
        selfRig.root.position.y = THREE.MathUtils.damp(selfRig.root.position.y, s.y, 9, delta);
        selfRig.root.position.z = THREE.MathUtils.damp(selfRig.root.position.z, s.z, 9, delta);
        let sRotDiff = s.rotY - selfRig.root.rotation.y;
        while (sRotDiff > Math.PI) sRotDiff -= Math.PI * 2;
        while (sRotDiff < -Math.PI) sRotDiff += Math.PI * 2;
        selfRig.root.rotation.y += sRotDiff * Math.min(1, delta * 12);
      }

      // Partner Update
      const selfRoleKey: 'harshit' | 'khushi' = leaderIsHarshit ? 'harshit' : 'khushi';
      const partnerRoleKey: 'harshit' | 'khushi' = leaderIsHarshit ? 'khushi' : 'harshit';
      let partnerMoving = false;
      const activeAct = selfState.action;

      if (mode === 'together') {
        partnerState.floor = selfState.floor;
        partnerState.action = activeAct;

        if ((activeAct === 'sit' || activeAct === 'sleep') && partnerState.seatPose) {
          const ps = partnerState.seatPose;
          partnerRig.root.position.x = THREE.MathUtils.damp(partnerRig.root.position.x, ps.x, 9, delta);
          partnerRig.root.position.y = THREE.MathUtils.damp(partnerRig.root.position.y, ps.y, 9, delta);
          partnerRig.root.position.z = THREE.MathUtils.damp(partnerRig.root.position.z, ps.z, 9, delta);
          let pDiff = ps.rotY - partnerRig.root.rotation.y;
          while (pDiff > Math.PI) pDiff -= Math.PI * 2;
          while (pDiff < -Math.PI) pDiff += Math.PI * 2;
          partnerRig.root.rotation.y += pDiff * Math.min(1, delta * 12);
        } else if (activeAct === 'carry') {
          const hCos = Math.cos(harshit.root.rotation.y);
          const hSin = Math.sin(harshit.root.rotation.y);
          const baseY = world.groundHeightAt(
            harshit.root.position.x,
            harshit.root.position.z,
            selfState.floor,
            selfState.stairHalf,
          );
          harshit.root.position.y = THREE.MathUtils.damp(harshit.root.position.y, baseY, 12, delta);
          khushi.root.position.x = THREE.MathUtils.damp(
            khushi.root.position.x,
            harshit.root.position.x - hSin * 0.18,
            16,
            delta,
          );
          khushi.root.position.z = THREE.MathUtils.damp(
            khushi.root.position.z,
            harshit.root.position.z - hCos * 0.18,
            16,
            delta,
          );
          khushi.root.position.y = THREE.MathUtils.damp(khushi.root.position.y, baseY + 0.24, 14, delta);

          let kRotDiff = harshit.root.rotation.y - khushi.root.rotation.y;
          while (kRotDiff > Math.PI) kRotDiff -= Math.PI * 2;
          while (kRotDiff < -Math.PI) kRotDiff += Math.PI * 2;
          khushi.root.rotation.y += kRotDiff * Math.min(1, delta * 14);
          partnerMoving = isMoving;
        } else {
          const st = world.stair;
          const cosR = Math.cos(selfRig.root.rotation.y);
          const sinR = Math.sin(selfRig.root.rotation.y);
          let targetPX = selfRig.root.position.x;
          let targetPZ = selfRig.root.position.z;
          let targetPRot = selfRig.root.rotation.y;

          const leaderOnStairs = selfState.stairHalf !== 'none';
          partnerState.stairHalf = selfState.stairHalf;

          if (activeAct === 'hug') {
            targetPX = selfRig.root.position.x + sinR * 0.25 + cosR * 0.17;
            targetPZ = selfRig.root.position.z + cosR * 0.25 - sinR * 0.17;
            targetPRot = selfRig.root.rotation.y + Math.PI;
          } else if (activeAct === 'kiss') {
            const kissPulse = 0.5 - 0.5 * Math.cos(elapsed * 2.5);
            const faceDist = 0.32 - kissPulse * 0.04;
            targetPX = selfRig.root.position.x + sinR * faceDist;
            targetPZ = selfRig.root.position.z + cosR * faceDist;
            targetPRot = selfRig.root.rotation.y + Math.PI;
          } else if (activeAct === 'flower') {
            targetPX = selfRig.root.position.x + sinR * 0.58;
            targetPZ = selfRig.root.position.z + cosR * 0.58;
            targetPRot = selfRig.root.rotation.y + Math.PI;
          } else if (activeAct === 'selfie') {
            const sideOffset = leaderIsHarshit ? 0.28 : -0.28;
            targetPX = selfRig.root.position.x + cosR * sideOffset;
            targetPZ = selfRig.root.position.z - sinR * sideOffset;
            targetPRot = selfRig.root.rotation.y;
          } else if (activeAct === 'dance') {
            const orbitAngle = elapsed * 1.15;
            const danceSpan = 0.48;
            const sx = dancePivot.x + Math.sin(orbitAngle) * (danceSpan * 0.5);
            const sz = dancePivot.z + Math.cos(orbitAngle) * (danceSpan * 0.5);
            selfRig.root.position.x = THREE.MathUtils.damp(selfRig.root.position.x, sx, 6, delta);
            selfRig.root.position.z = THREE.MathUtils.damp(selfRig.root.position.z, sz, 6, delta);
            const selfDanceRot = orbitAngle + Math.PI;
            let sDiff = selfDanceRot - selfRig.root.rotation.y;
            while (sDiff > Math.PI) sDiff -= Math.PI * 2;
            while (sDiff < -Math.PI) sDiff += Math.PI * 2;
            selfRig.root.rotation.y += sDiff * Math.min(1, delta * 9);

            targetPX = dancePivot.x - Math.sin(orbitAngle) * (danceSpan * 0.5);
            targetPZ = dancePivot.z - Math.cos(orbitAngle) * (danceSpan * 0.5);
            targetPRot = orbitAngle;
            partnerMoving = true;
          } else if (leaderOnStairs) {
            targetPX = selfRig.root.position.x - sinR * 0.42;
            targetPZ = selfRig.root.position.z - cosR * 0.42;
            targetPRot = selfRig.root.rotation.y;
            if (targetPZ < st.landingZ) {
              const midSplit = (st.f1MaxX + st.f2MinX) * 0.5;
              partnerState.stairHalf = targetPX >= midSplit ? 'upper' : 'lower';
            }
            partnerMoving =
              Math.hypot(targetPX - partnerRig.root.position.x, targetPZ - partnerRig.root.position.z) > 0.1 ||
              isMoving;
          } else {
            const sideOffset = leaderIsHarshit ? 0.42 : -0.42;
            targetPX = selfRig.root.position.x + cosR * sideOffset;
            targetPZ = selfRig.root.position.z - sinR * sideOffset;
            // If leader just stepped off the stairs, keep partner smoothly outside solidStairBox
            if (
              targetPZ <= st.startZ + 0.25 &&
              targetPX >= st.f1MinX - 0.15 &&
              targetPX <= st.f2MaxX + 0.15
            ) {
              targetPZ = st.startZ + 0.36;
            }
            targetPRot = selfRig.root.rotation.y;
            partnerMoving =
              Math.hypot(targetPX - partnerRig.root.position.x, targetPZ - partnerRig.root.position.z) > 0.11 ||
              isMoving;
          }

          const clampedP = world.resolveObstacles(targetPX, targetPZ, selfState.floor, partnerState.stairHalf);
          partnerRig.root.position.x = THREE.MathUtils.damp(partnerRig.root.position.x, clampedP.x, 8, delta);
          partnerRig.root.position.z = THREE.MathUtils.damp(partnerRig.root.position.z, clampedP.z, 8, delta);
          const py = world.groundHeightAt(
            partnerRig.root.position.x,
            partnerRig.root.position.z,
            partnerState.floor,
            partnerState.stairHalf,
          );
          partnerRig.root.position.y = THREE.MathUtils.damp(partnerRig.root.position.y, py, 12, delta);

          let pDiff = targetPRot - partnerRig.root.rotation.y;
          while (pDiff > Math.PI) pDiff -= Math.PI * 2;
          while (pDiff < -Math.PI) pDiff += Math.PI * 2;
          partnerRig.root.rotation.y += pDiff * Math.min(1, delta * 9);
        }
      } else if ((partnerState.action === 'sit' || partnerState.action === 'sleep') && partnerState.seatPose) {
        const ps = partnerState.seatPose;
        partnerRig.root.position.x = THREE.MathUtils.damp(partnerRig.root.position.x, ps.x, 9, delta);
        partnerRig.root.position.y = THREE.MathUtils.damp(partnerRig.root.position.y, ps.y, 9, delta);
        partnerRig.root.position.z = THREE.MathUtils.damp(partnerRig.root.position.z, ps.z, 9, delta);
        let pDiff = ps.rotY - partnerRig.root.rotation.y;
        while (pDiff > Math.PI) pDiff -= Math.PI * 2;
        while (pDiff < -Math.PI) pDiff += Math.PI * 2;
        partnerRig.root.rotation.y += pDiff * Math.min(1, delta * 10);
      }

      // Animate character rigs
      const selfPose =
        selfState.action === 'sit'
          ? 'sit'
          : selfState.action === 'sleep'
            ? 'sleep'
            : selfState.action === 'carry'
              ? 'carry'
              : selfState.action === 'hug'
                ? 'hug'
                : selfState.action === 'kiss'
                  ? 'kiss'
                  : selfState.action === 'flower'
                    ? 'flower'
                    : selfState.action === 'selfie'
                      ? 'selfie'
                      : selfState.action === 'dance'
                        ? 'dance'
                        : isMoving
                          ? 'walk'
                          : 'idle';

      const partnerPose =
        partnerState.action === 'sit'
          ? 'sit'
          : partnerState.action === 'sleep'
            ? 'sleep'
            : partnerState.action === 'carry'
              ? 'carry'
              : partnerState.action === 'hug'
                ? 'hug'
                : partnerState.action === 'kiss'
                  ? 'kiss'
                  : partnerState.action === 'flower'
                    ? 'flower'
                    : partnerState.action === 'selfie'
                      ? 'selfie'
                      : partnerState.action === 'dance'
                        ? 'dance'
                        : partnerMoving
                          ? 'walk'
                          : 'idle';

      animateCharacterRig(selfRig, elapsed, isMoving, selfPose, selfRoleKey);
      animateCharacterRig(partnerRig, elapsed, partnerMoving, partnerPose, partnerRoleKey);

      // Sync dollhouse cutaway & GTA inside/outside distance seamlessly
      const activeX = selfRig.root.position.x;
      const activeY = selfRig.root.position.y;
      const activeZ = selfRig.root.position.z;
      const insideNow = world.isInsideHouse(activeX, activeZ);
      syncCutawayForActor(activeX, activeZ, selfState.floor);

      if (insideNow && !wasInside && viewStyleRef.current === 'gta') {
        overviewMode = false;
        camDist = Math.min(camDist, preferredInDist);
        camPitch = THREE.MathUtils.clamp(camPitch, 0.05, 0.42);
      } else if (!insideNow && wasInside && !overviewMode && viewStyleRef.current === 'gta') {
        camDist = preferredOutDist;
      }
      wasInside = insideNow;

      // Clamp pitch cleanly depending on indoor GTA vs outdoor / Dollhouse
      if (viewStyleRef.current === 'dollhouse') {
        camPitch = THREE.MathUtils.clamp(camPitch, 0.25, 1.18);
      } else if (insideNow && selfState.floor !== 'rooftop') {
        camPitch = THREE.MathUtils.clamp(camPitch, 0.04, 0.45);
      } else {
        camPitch = THREE.MathUtils.clamp(camPitch, -0.05, 0.92);
      }

      // Compute GTA Over-the-Shoulder Pivot & Look Target
      const sinY = Math.sin(camYaw);
      const cosY = Math.cos(camYaw);
      const cosP = Math.cos(camPitch);
      const sinP = Math.sin(camPitch);

      if (overviewMode) {
        _pivotPos.copy(overviewFocus);
      } else {
        const shoulderSide =
          viewStyleRef.current === 'gta' ? (insideNow ? 0.28 : 0.16) : 0;
        _pivotPos.set(
          activeX + cosY * shoulderSide,
          activeY + (viewStyleRef.current === 'gta' ? 1.02 : 0.85),
          activeZ - sinY * shoulderSide,
        );
      }

      const targetDist =
        !overviewMode && insideNow && viewStyleRef.current === 'gta'
          ? Math.min(camDist, 3.8)
          : camDist;

      const idealCamX = _pivotPos.x + sinY * cosP * targetDist;
      const idealCamY = _pivotPos.y + sinP * targetDist;
      const idealCamZ = _pivotPos.z + cosY * cosP * targetDist;

      const clippedCam = overviewMode
        ? { x: idealCamX, y: idealCamY, z: idealCamZ, clipped: false }
        : world.clipCameraPosition(
            _pivotPos.x,
            _pivotPos.y,
            _pivotPos.z,
            idealCamX,
            idealCamY,
            idealCamZ,
            selfState.floor,
            activeCutaway,
          );

      const clippedDist = Math.hypot(
        clippedCam.x - _pivotPos.x,
        clippedCam.y - _pivotPos.y,
        clippedCam.z - _pivotPos.z,
      );
      const clipLambda = clippedDist < smoothClipDist ? 20 : 6.5;
      smoothClipDist = THREE.MathUtils.damp(smoothClipDist, clippedDist, clipLambda, delta);
      const finalRatio = clippedDist > 0.01 ? Math.min(1, smoothClipDist / clippedDist) : 1;

      const finalCamX = _pivotPos.x + (clippedCam.x - _pivotPos.x) * finalRatio;
      const finalCamY = _pivotPos.y + (clippedCam.y - _pivotPos.y) * finalRatio;
      const finalCamZ = _pivotPos.z + (clippedCam.z - _pivotPos.z) * finalRatio;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, finalCamX, 15, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, finalCamY, 15, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, finalCamZ, 15, delta);
      _lookTarget.x = THREE.MathUtils.damp(_lookTarget.x, _pivotPos.x, 15, delta);
      _lookTarget.y = THREE.MathUtils.damp(_lookTarget.y, _pivotPos.y, 15, delta);
      _lookTarget.z = THREE.MathUtils.damp(_lookTarget.z, _pivotPos.z, 15, delta);
      camera.lookAt(_lookTarget);

      // Check nearby interactive furniture spots on same floor
      let closest: HomeSpot | null = null;
      let bestDist = 2.25;
      for (const spot of world.spots) {
        if (spot.floor !== selfState.floor) continue;
        const d = Math.hypot(selfRig.root.position.x - spot.x, selfRig.root.position.z - spot.z);
        if (d < bestDist) {
          bestDist = d;
          closest = spot;
        }
      }
      if ((closest?.id ?? null) !== lastSpotId) {
        lastSpotId = closest?.id ?? null;
        setNearbySpot(closest);
      }

      // Floating 3D hearts animation
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i];
        h.life += delta;
        h.mesh.position.y += h.velY * delta;
        h.mesh.position.x += h.driftX * delta;
        h.mesh.rotation.y += delta * 2.2;
        const s = Math.max(0.01, 1 - h.life / h.maxLife);
        h.mesh.scale.setScalar(s);
        if (h.life >= h.maxLife) {
          scene.remove(h.mesh);
          hearts.splice(i, 1);
        }
      }

      world.update(delta, elapsed);
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) tick();
    else frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (danceStopRef.current) {
        danceStopRef.current();
        danceStopRef.current = null;
      }
      renderer.domElement.removeEventListener('pointerdown', onCanvasPointerDown);
      renderer.domElement.removeEventListener('pointermove', onCanvasPointerMove);
      renderer.domElement.removeEventListener('pointerup', onCanvasPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onCanvasPointerUp);
      renderer.domElement.removeEventListener('wheel', onCanvasWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleModeSwitch = (mode: ControlMode) => {
    setControlMode(mode);
    if (mode === 'harshit') onChangeRole('partner');
    else if (mode === 'khushi') onChangeRole('khushi');
  };

  const handleJumpLocation = (locKey: HomeLocationKey, toast: string) => {
    setActiveLoc(locKey);
    setRoomMenuOpen(false);
    setToastText(toast);
    locationJumpRef.current?.(locKey);
  };

  const handleJoyPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerIdRef.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const handleJoyPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - joyOriginRef.current.x;
    const dy = e.clientY - joyOriginRef.current.y;
    const maxR = 32;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR ? maxR / dist : 1;
    const kx = dx * scale;
    const ky = dy * scale;
    setJoyKnob({ x: kx, y: ky });
    joystickVecRef.current = { x: kx / maxR, y: ky / maxR };
  };

  const handleJoyPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    joyPointerIdRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    joystickVecRef.current = { x: 0, y: 0 };
  };

  const currentRoomPreset = ROOM_PRESETS.find((r) => r.key === activeLoc) ?? ROOM_PRESETS[0];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0D182B] select-none">
      {/* Dedicated WebGL Mount */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Top Overlay Header (Clean & Compact) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2.5 p-3 sm:p-4">
        {/* Top-Left Title Bar */}
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#352C26] bg-[#14110F]/94 px-3 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.55)]">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-[#3F342D] bg-[#211B17] px-2.5 py-1.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#2E251F] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div className="pr-1">
            <p className="font-serif text-sm sm:text-base font-medium text-[#FAF6EE] leading-tight flex items-center gap-1.5">
              <Home className="h-3.5 w-3.5 text-[#F4B45A] shrink-0" aria-hidden="true" />
              <span>Our Villa</span>
            </p>
            <p className="text-[11px] text-[#CEBFB0] leading-tight max-w-[280px] sm:max-w-[380px] truncate">
              {toastText}
            </p>
          </div>
        </div>

        {/* Top-Right Single Room Selector Dropdown + Night/Dusk Toggle */}
        <div className="pointer-events-auto relative flex items-center gap-1.5 rounded-xl border border-[#352C26] bg-[#14110F]/94 p-1.5 text-xs text-[#E6DACD] shadow-[0_10px_28px_rgba(0,0,0,0.55)]">
          <button
            type="button"
            onClick={() => setRoomMenuOpen((prev) => !prev)}
            aria-expanded={roomMenuOpen}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-[#241D18] px-3 py-1.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#312720] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5 text-[#F4B45A] shrink-0" aria-hidden="true" />
            <span>{currentRoomPreset.label}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#CEBFB0] transition-transform ${roomMenuOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => {
              const next: CameraViewStyle = viewStyle === 'gta' ? 'dollhouse' : 'gta';
              setViewStyle(next);
              viewStyleTriggerRef.current?.(next);
            }}
            className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#3E332B] bg-[#1E1916] px-2.5 py-1.5 text-[#F4D9B4] hover:bg-[#2B231E] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eye className="h-3.5 w-3.5 text-[#F4B45A]" aria-hidden="true" />
            <span>{viewStyle === 'gta' ? 'TPS View' : 'Dollhouse'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = timeMode === 'night' ? 'dusk' : 'night';
              setTimeMode(next);
              timeModeTriggerRef.current?.(next);
            }}
            className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#3E332B] bg-[#1E1916] px-2.5 py-1.5 text-[#F4D9B4] hover:bg-[#2B231E] cursor-pointer whitespace-nowrap shrink-0"
          >
            {timeMode === 'night' ? (
              <Moon className="h-3.5 w-3.5 text-[#F4B45A]" aria-hidden="true" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-[#F4B45A]" aria-hidden="true" />
            )}
            <span>{timeMode === 'night' ? 'Night' : 'Dusk'}</span>
          </button>

          {roomMenuOpen && (
            <div className="absolute right-0 top-full mt-2 max-h-[70vh] w-64 overflow-y-auto rounded-xl border border-[#3B3029] bg-[#151210] p-2 shadow-[0_18px_48px_rgba(0,0,0,0.82)] z-30">
              {(['Outdoor', 'Ground Floor', 'Upper Floors'] as const).map((group) => (
                <div key={group} className="mb-1.5 last:mb-0">
                  <p className="px-2 py-1 text-[10px] font-medium text-[#A89888]">{group}</p>
                  <div className="flex flex-col gap-0.5">
                    {ROOM_PRESETS.filter((r) => r.group === group).map((room) => (
                      <button
                        key={room.key}
                        type="button"
                        onClick={() => handleJumpLocation(room.key, room.toast)}
                        className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer whitespace-nowrap ${
                          activeLoc === room.key
                            ? 'bg-[#D48C3B] text-[#1A120B] font-medium'
                            : 'text-[#EBE2D8] hover:bg-[#27201B]'
                        }`}
                      >
                        {room.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Nearby Interactive Spot Action (Sit + Sleep Together on Beds!) */}
      {nearbySpot && (nearbySpot.hasSleep || !(nearbySpot.kind === 'sit' && currentAction === 'sit')) && (
        <div className="fixed bottom-28 left-1/2 z-20 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2">
          {nearbySpot.hasSleep ? (
            <>
              {currentAction !== 'sit' && (
                <button
                  type="button"
                  onClick={() => interactionTriggerRef.current?.(nearbySpot, 'sit')}
                  className="inline-flex items-center gap-2 rounded-full border border-[#F4B45A]/65 bg-[#1B1410]/96 px-4 py-2 text-xs font-medium text-[#FFF4E0] shadow-[0_8px_24px_rgba(0,0,0,0.65)] hover:bg-[#2A2019] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{nearbySpot.label} — Sit</span>
                </button>
              )}
              {currentAction !== 'sleep' && (
                <button
                  type="button"
                  onClick={() => interactionTriggerRef.current?.(nearbySpot, 'sleep')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E88CA5]/70 bg-[#281622]/96 px-4 py-2 text-xs font-medium text-[#FFEAF1] shadow-[0_8px_24px_rgba(0,0,0,0.65)] hover:bg-[#3A2031] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Moon className="h-3.5 w-3.5 text-[#F49EB6]" aria-hidden="true" />
                  <span>{controlMode === 'together' ? 'Sleep Together' : 'Sleep on Bed'}</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => interactionTriggerRef.current?.(nearbySpot, 'sit')}
              className="inline-flex items-center gap-2 rounded-full border border-[#F4B45A]/65 bg-[#1B1410]/96 px-4 py-2 text-xs font-medium text-[#FFF4E0] shadow-[0_8px_24px_rgba(0,0,0,0.65)] hover:bg-[#2A2019] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{nearbySpot.label} — {nearbySpot.actionLabel}</span>
            </button>
          )}
        </div>
      )}

      {/* Touch Joystick (Mobile / Tablet) */}
      <div
        onPointerDown={handleJoyPointerDown}
        onPointerMove={handleJoyPointerMove}
        onPointerUp={handleJoyPointerUp}
        onPointerCancel={handleJoyPointerUp}
        className="fixed bottom-28 left-4 z-20 flex h-24 w-24 touch-none items-center justify-center rounded-full border border-[#F4B45A]/30 bg-[#14110F]/75 sm:hidden"
        aria-label="Move character joystick"
      >
        <div
          style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
          className="h-10 w-10 rounded-full bg-[#D48C3B] shadow-md"
        />
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="fixed bottom-4 left-1/2 z-20 w-[min(980px,96vw)] -translate-x-1/2 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setHudCollapsed((c) => !c)}
          className="mb-1.5 inline-flex items-center gap-1 rounded-lg border border-[#352C26] bg-[#14110F]/94 px-3 py-1 text-[11px] text-[#C8C0CC] hover:text-[#FAF6EE] cursor-pointer"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Home Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="w-full rounded-xl border border-[#352C26] bg-[#14110F]/94 px-3 py-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.68)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] text-[#B8AAA0] mr-1">
                  <Users className="h-3.5 w-3.5 text-[#F4B45A]" aria-hidden="true" />
                  <span>Control</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('together')}
                  className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    controlMode === 'together'
                      ? 'bg-[#D48C3B] text-[#1A120B]'
                      : 'bg-[#211C18] text-[#DED4C8] hover:bg-[#2E2722]'
                  }`}
                >
                  Together
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('harshit')}
                  className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    controlMode === 'harshit'
                      ? 'bg-[#D48C3B] text-[#1A120B]'
                      : 'bg-[#211C18] text-[#DED4C8] hover:bg-[#2E2722]'
                  }`}
                >
                  Harshit
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('khushi')}
                  className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    controlMode === 'khushi'
                      ? 'bg-[#D48C3B] text-[#1A120B]'
                      : 'bg-[#211C18] text-[#DED4C8] hover:bg-[#2E2722]'
                  }`}
                >
                  Khushi
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {controlMode === 'together' && (
                  <>
                    {(
                      [
                        ['hug', 'Hug'],
                        ['kiss', 'Kiss'],
                        ['flower', 'Rose'],
                        ['carry', 'Carry'],
                        ['selfie', 'Selfie'],
                        ['dance', 'Dance'],
                      ] as const
                    ).map(([actKey, label]) => (
                      <button
                        key={actKey}
                        type="button"
                        onClick={() => actionTriggerRef.current?.(actKey)}
                        className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          currentAction === actKey
                            ? 'bg-[#C85A7C] text-white'
                            : 'bg-[#211C18] text-[#EBE2D8] hover:bg-[#2F2722]'
                        }`}
                      >
                        {actKey === 'hug' || actKey === 'kiss' ? (
                          <Heart className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-3 w-3 text-[#F4B45A]" aria-hidden="true" />
                        )}
                        <span>{label}</span>
                      </button>
                    ))}
                  </>
                )}

                {currentAction !== 'idle' && currentAction !== 'walk' && (
                  <button
                    type="button"
                    onClick={() => actionTriggerRef.current?.('idle')}
                    className="min-h-[34px] rounded-lg border border-[#473B33] bg-[#26201C] px-2.5 py-1 text-xs text-[#F2E6D8] hover:bg-[#332B25] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Stand / Reset
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMusicOn((m) => !m)}
                  aria-label={musicOn ? 'Mute sound chimes' : 'Enable sound chimes'}
                  className="min-h-[34px] inline-flex items-center justify-center rounded-lg border border-[#3B312B] bg-[#1E1916] px-2.5 py-1 text-[#F4D9B4] hover:bg-[#2C241E] cursor-pointer"
                >
                  {musicOn ? (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-[#9B8D82]" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
