import * as THREE from 'three';
import { createRadialSoftTexture } from './parkTextures';

export type HomeFloorId = 'ground' | 'second' | 'rooftop';
export type HomeCutawayMode = 'full' | 'ground_inside' | 'second_inside';
export type HomeInteractionKind =
  | 'sit'
  | 'tv'
  | 'vanity'
  | 'coffee'
  | 'guitar'
  | 'cinema'
  | 'doorbell'
  | 'wish'
  | 'view';

export interface HomeSeatPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface HomeSpot {
  id: string;
  label: string;
  prompt: string;
  actionLabel: string;
  kind: HomeInteractionKind;
  x: number;
  y: number;
  z: number;
  floor: HomeFloorId;
  seatA?: HomeSeatPose;
  seatB?: HomeSeatPose;
  hasSleep?: boolean;
  sleepA?: HomeSeatPose;
  sleepB?: HomeSeatPose;
  exitPose?: HomeSeatPose;
}

export interface RectStairInfo {
  f1MinX: number;
  f1MaxX: number;
  f2MinX: number;
  f2MaxX: number;
  startZ: number;
  landingZ: number;
  backZ: number;
  gfY: number;
  gfMidY: number;
  sfY: number;
  sfMidY: number;
  rfY: number;
}

export type HomeStairHalf = 'none' | 'lower' | 'upper';

export interface HomeWorld {
  shadowTex: THREE.Texture;
  spots: HomeSpot[];
  stair: RectStairInfo;
  groundHeightAt: (x: number, z: number, floor: HomeFloorId, stairHalf?: HomeStairHalf) => number;
  resolveObstacles: (
    x: number,
    z: number,
    floor: HomeFloorId,
    stairHalf?: HomeStairHalf,
  ) => { x: number; z: number };
  isInsideHouse: (x: number, z: number) => boolean;
  clipCameraPosition: (
    pivotX: number,
    pivotY: number,
    pivotZ: number,
    camX: number,
    camY: number,
    camZ: number,
    floor: HomeFloorId,
    cutawayMode: HomeCutawayMode,
  ) => { x: number; y: number; z: number; clipped: boolean };
  setCutawayMode: (mode: HomeCutawayMode) => void;
  setTimeMode: (mode: 'night' | 'dusk') => void;
  triggerInteraction: (kind: HomeInteractionKind) => string;
  update: (delta: number, elapsed: number) => void;
}

// Photo-matched spacious Villa proportions:
// Ground Floor: y = 0.34 | 2nd Floor: y = 4.50 | Rooftop: y = 8.45
export const RECT_STAIR: RectStairInfo = {
  f1MinX: -2.65,
  f1MaxX: -1.18,
  f2MinX: -1.08,
  f2MaxX: 0.39,
  startZ: -3.8,
  landingZ: -6.8,
  backZ: -8.4,
  gfY: 0.34,
  gfMidY: 2.42,
  sfY: 4.5,
  sfMidY: 6.475,
  rfY: 8.45,
};

export const HOME_SPOTS: HomeSpot[] = [
  // Ground Floor - Left Wing
  {
    id: 'living_sofa',
    label: 'Living Room Sofa',
    prompt: 'Sit together on our Living Room sofa',
    actionLabel: 'Sit on Sofa',
    kind: 'sit',
    x: -6.6,
    y: 0.34,
    z: -1.45,
    floor: 'ground',
    seatA: { x: -6.95, y: 0.38, z: -2.18, rotY: 0 },
    seatB: { x: -6.25, y: 0.38, z: -2.18, rotY: 0 },
    exitPose: { x: -4.75, y: 0.34, z: -1.8, rotY: -Math.PI * 0.5 },
  },
  {
    id: 'living_tv',
    label: 'Living Room TV',
    prompt: 'Switch Living Room Smart TV scene',
    actionLabel: 'Switch TV Scene',
    kind: 'tv',
    x: -8.6,
    y: 0.34,
    z: -1.4,
    floor: 'ground',
  },
  {
    id: 'khushi_bed',
    label: "Khushi's Canopy Bed",
    prompt: "Cuddled up together on Khushi's blush bed",
    actionLabel: 'Sit on Bed',
    kind: 'sit',
    x: -6.7,
    y: 0.34,
    z: -6.4,
    floor: 'ground',
    seatA: { x: -7.05, y: 0.48, z: -6.35, rotY: 0 },
    seatB: { x: -6.35, y: 0.48, z: -6.35, rotY: 0 },
    hasSleep: true,
    sleepA: { x: -7.02, y: 0.81, z: -6.85, rotY: 0 },
    sleepB: { x: -6.38, y: 0.81, z: -6.85, rotY: 0 },
    exitPose: { x: -4.95, y: 0.34, z: -6.9, rotY: Math.PI },
  },
  {
    id: 'khushi_vanity',
    label: "Khushi's Vanity Mirror",
    prompt: 'Toggle warm mirror lights',
    actionLabel: 'Toggle Lights',
    kind: 'vanity',
    x: -8.8,
    y: 0.34,
    z: -7.2,
    floor: 'ground',
  },
  {
    id: 'kitchen_bar',
    label: 'Kitchen Coffee Bar',
    prompt: 'Brew fresh warm coffee together',
    actionLabel: 'Brew Coffee',
    kind: 'coffee',
    x: -6.5,
    y: 0.34,
    z: -11.4,
    floor: 'ground',
  },

  // Ground Floor - Right Wing
  {
    id: 'dining_table',
    label: 'Candlelight Dining Table',
    prompt: 'Sit across the candlelit dining table',
    actionLabel: 'Sit for Dinner',
    kind: 'sit',
    x: 6.6,
    y: 0.34,
    z: -1.5,
    floor: 'ground',
    seatA: { x: 5.75, y: 0.38, z: -1.5, rotY: Math.PI * 0.5 },
    seatB: { x: 7.45, y: 0.38, z: -1.5, rotY: -Math.PI * 0.5 },
    exitPose: { x: 4.85, y: 0.34, z: -1.5, rotY: Math.PI * 0.5 },
  },
  {
    id: 'harshit_bed',
    label: "Harshit's Suite Bed",
    prompt: "Cuddled up together in Harshit's suite",
    actionLabel: 'Sit on Bed',
    kind: 'sit',
    x: 6.7,
    y: 0.34,
    z: -6.4,
    floor: 'ground',
    seatA: { x: 6.35, y: 0.48, z: -6.35, rotY: 0 },
    seatB: { x: 7.05, y: 0.48, z: -6.35, rotY: 0 },
    hasSleep: true,
    sleepA: { x: 6.38, y: 0.81, z: -6.85, rotY: 0 },
    sleepB: { x: 7.02, y: 0.81, z: -6.85, rotY: 0 },
    exitPose: { x: 4.95, y: 0.34, z: -6.9, rotY: Math.PI },
  },
  {
    id: 'harshit_guitar',
    label: "Harshit's Acoustic Guitar",
    prompt: 'Strum an acoustic chord together',
    actionLabel: 'Play Guitar',
    kind: 'guitar',
    x: 4.65,
    y: 0.34,
    z: -8.9,
    floor: 'ground',
  },
  {
    id: 'theater_lounge',
    label: 'Home Cinema Recliner',
    prompt: 'Cuddle on the theater sofa for movie night',
    actionLabel: 'Sit for Movie',
    kind: 'sit',
    x: 6.6,
    y: 0.34,
    z: -12.0,
    floor: 'ground',
    seatA: { x: 6.22, y: 0.38, z: -12.05, rotY: Math.PI },
    seatB: { x: 6.98, y: 0.38, z: -12.05, rotY: Math.PI },
    exitPose: { x: 4.8, y: 0.34, z: -12.3, rotY: Math.PI },
  },
  {
    id: 'cinema_screen',
    label: 'Home Cinema Screen',
    prompt: 'Switch movie projection on the theater screen',
    actionLabel: 'Play / Next',
    kind: 'cinema',
    x: 6.6,
    y: 0.34,
    z: -13.9,
    floor: 'ground',
  },

  // Outdoor & Portico
  {
    id: 'front_doorbell',
    label: 'Front Portico Entrance',
    prompt: 'Ring our home welcome bell',
    actionLabel: 'Ring Bell',
    kind: 'doorbell',
    x: 0.0,
    y: 0.34,
    z: 2.3,
    floor: 'ground',
  },
  {
    id: 'portico_bench',
    label: 'Portico Lounge Chairs',
    prompt: 'Sit side-by-side on the front portico',
    actionLabel: 'Sit Outside',
    kind: 'sit',
    x: 0.0,
    y: 0.34,
    z: 2.8,
    floor: 'ground',
    seatA: { x: -1.78, y: 0.36, z: 2.72, rotY: 0 },
    seatB: { x: 1.78, y: 0.36, z: 2.72, rotY: 0 },
    exitPose: { x: 0.0, y: 0.34, z: 2.9, rotY: 0 },
  },
  {
    id: 'back_veranda_chairs',
    label: 'Back Garden Veranda',
    prompt: 'Relax together facing the back lawn',
    actionLabel: 'Sit & Relax',
    kind: 'sit',
    x: 5.5,
    y: 0.34,
    z: -16.0,
    floor: 'ground',
    seatA: { x: 5.05, y: 0.36, z: -16.0, rotY: Math.PI },
    seatB: { x: 5.95, y: 0.36, z: -16.0, rotY: Math.PI },
    exitPose: { x: 3.9, y: 0.34, z: -16.0, rotY: Math.PI },
  },

  // 2nd Floor
  {
    id: 'second_master_bed',
    label: 'Upper Master Bed',
    prompt: 'Rest together in the upstairs master suite',
    actionLabel: 'Sit on Bed',
    kind: 'sit',
    x: -6.6,
    y: 4.5,
    z: -2.5,
    floor: 'second',
    seatA: { x: -6.95, y: 4.65, z: -1.6, rotY: 0 },
    seatB: { x: -6.25, y: 4.65, z: -1.6, rotY: 0 },
    hasSleep: true,
    sleepA: { x: -6.92, y: 4.99, z: -2.15, rotY: 0 },
    sleepB: { x: -6.28, y: 4.99, z: -2.15, rotY: 0 },
    exitPose: { x: -4.85, y: 4.5, z: -2.2, rotY: Math.PI },
  },
  {
    id: 'second_library_sofa',
    label: 'Upstairs Reading Nook',
    prompt: 'Sit together in the quiet upstairs library',
    actionLabel: 'Sit & Read',
    kind: 'sit',
    x: -6.6,
    y: 4.5,
    z: -11.3,
    floor: 'second',
    seatA: { x: -6.95, y: 4.54, z: -11.3, rotY: 0 },
    seatB: { x: -6.25, y: 4.54, z: -11.3, rotY: 0 },
    exitPose: { x: -4.9, y: 4.5, z: -11.3, rotY: 0 },
  },
  {
    id: 'second_star_lounge',
    label: 'Upper Sunset Lounge',
    prompt: 'Relax in the upstairs corner lounge',
    actionLabel: 'Sit Together',
    kind: 'sit',
    x: 6.6,
    y: 4.5,
    z: -2.8,
    floor: 'second',
    seatA: { x: 6.25, y: 4.54, z: -2.8, rotY: 0 },
    seatB: { x: 6.95, y: 4.54, z: -2.8, rotY: 0 },
    exitPose: { x: 4.9, y: 4.5, z: -2.4, rotY: 0 },
  },
  {
    id: 'second_front_balcony',
    label: 'Front Balcony View',
    prompt: 'Stand by the 2nd floor glass balustrade',
    actionLabel: 'Admire Courtyard',
    kind: 'view',
    x: 0.0,
    y: 4.5,
    z: 2.35,
    floor: 'second',
  },

  // Rooftop Terrace
  {
    id: 'rooftop_swing',
    label: 'Rooftop Stargazing Sofa',
    prompt: 'Cuddle under the night sky & fairy garden',
    actionLabel: 'Sit & Stargaze',
    kind: 'sit',
    x: 0.0,
    y: 8.45,
    z: -11.6,
    floor: 'rooftop',
    seatA: { x: -0.36, y: 8.49, z: -11.55, rotY: Math.PI },
    seatB: { x: 0.36, y: 8.49, z: -11.55, rotY: Math.PI },
    exitPose: { x: 1.8, y: 8.45, z: -11.5, rotY: Math.PI },
  },
  {
    id: 'rooftop_lantern',
    label: 'Terrace Wishing Lantern',
    prompt: 'Make a wish together under the stars',
    actionLabel: 'Make a Wish',
    kind: 'wish',
    x: 0.0,
    y: 8.45,
    z: -12.95,
    floor: 'rooftop',
  },
];

// ---------- Procedural Photorealistic Materials & Textures ----------

function finalizeTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repX = 1,
  repY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.needsUpdate = true;
  return tex;
}

function createStackedSandstoneTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    // Deep mortar crevices
    cCtx.fillStyle = '#473c30';
    cCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(0, 0, w, h);

    // Warm honey-beige, sandstone-taupe, mocha, cream stone palette matching Photos 1-4
    const palette = [
      [194, 173, 145],
      [172, 149, 121],
      [212, 193, 166],
      [148, 127, 102],
      [184, 162, 134],
      [162, 140, 114],
    ];

    const rows = 20;
    const rowH = h / rows;
    let seed = 17;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let r = 0; r < rows; r++) {
      let x = -((r % 3) * 32 + Math.floor(rand() * 24));
      const y = r * rowH;
      while (x < w) {
        const bw = 54 + Math.floor(rand() * 72);
        const col = palette[Math.floor(rand() * palette.length)];
        const delta = Math.floor((rand() - 0.5) * 18);
        const rr = Math.min(255, Math.max(40, col[0] + delta));
        const gg = Math.min(255, Math.max(40, col[1] + delta));
        const bb = Math.min(255, Math.max(40, col[2] + delta));

        const grad = cCtx.createLinearGradient(x, y + 1, x, y + rowH - 1);
        grad.addColorStop(0, `rgb(${Math.min(255, rr + 16)}, ${Math.min(255, gg + 14)}, ${Math.min(255, bb + 10)})`);
        grad.addColorStop(0.55, `rgb(${rr}, ${gg}, ${bb})`);
        grad.addColorStop(1, `rgb(${Math.max(20, rr - 22)}, ${Math.max(20, gg - 20)}, ${Math.max(20, bb - 18)})`);

        cCtx.fillStyle = grad;
        cCtx.fillRect(x + 1.5, y + 1.5, bw - 3, rowH - 3);

        // Micro rough grain
        for (let g = 0; g < 6; g++) {
          const gx = x + 3 + rand() * Math.max(4, bw - 8);
          const gy = y + 3 + rand() * Math.max(2, rowH - 6);
          cCtx.fillStyle = g % 2 === 0 ? 'rgba(255,248,232,0.16)' : 'rgba(42,32,22,0.22)';
          cCtx.fillRect(gx, gy, 4 + rand() * 8, 2);
        }

        const heightVal = 135 + Math.floor(rand() * 105);
        bCtx.fillStyle = `rgb(${heightVal}, ${heightVal}, ${heightVal})`;
        bCtx.fillRect(x + 2, y + 2, bw - 4, rowH - 4);

        x += bw;
      }
    }
  }

  return {
    map: finalizeTex(colorCanvas, anisotropy, 2, 2, true),
    bumpMap: finalizeTex(bumpCanvas, anisotropy, 2, 2, false),
  };
}

function createMarbleColumnTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#9c948b');
    grad.addColorStop(0.3, '#cfc8be');
    grad.addColorStop(0.6, '#b5ada3');
    grad.addColorStop(1, '#8c847b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    ctx.strokeStyle = 'rgba(255, 250, 240, 0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      let sx = (i * 47) % 256;
      ctx.moveTo(sx, 0);
      for (let y = 32; y <= 512; y += 48) {
        sx += Math.sin(y * 0.04 + i) * 14;
        ctx.lineTo(sx, y);
      }
      ctx.stroke();
    }
  }
  return finalizeTex(c, anisotropy, 1, 1, true);
}

function createDrivewayPaverTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4e453b';
    ctx.fillRect(0, 0, 512, 512);

    const cols = 8;
    const rows = 8;
    const w = 512 / cols;
    const h = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const shade = 122 + ((r * 19 + col * 31) % 26);
        ctx.fillStyle = `rgb(${shade + 12}, ${shade}, ${shade - 14})`;
        ctx.fillRect(col * w + 2, r * h + 2, w - 4, h - 4);
        ctx.fillStyle = 'rgba(255, 240, 215, 0.14)';
        ctx.fillRect(col * w + 4, r * h + 3, w - 8, 3);
      }
    }
  }
  return finalizeTex(c, anisotropy, 10, 8, true);
}

function createMarbleFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dfd4c4';
    ctx.fillRect(0, 0, 512, 512);

    const step = 128;
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const v = (r + col) % 2 === 0 ? 236 : 226;
        ctx.fillStyle = `rgb(${v}, ${v - 10}, ${v - 24})`;
        ctx.fillRect(col * step + 1, r * step + 1, step - 2, step - 2);
      }
    }
    ctx.strokeStyle = 'rgba(180, 160, 134, 0.42)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  return finalizeTex(c, anisotropy, 6, 6, true);
}

function createCurtainGlowTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#ffd48c');
    bg.addColorStop(0.5, '#f2b866');
    bg.addColorStop(1, '#c9853b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 512);

    // Soft vertical sheer drapery folds like the glowing windows in Photos 1-4
    for (let x = 0; x < 256; x += 22) {
      const f = ctx.createLinearGradient(x, 0, x + 22, 0);
      f.addColorStop(0, 'rgba(92, 54, 24, 0.36)');
      f.addColorStop(0.5, 'rgba(255, 244, 210, 0.34)');
      f.addColorStop(1, 'rgba(92, 54, 24, 0.34)');
      ctx.fillStyle = f;
      ctx.fillRect(x, 0, 22, 512);
    }
  }
  return finalizeTex(c, anisotropy, 1, 1, true);
}

function createLightWashConeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 16, 4, 64, 110, 128);
    grad.addColorStop(0, 'rgba(255, 222, 160, 0.92)');
    grad.addColorStop(0.35, 'rgba(255, 198, 116, 0.42)');
    grad.addColorStop(1, 'rgba(255, 175, 85, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSaffronFlagTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 192);
    const g = ctx.createLinearGradient(0, 0, 256, 96);
    g.addColorStop(0, '#c84214');
    g.addColorStop(1, '#e86e1c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(246, 82);
    ctx.lineTo(156, 102);
    ctx.lineTo(234, 168);
    ctx.lineTo(0, 176);
    ctx.closePath();
    ctx.fill();

    // Subtle warm emblem mark in center
    ctx.fillStyle = 'rgba(255, 218, 118, 0.8)';
    ctx.beginPath();
    ctx.arc(72, 94, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

interface WallBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function buildHomeWorld(scene: THREE.Scene, maxAnisotropy = 4): HomeWorld {
  const shadowTex = createRadialSoftTexture('rgba(0, 0, 0, 0.6)', 'rgba(0, 0, 0, 0)');

  // Separate scene groups for crisp Dollhouse Cutaway viewing
  const upperCutawayGroup = new THREE.Group();
  const roofCutawayGroup = new THREE.Group();
  scene.add(upperCutawayGroup);
  scene.add(roofCutawayGroup);

  // ---------- 1. Deep Twilight Atmosphere + Starry Sky + Lighting ----------
  const nightSkyColor = new THREE.Color(0x0d182b);
  const duskSkyColor = new THREE.Color(0x282138);
  scene.background = nightSkyColor.clone();
  scene.fog = new THREE.FogExp2(0x0d182b, 0.0085);

  // Subtle starfield dome
  const starGeo = new THREE.BufferGeometry();
  const starPositions: number[] = [];
  for (let i = 0; i < 420; i++) {
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const phi = (0.08 + ((i * 73) % 100) / 115) * Math.PI * 0.45;
    const rad = 78;
    starPositions.push(
      rad * Math.cos(phi) * Math.cos(theta),
      rad * Math.sin(phi) + 8,
      rad * Math.cos(phi) * Math.sin(theta),
    );
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffeacc, size: 0.34, transparent: true, opacity: 0.85 });
  const starPoints = new THREE.Points(starGeo, starMat);
  scene.add(starPoints);

  const hemiLight = new THREE.HemisphereLight(0x4b6a9a, 0x261e16, 0.65);
  scene.add(hemiLight);

  const moonKeyLight = new THREE.DirectionalLight(0xcfe0ff, 0.72);
  moonKeyLight.position.set(18, 28, 24);
  moonKeyLight.castShadow = true;
  moonKeyLight.shadow.mapSize.set(2048, 2048);
  moonKeyLight.shadow.camera.left = -26;
  moonKeyLight.shadow.camera.right = 26;
  moonKeyLight.shadow.camera.top = 26;
  moonKeyLight.shadow.camera.bottom = -26;
  moonKeyLight.shadow.camera.near = 4;
  moonKeyLight.shadow.camera.far = 78;
  moonKeyLight.shadow.bias = -0.0004;
  moonKeyLight.shadow.normalBias = 0.025;
  scene.add(moonKeyLight);

  const warmBounceLight = new THREE.DirectionalLight(0xffb86b, 0.46);
  warmBounceLight.position.set(-14, 12, 22);
  scene.add(warmBounceLight);

  // Key warm lights inside & outside the villa (kept disciplined for crisp frame rate)
  const frontPorticoLight = new THREE.PointLight(0xffbd6b, 8.5, 16, 1.5);
  frontPorticoLight.position.set(0, 3.65, 2.5);
  scene.add(frontPorticoLight);

  const upperBayLight = new THREE.PointLight(0xffbd6b, 6.2, 13, 1.5);
  upperBayLight.position.set(0, 7.6, 2.5);
  upperCutawayGroup.add(upperBayLight);

  const lobbyChandelierLight = new THREE.PointLight(0xffcf87, 10.5, 18, 1.3);
  lobbyChandelierLight.position.set(0, 3.8, -1.8);
  scene.add(lobbyChandelierLight);

  const leftWingGfLight = new THREE.PointLight(0xffcb84, 7.8, 16, 1.4);
  leftWingGfLight.position.set(-6.6, 3.6, -5.8);
  scene.add(leftWingGfLight);

  const rightWingGfLight = new THREE.PointLight(0xffcb84, 7.8, 16, 1.4);
  rightWingGfLight.position.set(6.6, 3.6, -5.8);
  scene.add(rightWingGfLight);

  const rearVerandaLight = new THREE.PointLight(0xffbf72, 8.0, 15, 1.5);
  rearVerandaLight.position.set(0, 3.6, -15.8);
  scene.add(rearVerandaLight);

  const upperInteriorLight = new THREE.PointLight(0xffce88, 7.5, 18, 1.4);
  upperInteriorLight.position.set(0, 7.5, -5.2);
  upperCutawayGroup.add(upperInteriorLight);

  const roofTerraceLight = new THREE.PointLight(0xffc97e, 5.5, 15, 1.5);
  roofTerraceLight.position.set(0, 10.8, -10.5);
  roofCutawayGroup.add(roofTerraceLight);

  // ---------- 2. Signature Architectural Materials ----------
  const sandstoneTex = createStackedSandstoneTextures(maxAnisotropy);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: sandstoneTex.map,
    bumpMap: sandstoneTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.86,
    metalness: 0.04,
  });

  const stuccoMat = new THREE.MeshStandardMaterial({
    color: 0xeee5d8,
    roughness: 0.78,
    metalness: 0.02,
  });

  const interiorWallMat = new THREE.MeshStandardMaterial({
    color: 0xf4ecdf,
    roughness: 0.76,
    metalness: 0.02,
  });

  const fasciaMat = new THREE.MeshStandardMaterial({
    color: 0x262426,
    roughness: 0.52,
    metalness: 0.24,
  });

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x222021,
    roughness: 0.68,
    metalness: 0.14,
  });

  const marbleColumnMat = new THREE.MeshStandardMaterial({
    map: createMarbleColumnTexture(maxAnisotropy),
    roughness: 0.26,
    metalness: 0.08,
  });

  const teakMat = new THREE.MeshStandardMaterial({
    color: 0x5c3018,
    roughness: 0.42,
    metalness: 0.08,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x452717,
    roughness: 0.44,
    metalness: 0.08,
  });

  const soffitWoodMat = new THREE.MeshStandardMaterial({
    color: 0x7c431e,
    roughness: 0.48,
    metalness: 0.06,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x3b3d42,
    roughness: 0.28,
    metalness: 0.82,
  });

  const glassBalconyMat = new THREE.MeshPhysicalMaterial({
    color: 0xaad4e8,
    transparent: true,
    opacity: 0.32,
    roughness: 0.1,
    metalness: 0.08,
    reflectivity: 0.85,
    depthWrite: false,
  });

  const curtainGlowTex = createCurtainGlowTexture(maxAnisotropy);
  const windowGlowMat = new THREE.MeshStandardMaterial({
    map: curtainGlowTex,
    color: 0xffe4b3,
    emissive: new THREE.Color(0xffb454),
    emissiveMap: curtainGlowTex,
    emissiveIntensity: 1.05,
    roughness: 0.28,
    metalness: 0.05,
  });

  const ledDownlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff4dd,
    emissive: new THREE.Color(0xffcf82),
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const washConeTex = createLightWashConeTexture();
  const lightWashMat = new THREE.MeshBasicMaterial({
    map: washConeTex,
    color: 0xffd088,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const interiorMarbleTex = createMarbleFloorTexture(maxAnisotropy);
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0x8f4e32, roughness: 0.78 });
  const ceramicWhiteMat = new THREE.MeshStandardMaterial({ color: 0xebe6dd, roughness: 0.36 });
  const foliageGreens = [0x295a22, 0x366d2d, 0x20481a, 0x457c38];

  // ---------- 3. Modular Architectural Helper Builders ----------

  // 2-Way Up/Down Architectural Wall Sconce (Signature glowing golden wash on stone columns/piers!)
  const addWallSconce = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    washWidth = 0.72,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.12), fasciaMat);
    g.add(body);

    const topLens = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.08), ledDownlightMat);
    topLens.rotation.x = -Math.PI * 0.5;
    topLens.position.set(0, 0.145, 0.01);
    const botLens = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.08), ledDownlightMat);
    botLens.rotation.x = Math.PI * 0.5;
    botLens.position.set(0, -0.145, 0.01);
    g.add(topLens, botLens);

    // Subtle soft upward & downward golden light wash planes against the stone wall
    const washUp = new THREE.Mesh(new THREE.PlaneGeometry(washWidth, 1.35), lightWashMat);
    washUp.position.set(0, 0.76, -0.02);
    washUp.rotation.z = Math.PI;
    const washDown = new THREE.Mesh(new THREE.PlaneGeometry(washWidth, 1.45), lightWashMat);
    washDown.position.set(0, -0.82, -0.02);
    g.add(washUp, washDown);

    parent.add(g);
  };

  // Recessed Soffit LED Puck Light
  const addCeilingDownlight = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12), ledDownlightMat);
    puck.position.set(x, y, z);
    parent.add(puck);
  };

  // Tall Teakwood Window (vertical panes + horizontal bars + steel grilles + curtain glow)
  const addTeakWindow = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    panes = 1,
    rotY = 0,
    withChajja = false,
  ) => {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), windowGlowMat);
    glass.position.z = -0.01;
    grp.add(glass);

    const ft = 0.085;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, ft, 0.14), teakMat);
    topBar.position.y = h * 0.5 - ft * 0.5;
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(w, ft, 0.14), teakMat);
    botBar.position.y = -h * 0.5 + ft * 0.5;
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(ft, h, 0.14), teakMat);
    leftBar.position.x = -w * 0.5 + ft * 0.5;
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(ft, h, 0.14), teakMat);
    rightBar.position.x = w * 0.5 - ft * 0.5;
    grp.add(topBar, botBar, leftBar, rightBar);

    for (let i = 1; i < panes; i++) {
      const mx = -w * 0.5 + (w / panes) * i;
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.065, h - 0.1, 0.12), teakMat);
      mullion.position.x = mx;
      grp.add(mullion);
    }

    const transom = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.06, 0.12), teakMat);
    transom.position.y = 0.08;
    grp.add(transom);

    const grilleBars = Math.max(2, panes * 2);
    for (let g = 1; g < grilleBars; g++) {
      const gx = -w * 0.5 + (w / grilleBars) * g;
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.018, h - 0.12, 0.03), steelMat);
      rod.position.set(gx, 0, 0.025);
      grp.add(rod);
    }

    if (withChajja) {
      const hood = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.12, 0.52), stuccoMat);
      hood.position.set(0, h * 0.5 + 0.08, 0.22);
      grp.add(hood);
    }

    parent.add(grp);
  };

  // Open Walkable Teak Glass Balcony/Patio Door
  const addOpenTeakDoorway = (
    parent: THREE.Object3D,
    x: number,
    baseY: number,
    z: number,
    w: number,
    h: number,
    rotY = 0,
    swingAngle = -1.18,
  ) => {
    const grp = new THREE.Group();
    grp.position.set(x, baseY, z);
    grp.rotation.y = rotY;

    const topF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.13, 0.24), teakMat);
    topF.position.y = h - 0.065;
    const leftF = new THREE.Mesh(new THREE.BoxGeometry(0.11, h, 0.24), teakMat);
    leftF.position.set(-w * 0.5 - 0.04, h * 0.5, 0);
    const rightF = new THREE.Mesh(new THREE.BoxGeometry(0.11, h, 0.24), teakMat);
    rightF.position.set(w * 0.5 + 0.04, h * 0.5, 0);
    grp.add(topF, leftF, rightF);

    const pivot = new THREE.Group();
    pivot.position.set(-w * 0.5, h * 0.5, -0.05);
    pivot.rotation.y = swingAngle;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h - 0.12, 0.07), teakMat);
    leaf.position.x = w * 0.46;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.66, 0.085), windowGlowMat);
    glass.position.set(w * 0.46, 0.14, 0);
    pivot.add(leaf, glass);
    grp.add(pivot);

    parent.add(grp);
  };

  // Arched-Corner Stacked Sandstone Portico Spandrel (Signature Photo Detail!)
  const addPorticoArchedSpandrel = (
    parent: THREE.Object3D,
    centerX: number,
    topY: number,
    z: number,
    spanWidth = 4.9,
    depth = 0.46,
  ) => {
    const shape = new THREE.Shape();
    const hw = spanWidth * 0.5;
    const innerHW = hw - 0.48;
    const dropH = 1.05;
    const r = 0.46;

    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, -dropH);
    shape.lineTo(innerHW + 0.15, -dropH);
    shape.quadraticCurveTo(innerHW, -dropH + r * 0.9, innerHW - r, -dropH + r);
    shape.lineTo(-innerHW + r, -dropH + r);
    shape.quadraticCurveTo(-innerHW, -dropH + r * 0.9, -innerHW - 0.15, -dropH);
    shape.lineTo(-hw, -dropH);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
    });
    geo.translate(0, 0, -depth * 0.5);
    const mesh = new THREE.Mesh(geo, stoneMat);
    mesh.position.set(centerX, topY, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  };

  // Cylindrical Marble Column with Square Stone Plinth Base & Capital
  const addMarbleColumn = (
    parent: THREE.Object3D,
    x: number,
    baseY: number,
    z: number,
    height: number,
  ) => {
    const colGroup = new THREE.Group();
    colGroup.position.set(x, baseY, z);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.46), stoneMat);
    base.position.y = 0.11;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.46), stoneMat);
    cap.position.y = height - 0.1;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, height - 0.36, 18),
      marbleColumnMat,
    );
    shaft.position.y = height * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    colGroup.add(base, shaft, cap);
    parent.add(colGroup);
  };

  // Tempered Glass Balcony Balustrade
  const addGlassRailing = (
    parent: THREE.Object3D,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    baseY: number,
    height = 0.96,
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const rail = new THREE.Group();
    rail.position.set((x1 + x2) * 0.5, baseY, (z1 + z2) * 0.5);
    rail.rotation.y = angle - Math.PI * 0.5;

    const glass = new THREE.Mesh(new THREE.BoxGeometry(len, height - 0.08, 0.04), glassBalconyMat);
    glass.position.y = (height - 0.08) * 0.5 + 0.04;
    glass.renderOrder = 4;
    rail.add(glass);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.045, 0.055), steelMat);
    topRail.position.y = height;
    rail.add(topRail);

    const posts = Math.max(2, Math.round(len / 1.8) + 1);
    for (let i = 0; i < posts; i++) {
      const px = -len * 0.5 + (len / (posts - 1)) * i;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, height, 0.045), steelMat);
      post.position.set(px, height * 0.5, 0);
      rail.add(post);
    }
    parent.add(rail);
  };

  // Ornamental Bonsai / Topiary Pot (Signature Front Courtyard & Back Veranda feature!)
  const addBonsaiPot = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    scale = 1.0,
    whiteCeramic = false,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.21, 0.34, 14),
      whiteCeramic ? ceramicWhiteMat : terracottaMat,
    );
    pot.position.y = 0.17;
    g.add(pot);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.07, 0.42, 7),
      new THREE.MeshStandardMaterial({ color: 0x3b291d, roughness: 0.9 }),
    );
    trunk.position.y = 0.48;
    trunk.rotation.z = 0.12;
    g.add(trunk);

    const puffs: Array<[number, number, number, number]> = [
      [0, 0.82, 0, 0.34],
      [-0.22, 0.7, 0.1, 0.25],
      [0.24, 0.73, -0.08, 0.27],
    ];
    for (let i = 0; i < puffs.length; i++) {
      const [px, py, pz, r] = puffs[i];
      const f = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        new THREE.MeshStandardMaterial({ color: foliageGreens[i % foliageGreens.length], roughness: 0.84 }),
      );
      f.position.set(px, py, pz);
      f.scale.set(1.24, 0.76, 1.15);
      g.add(f);
    }
    parent.add(g);
  };

  // Patio Wicker Chair
  const addPatioChair = (parent: THREE.Object3D, x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const weaveMat = new THREE.MeshStandardMaterial({ color: 0xcab8a2, roughness: 0.72 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.52), weaveMat);
    seat.position.y = 0.42;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.08), weaveMat);
    back.position.set(0, 0.66, -0.22);
    back.rotation.x = -0.14;
    const legGeo = new THREE.CylinderGeometry(0.022, 0.018, 0.42, 6);
    for (const [lx, lz] of [
      [-0.21, -0.2],
      [0.21, -0.2],
      [-0.21, 0.2],
      [0.21, 0.2],
    ]) {
      const leg = new THREE.Mesh(legGeo, steelMat);
      leg.position.set(lx, 0.21, lz);
      g.add(leg);
    }
    g.add(seat, back);
    parent.add(g);
  };

  // Wall Split-AC Condenser Box (Photo 4 side/rear detail!)
  const addAcCondenser = (parent: THREE.Object3D, x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.54, 0.32), ceramicWhiteMat);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 14), fasciaMat);
    fan.rotation.x = Math.PI * 0.5;
    fan.position.set(-0.14, 0, 0.155);
    g.add(box, fan);
    parent.add(g);
  };

  // Ceramic Pedestal Wash Basin (Photo 4 back veranda detail!)
  const addWashBasin = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const bowl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.4), ceramicWhiteMat);
    bowl.position.y = 0.84;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.78, 10), ceramicWhiteMat);
    ped.position.y = 0.39;
    const tap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.15, 0.11), steelMat);
    tap.position.set(0, 0.99, 0.11);
    g.add(bowl, ped, tap);
    parent.add(g);
  };

  // Mature Estate Shade Tree (for outer perimeter framing seen in Photos 1-4)
  const addPerimeterTree = (x: number, z: number, scale = 1.0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.38, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x2e2118, roughness: 0.95 }),
    );
    trunk.position.y = 1.8;
    g.add(trunk);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x162d14, roughness: 0.9 });
    for (const [cx, cy, cz, cr] of [
      [0, 4.8, 0, 2.2],
      [-1.3, 4.1, 0.8, 1.55],
      [1.35, 4.2, -0.6, 1.65],
      [0.2, 5.9, 0.4, 1.55],
    ]) {
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), canopyMat);
      c.position.set(cx, cy, cz);
      c.scale.set(1.18, 0.82, 1.12);
      g.add(c);
    }
    scene.add(g);
  };

  // ---------- 4. Grounds, Front Courtyard ("Aagan"), Compound Walls & Gardens ----------
  const outerEarth = new THREE.Mesh(
    new THREE.CircleGeometry(110, 48),
    new THREE.MeshStandardMaterial({ color: 0x0e1810, roughness: 0.95 }),
  );
  outerEarth.rotation.x = -Math.PI / 2;
  outerEarth.position.y = -0.04;
  outerEarth.receiveShadow = true;
  scene.add(outerEarth);

  const paverTex = createDrivewayPaverTexture(maxAnisotropy);
  const courtyardPavers = new THREE.Mesh(
    new THREE.BoxGeometry(36.0, 0.06, 22.0),
    new THREE.MeshStandardMaterial({ map: paverTex, roughness: 0.36, metalness: 0.12 }),
  );
  courtyardPavers.position.set(0, -0.015, 12.2);
  courtyardPavers.receiveShadow = true;
  scene.add(courtyardPavers);

  const sideWalkMat = new THREE.MeshStandardMaterial({ color: 0x5d5246, roughness: 0.56, metalness: 0.08 });
  for (const sx of [-14.2, 14.2]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.05, 24.0), sideWalkMat);
    walk.position.set(sx, -0.012, -9.8);
    walk.receiveShadow = true;
    scene.add(walk);
  }

  const grassMat = new THREE.MeshStandardMaterial({ color: 0x24491d, roughness: 0.92 });
  // Twin framed front lawn beds flanking the portico steps (exact Photo 2 & 3 layout!)
  for (const lx of [-6.4, 6.4]) {
    const border = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 2.75), fasciaMat);
    border.position.set(lx, 0.03, 3.85);
    const turf = new THREE.Mesh(new THREE.BoxGeometry(5.32, 0.09, 2.48), grassMat);
    turf.position.set(lx, 0.04, 3.85);
    turf.receiveShadow = true;
    scene.add(border, turf);

    // Subtle warm uplights tucked into front grass beds (Photos 2 & 3!)
    for (const bx of [lx - 1.6, lx + 1.6]) {
      const uplight = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 8), ledDownlightMat);
      uplight.position.set(bx, 0.09, 4.65);
      scene.add(uplight);
    }
  }

  // Side gardens + lush Backyard Lawn + Stepping Stones (Photo 4!)
  for (const sx of [-13.6, 13.6]) {
    const sideTurf = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 15.8), grassMat);
    sideTurf.position.set(sx, 0.0, -7.8);
    sideTurf.receiveShadow = true;
    scene.add(sideTurf);
  }

  const backLawn = new THREE.Mesh(new THREE.BoxGeometry(35.0, 0.05, 11.4), grassMat);
  backLawn.position.set(0, 0.0, -23.0);
  backLawn.receiveShadow = true;
  scene.add(backLawn);

  const stepStoneMat = new THREE.MeshStandardMaterial({ color: 0x847a6e, roughness: 0.65 });
  for (let i = 0; i < 8; i++) {
    const stepStone = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.045, 0.66), stepStoneMat);
    stepStone.position.set(1.0 + i * 0.52, 0.03, -18.1 - i * 0.72);
    stepStone.receiveShadow = true;
    scene.add(stepStone);
  }

  // Ornamental Bonsai Pots across Front Courtyard & Back Veranda (Photos 1-4!)
  const frontPots: Array<[number, number, number, boolean]> = [
    [-9.8, 3.6, 1.05, true],
    [-8.6, 5.2, 0.92, false],
    [-7.1, 5.3, 0.88, true],
    [-5.6, 5.25, 0.95, false],
    [-4.1, 5.3, 1.0, false],
    [-2.85, 5.15, 1.15, false],
    [2.85, 5.15, 1.15, false],
    [4.1, 5.3, 1.0, true],
    [5.6, 5.25, 0.95, false],
    [7.1, 5.3, 0.92, true],
    [8.6, 5.2, 1.05, false],
    [9.8, 3.6, 0.95, false],
  ];
  for (const [px, pz, sc, wh] of frontPots) {
    addBonsaiPot(scene, px, 0, pz, sc, wh);
  }

  // Compound Boundary Walls + Square Light Pillars + Front Sliding Metal Gate
  const buildCompoundWall = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stuccoMat);
    wall.position.set(x, y, z);
    wall.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.09, d + 0.08), fasciaMat);
    cap.position.set(x, y + h * 0.5 + 0.04, z);
    scene.add(wall, cap);
  };
  buildCompoundWall(-18.2, 0.7, -4.6, 0.38, 1.4, 48.0);
  buildCompoundWall(18.2, 0.7, -4.6, 0.38, 1.4, 48.0);
  buildCompoundWall(0, 0.7, -28.6, 36.8, 1.4, 0.38);

  const addCompoundLightPillar = (px: number, pz: number, h = 1.65) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.64, h, 0.64), stuccoMat);
    pillar.position.set(px, h * 0.5, pz);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.72), fasciaMat);
    cap.position.set(px, h + 0.04, pz);
    const cubeLamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.32), ledDownlightMat);
    cubeLamp.position.set(px, h + 0.14, pz);
    scene.add(pillar, cap, cubeLamp);
  };
  for (const lz of [-24.0, -17.0, -10.0, -3.0, 4.0, 12.0]) {
    addCompoundLightPillar(-18.2, lz, 1.5);
    addCompoundLightPillar(18.2, lz, 1.5);
  }

  // Front Boundary Wall with Wide Gate Opening (Photo 2 & 3!)
  buildCompoundWall(-12.2, 0.7, 19.4, 12.0, 1.4, 0.36);
  buildCompoundWall(14.5, 0.7, 19.4, 7.4, 1.4, 0.36);
  for (const fx of [-18.0, -12.0, -6.2, 2.2, 10.8, 18.0]) {
    addCompoundLightPillar(fx, 19.4, 1.85);
  }

  // Horizontal-Slatted Dark Front Gate (between X = 2.5 and X = 10.5 at Z = 19.4)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(6.5, 0, 19.4);
  for (const gx of [-3.6, 3.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.72, 0.08), fasciaMat);
    post.position.set(gx, 0.88, 0);
    gateGroup.add(post);
  }
  for (let s = 0; s < 9; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.085, 0.045), fasciaMat);
    slat.position.set(0, 0.24 + s * 0.17, 0);
    gateGroup.add(slat);
  }
  scene.add(gateGroup);

  // Surrounding Dark Tree Silhouette Ring (eliminates any empty void)
  const treeSpots: Array<[number, number, number]> = [
    [-15.4, 13.5, 1.15],
    [15.4, 12.5, 1.1],
    [-16.2, -21.5, 1.3],
    [16.2, -22.5, 1.25],
    [-22.0, 6.0, 1.45],
    [22.0, 5.0, 1.45],
    [-22.0, -12.0, 1.5],
    [22.0, -12.0, 1.5],
    [-10.0, -32.0, 1.55],
    [0.0, -33.5, 1.65],
    [10.0, -32.0, 1.55],
  ];
  for (const [tx, tz, ts] of treeSpots) addPerimeterTree(tx, tz, ts);

  // ---------- 5. Ground Floor Slab, Front Portico Steps & Back Veranda ----------
  // Front Portico Entry Steps
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(6.0 - s * 0.14, 0.115, 0.44),
      new THREE.MeshStandardMaterial({ color: 0x736c63, roughness: 0.72 }),
    );
    step.position.set(0, 0.058 + s * 0.11, 4.18 - s * 0.32);
    step.receiveShadow = true;
    scene.add(step);
  }
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.03, 0.74),
    new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.92 }),
  );
  welcomeMat.position.set(0, 0.02, 4.62);
  scene.add(welcomeMat);

  const groundFloorDeck = new THREE.Mesh(
    new THREE.BoxGeometry(20.0, 0.34, 16.4),
    new THREE.MeshStandardMaterial({ map: interiorMarbleTex, roughness: 0.32, metalness: 0.08 }),
  );
  groundFloorDeck.position.set(0, 0.17, -7.0);
  groundFloorDeck.receiveShadow = true;
  scene.add(groundFloorDeck);

  const frontPorticoFloor = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.34, 2.35),
    new THREE.MeshStandardMaterial({ color: 0x7a7268, roughness: 0.65 }),
  );
  frontPorticoFloor.position.set(0, 0.17, 2.375);
  frontPorticoFloor.receiveShadow = true;

  const backVerandaDeck = new THREE.Mesh(
    new THREE.BoxGeometry(21.4, 0.34, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x7a7268, roughness: 0.66 }),
  );
  backVerandaDeck.position.set(0, 0.17, -16.1);
  backVerandaDeck.receiveShadow = true;
  scene.add(frontPorticoFloor, backVerandaDeck);

  // Portico Chairs & Pots flanking Front Door (Photo 2 & 3!)
  addPatioChair(scene, -1.78, 0.34, 2.72, 0.28);
  addPatioChair(scene, 1.78, 0.34, 2.72, -0.28);
  addBonsaiPot(scene, -1.55, 0.34, 1.65, 0.62, true);
  addBonsaiPot(scene, 1.55, 0.34, 1.65, 0.62, true);

  // ---------- 6. Ground Floor Exterior Shell (Photo-Exact Windows, Portico & Back!) ----------
  const GF_H = 3.96;
  const GF_Y = 0.34 + GF_H * 0.5; // 2.32

  // Front Wings: Solid ivory stucco walls at Z = 1.2
  const gfFrontWingL = new THREE.Mesh(new THREE.BoxGeometry(6.95, GF_H, 0.32), stuccoMat);
  gfFrontWingL.position.set(-6.525, GF_Y, 1.2);
  gfFrontWingL.castShadow = true;
  gfFrontWingL.receiveShadow = true;
  const gfFrontWingR = new THREE.Mesh(new THREE.BoxGeometry(6.95, GF_H, 0.32), stuccoMat);
  gfFrontWingR.position.set(6.525, GF_Y, 1.2);
  gfFrontWingR.castShadow = true;
  gfFrontWingR.receiveShadow = true;
  scene.add(gfFrontWingL, gfFrontWingR);

  // Dark Charcoal Ground Plinth Band
  for (const [px, pz, pw, pd] of [
    [-6.525, 1.22, 7.05, 0.38],
    [6.525, 1.22, 7.05, 0.38],
    [-10.02, -7.0, 0.38, 16.5],
    [10.02, -7.0, 0.38, 16.5],
    [0, -15.22, 20.4, 0.38],
  ] as Array<[number, number, number, number]>) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.44, pd), plinthMat);
    p.position.set(px, 0.22, pz);
    scene.add(p);
  }

  // 4 Tall Vertical Narrow Teak Windows on Each Front Ground Wing (Exact Photo Match!)
  for (const wx of [-8.4, -7.0, -5.6, -4.2, 4.2, 5.6, 7.0, 8.4]) {
    addTeakWindow(scene, wx, 2.32, 1.37, 0.96, 2.45, 1);
  }

  // Front Ground Center Portico: Stone Side Walls + Arched Spandrel + Open Double Teak Doors
  const gfPorticoStoneL = new THREE.Mesh(new THREE.BoxGeometry(1.75, GF_H, 0.36), stoneMat);
  gfPorticoStoneL.position.set(-2.175, GF_Y, 1.22);
  const gfPorticoStoneR = new THREE.Mesh(new THREE.BoxGeometry(1.75, GF_H, 0.36), stoneMat);
  gfPorticoStoneR.position.set(2.175, GF_Y, 1.22);
  const gfPorticoLintel = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.0, 0.36), stoneMat);
  gfPorticoLintel.position.set(0, 3.8, 1.22);
  scene.add(gfPorticoStoneL, gfPorticoStoneR, gfPorticoLintel);

  // Portico Side Stone Piers & Warm Wooden Slatted Ceiling (Photo 1, 2, 3!)
  const gfPorticoPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.62, GF_H, 0.62), stoneMat);
  gfPorticoPillarL.position.set(-2.74, GF_Y, 2.18);
  const gfPorticoPillarR = new THREE.Mesh(new THREE.BoxGeometry(0.62, GF_H, 0.62), stoneMat);
  gfPorticoPillarR.position.set(2.74, GF_Y, 2.18);
  scene.add(gfPorticoPillarL, gfPorticoPillarR);

  // Front Cylindrical Marble Columns + Arched Sandstone Portico Fascia
  addMarbleColumn(scene, -2.32, 0.34, 3.22, 2.95);
  addMarbleColumn(scene, 2.32, 0.34, 3.22, 2.95);
  addPorticoArchedSpandrel(scene, 0, 4.3, 3.24, 5.4, 0.44);

  // Warm Wood Portico Ceiling Panel
  const porticoWoodCeiling = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 2.2), soffitWoodMat);
  porticoWoodCeiling.position.set(0, 4.24, 2.25);
  scene.add(porticoWoodCeiling);
  addCeilingDownlight(scene, -1.2, 4.18, 2.2);
  addCeilingDownlight(scene, 1.2, 4.18, 2.2);

  // Portico 2-Way Stone Sconce Lights
  addWallSconce(scene, -2.18, 2.48, 1.43, 0, 0.85);
  addWallSconce(scene, 2.18, 2.48, 1.43, 0, 0.85);
  addWallSconce(scene, -2.32, 2.35, 3.45, 0, 0.65);
  addWallSconce(scene, 2.32, 2.35, 3.45, 0, 0.65);

  // Open Grand Front Teak Double Entrance Doors
  const gfEntryTop = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 0.24), teakMat);
  gfEntryTop.position.set(0, 3.32, 1.22);
  scene.add(gfEntryTop);
  for (const side of [-1, 1] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.3, 1.82, 1.2);
    pivot.rotation.y = side === -1 ? -1.22 : 1.22;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.94, 0.09), teakMat);
    leaf.position.x = -side * 0.63;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.1, 0.1), windowGlowMat);
    glass.position.set(-side * 0.63, 0.16, 0);
    pivot.add(leaf, glass);
    scene.add(pivot);
  }

  // Outer Front Corner Sandstone Piers (under cantilevered roof/balcony!)
  for (const cx of [-9.35, 9.35]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.84, GF_H, 0.84), stoneMat);
    pier.position.set(cx, GF_Y, 2.42);
    pier.castShadow = true;
    scene.add(pier);
    addWallSconce(scene, cx, 2.4, 2.86, 0, 0.72);
  }

  // Lush Green Creeper Vine Pergola on Front-Left Corner (Signature Photo 1 & 3 Detail!)
  const vinePergolaGroup = new THREE.Group();
  vinePergolaGroup.position.set(-8.6, 4.18, 2.2);
  for (let b = 0; b < 5; b++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 0.1), walnutMat);
    beam.position.set(-0.3, 0, -0.5 + b * 0.35);
    vinePergolaGroup.add(beam);
  }
  const vineMatA = new THREE.MeshStandardMaterial({ color: 0x24551f, roughness: 0.88 });
  const vineMatB = new THREE.MeshStandardMaterial({ color: 0x356e2b, roughness: 0.85 });
  for (let v = 0; v < 26; v++) {
    const vx = -1.6 + ((v * 37) % 34) * 0.1;
    const vy = -0.1 - ((v * 23) % 14) * 0.08;
    const vz = -0.7 + ((v * 19) % 15) * 0.1;
    const tuft = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24 + (v % 3) * 0.07, 0),
      v % 2 === 0 ? vineMatA : vineMatB,
    );
    tuft.position.set(vx, vy, vz);
    vinePergolaGroup.add(tuft);
  }
  scene.add(vinePergolaGroup);

  // Ground Floor Side Walls (X = ±10.0) with Chajja Windows, Vent & AC
  for (const side of [-1, 1] as const) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.32, GF_H, 16.4), stuccoMat);
    wall.position.set(side * 10.0, GF_Y, -7.0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);

    const rot = side === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;
    addTeakWindow(scene, side * 10.17, 2.25, -2.0, 2.1, 1.85, 2, rot, true);
    addTeakWindow(scene, side * 10.17, 2.75, -7.0, 0.72, 0.72, 1, rot, false);
    addTeakWindow(scene, side * 10.17, 2.25, -12.0, 2.1, 1.85, 2, rot, true);
    addAcCondenser(scene, side * 10.32, 3.35, -14.2, rot);
  }

  // Ground Floor Rear Wall (Z = -15.2) with Open Double Glass Doors + Kitchen Single Door + Windows (Photo 4!)
  const addGfRearSeg = (x1: number, x2: number, mat: THREE.Material) => {
    const w = x2 - x1;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, GF_H, 0.32), mat);
    m.position.set((x1 + x2) * 0.5, GF_Y, -15.2);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  };
  addGfRearSeg(-10.0, -4.9, stuccoMat);
  addGfRearSeg(-3.6, -3.05, stuccoMat);
  addGfRearSeg(-3.05, -1.2, stoneMat);
  addGfRearSeg(1.2, 3.05, stoneMat);
  addGfRearSeg(3.05, 10.0, stuccoMat);
  const gfRearLintelCenter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.15, 0.34), stoneMat);
  gfRearLintelCenter.position.set(0, 3.72, -15.2);
  const gfRearLintelKit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.32, 0.32), stuccoMat);
  gfRearLintelKit.position.set(-4.25, 3.64, -15.2);
  scene.add(gfRearLintelCenter, gfRearLintelKit);

  addTeakWindow(scene, -7.45, 2.35, -15.37, 2.55, 1.75, 3, Math.PI);
  addOpenTeakDoorway(scene, -4.25, 0.34, -15.2, 1.26, 2.64, Math.PI, -1.1);
  addOpenTeakDoorway(scene, -0.58, 0.34, -15.2, 1.16, 2.75, Math.PI, -1.25);
  addOpenTeakDoorway(scene, 0.58, 0.34, -15.2, 1.16, 2.75, Math.PI, 1.25);
  addTeakWindow(scene, 6.6, 2.35, -15.37, 2.65, 1.75, 3, Math.PI);

  // Rear Sandstone Piers, Sconces, Wash Basins, Chairs & Border Planters (Photo 4!)
  for (const cx of [-9.35, 9.35]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.76, GF_H, 0.76), stoneMat);
    pier.position.set(cx, GF_Y, -16.45);
    scene.add(pier);
    addWallSconce(scene, cx, 2.4, -16.84, Math.PI, 0.72);
  }
  addWallSconce(scene, -2.15, 2.48, -15.38, Math.PI, 0.8);
  addWallSconce(scene, 2.15, 2.48, -15.38, Math.PI, 0.8);
  addWashBasin(scene, -8.5, 0.34, -16.15);
  addWashBasin(scene, 8.5, 0.34, -16.15);
  addPatioChair(scene, 5.05, 0.34, -16.0, Math.PI - 0.15);
  addPatioChair(scene, 5.95, 0.34, -16.0, Math.PI + 0.15);
  addAcCondenser(scene, 8.85, 3.35, -15.54, Math.PI);
  addAcCondenser(scene, -8.85, 3.35, -15.54, Math.PI);

  for (const bx of [-8.0, -6.5, -5.2, -2.0, -1.4, 1.4, 2.0, 4.0, 6.8]) {
    addBonsaiPot(scene, bx, 0, -17.3, 0.65, bx > 0);
  }

  // ---------- 7. Ground Floor Interior Rooms, Furniture & U-Turn Switchback Stairs ----------
  const addGfInteriorWall = (x: number, z: number, w: number, d: number, height = GF_H) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), interiorWallMat);
    m.position.set(x, 0.34 + height * 0.5, z);
    m.receiveShadow = true;
    scene.add(m);
  };

  // Lobby side walls with generous 2.0m archways into each wing room
  // Left Hall Wall (X = -3.05): Living arch [-2.6, -0.6], Khushi arch [-10.0, -8.5], Kitchen arch [-13.6, -11.6]
  addGfInteriorWall(-3.05, 0.3, 0.22, 1.8);
  addGfInteriorWall(-3.05, -5.55, 0.22, 5.9);
  addGfInteriorWall(-3.05, -10.8, 0.22, 1.6);
  addGfInteriorWall(-3.05, -14.4, 0.22, 1.6);

  // Right Hall Wall (X = +3.05): Dining arch [-2.6, -0.6], Harshit arch [-8.2, -6.2], Cinema arch [-13.6, -11.6]
  addGfInteriorWall(3.05, 0.3, 0.22, 1.8);
  addGfInteriorWall(3.05, -3.4, 0.22, 5.6);
  addGfInteriorWall(3.05, -9.9, 0.22, 3.4);
  addGfInteriorWall(3.05, -14.4, 0.22, 1.6);

  // Left Wing Dividers (Z = -4.2 and Z = -10.2) with open room-to-room archways at X ∈ [-7.6, -5.8]
  addGfInteriorWall(-8.8, -4.2, 2.4, 0.2);
  addGfInteriorWall(-4.425, -4.2, 2.75, 0.2);
  addGfInteriorWall(-8.8, -10.2, 2.4, 0.2);
  addGfInteriorWall(-4.425, -10.2, 2.75, 0.2);

  // Right Wing Dividers (Z = -4.2 and Z = -10.2) with open room-to-room archways at X ∈ [5.8, 7.6]
  addGfInteriorWall(4.425, -4.2, 2.75, 0.2);
  addGfInteriorWall(8.8, -4.2, 2.4, 0.2);
  addGfInteriorWall(4.425, -10.2, 2.75, 0.2);
  addGfInteriorWall(8.8, -10.2, 2.4, 0.2);

  // Ground Room 1: Living Room (Front-Left)
  const sofaCreamMat = new THREE.MeshStandardMaterial({ color: 0xe6dacb, roughness: 0.85 });
  const livingRug = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.02, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xc2aa8e, roughness: 0.94 }),
  );
  livingRug.position.set(-6.6, 0.35, -1.5);
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 0.92), sofaCreamMat);
  sofaBase.position.set(-6.6, 0.54, -2.35);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.52, 0.24), sofaCreamMat);
  sofaBack.position.set(-6.6, 0.96, -2.69);
  const coffeeTbl = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.36, 0.68), walnutMat);
  coffeeTbl.position.set(-6.6, 0.52, -0.58);
  const tvCredenza = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 2.4), walnutMat);
  tvCredenza.position.set(-9.55, 0.62, -1.4);
  const tvScreenMat = new THREE.MeshStandardMaterial({
    color: 0x241712,
    emissive: new THREE.Color(0xff9238),
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const livingTv = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.08, 1.92), tvScreenMat);
  livingTv.position.set(-9.78, 1.72, -1.4);
  scene.add(livingRug, sofaBase, sofaBack, coffeeTbl, tvCredenza, livingTv);

  // Cozy bedding helper (pillows + folded duvet so beds look plush & ready to sleep!)
  const addBedBedding = (
    parent: THREE.Object3D,
    bx: number,
    mattressY: number,
    bz: number,
    blanketColor: number,
  ) => {
    const duvet = new THREE.Mesh(
      new THREE.BoxGeometry(1.94, 0.08, 1.38),
      new THREE.MeshStandardMaterial({ color: blanketColor, roughness: 0.88 }),
    );
    duvet.position.set(bx, mattressY + 0.04, bz + 0.34);
    parent.add(duvet);
    for (const px of [-0.46, 0.46]) {
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.42), ceramicWhiteMat);
      pillow.position.set(bx + px, mattressY + 0.07, bz - 0.72);
      parent.add(pillow);
    }
  };

  // Ground Room 2: Khushi's Suite (Mid-Left) — vanity placed against left wall so lobby arch stays clear!
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xe6a8b2, roughness: 0.84 });
  const khushiBedBase = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.46, 2.2), blushMat);
  khushiBedBase.position.set(-6.7, 0.57, -7.2);
  const khushiHeadboard = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.28, 0.16), blushMat);
  khushiHeadboard.position.set(-6.7, 0.98, -8.25);
  addBedBedding(scene, -6.7, 0.8, -7.2, 0xf2c6cf);
  const vanityDesk = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.76, 1.55), ceramicWhiteMat);
  vanityDesk.position.set(-9.52, 0.72, -7.2);
  const vanityMirrorMat = new THREE.MeshStandardMaterial({
    color: 0xfff0da,
    emissive: new THREE.Color(0xffcc88),
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  const vanityMirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 1.15), vanityMirrorMat);
  vanityMirror.position.set(-9.8, 1.68, -7.2);
  scene.add(khushiBedBase, khushiHeadboard, vanityDesk, vanityMirror);

  // Ground Room 3: Modern Kitchen & Coffee Bar (Rear-Left)
  const kitchenIsland = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.05), ceramicWhiteMat);
  kitchenIsland.position.set(-6.6, 0.79, -12.6);
  const kitchenTop = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.08, 1.16), stoneMat);
  kitchenTop.position.set(-6.6, 1.28, -12.6);
  const kitchenCounter = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.92, 4.1), walnutMat);
  kitchenCounter.position.set(-9.4, 0.8, -12.7);
  const espressoBody = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.52), steelMat);
  espressoBody.position.set(-7.3, 1.53, -12.6);
  scene.add(kitchenIsland, kitchenTop, kitchenCounter, espressoBody);

  // Ground Room 4: Candlelight Dining Hall (Front-Right)
  const diningTable = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.78, 2.55), walnutMat);
  diningTable.position.set(6.6, 0.73, -1.5);
  const candleCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 10), ledDownlightMat);
  candleCenter.position.set(6.6, 1.24, -1.5);
  const chairMat = new THREE.MeshStandardMaterial({ color: 0xb59573, roughness: 0.75 });
  for (const cz of [-2.2, -1.5, -0.8]) {
    for (const cx of [5.68, 7.52]) {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.45), chairMat);
      ch.position.set(cx, 0.58, cz);
      scene.add(ch);
    }
  }
  scene.add(diningTable, candleCenter);

  // Ground Room 5: Harshit's Lounge & Study (Mid-Right)
  const slateBedMat = new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.82 });
  const harshitBed = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.46, 2.2), slateBedMat);
  harshitBed.position.set(6.7, 0.57, -7.2);
  const harshitHeadboard = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.24, 0.16), walnutMat);
  harshitHeadboard.position.set(6.7, 0.96, -8.25);
  addBedBedding(scene, 6.7, 0.8, -7.2, 0x5c728a);
  const harshitDesk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.76, 1.8), walnutMat);
  harshitDesk.position.set(9.4, 0.72, -7.2);
  const monitor = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.55, 0.98),
    new THREE.MeshStandardMaterial({ color: 0x162436, emissive: 0x4ca3ff, emissiveIntensity: 0.75 }),
  );
  monitor.position.set(9.58, 1.44, -7.2);
  const guitarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.12, 12), teakMat);
  guitarBody.rotation.z = Math.PI * 0.5;
  guitarBody.position.set(4.1, 0.84, -8.9);
  const guitarNeck = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.08), walnutMat);
  guitarNeck.position.set(4.1, 1.32, -8.9);
  scene.add(harshitBed, harshitHeadboard, harshitDesk, monitor, guitarBody, guitarNeck);

  // Ground Room 6: Home Cinema (Rear-Right)
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x5c2330, roughness: 0.84 });
  const cinemaSofa = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.52, 0.96), velvetMat);
  cinemaSofa.position.set(6.6, 0.6, -12.0);
  const cinemaScreenMat = new THREE.MeshStandardMaterial({
    color: 0x171422,
    emissive: new THREE.Color(0x8864d8),
    emissiveIntensity: 0.82,
    roughness: 0.2,
  });
  const cinemaScreen = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.75, 0.08), cinemaScreenMat);
  cinemaScreen.position.set(6.6, 2.05, -14.95);
  scene.add(cinemaSofa, cinemaScreen);

  // ---------- 8. Rectangular U-Turn Switchback Staircase (Ground <-> 2nd <-> Rooftop!) ----------
  const buildSwitchbackStairs = (
    parent: THREE.Object3D,
    baseY: number,
    midY: number,
    topY: number,
    isGroundFlight: boolean,
  ) => {
    const st = RECT_STAIR;
    const f1MidX = (st.f1MinX + st.f1MaxX) * 0.5;
    const f1W = st.f1MaxX - st.f1MinX;
    const f2MidX = (st.f2MinX + st.f2MaxX) * 0.5;
    const f2W = st.f2MaxX - st.f2MinX;
    const runLen = st.startZ - st.landingZ; // 3.0m
    const stepCount = 10;
    const stepD = runLen / stepCount;

    // Flight 1 (Left Lane): climbs backward from startZ to landingZ
    const rise1 = (midY - baseY) / stepCount;
    for (let i = 0; i < stepCount; i++) {
      const sy = baseY + (i + 1) * rise1;
      const sz = st.startZ - (i + 0.5) * stepD;
      const stepBlockH = isGroundFlight ? sy - baseY : rise1 + 0.08;
      const riser = new THREE.Mesh(
        new THREE.BoxGeometry(f1W, stepBlockH, stepD),
        interiorWallMat,
      );
      riser.position.set(
        f1MidX,
        isGroundFlight ? baseY + stepBlockH * 0.5 : sy - stepBlockH * 0.5,
        sz,
      );
      const tread = new THREE.Mesh(new THREE.BoxGeometry(f1W + 0.04, 0.055, stepD + 0.03), teakMat);
      tread.position.set(f1MidX, sy, sz);
      tread.receiveShadow = true;
      parent.add(riser, tread);
    }

    // Flat Rectangular Mid-Landing (open underside on 2nd->Rooftop so Ground->2nd headroom stays completely clear!)
    const landW = st.f2MaxX - st.f1MinX + 0.1;
    const landD = st.landingZ - st.backZ;
    const landingSlab = new THREE.Mesh(new THREE.BoxGeometry(landW, 0.22, landD), teakMat);
    landingSlab.position.set(
      (st.f1MinX + st.f2MaxX) * 0.5,
      midY - 0.11,
      (st.landingZ + st.backZ) * 0.5,
    );
    landingSlab.receiveShadow = true;
    parent.add(landingSlab);

    // Flight 2 (Right Lane): open-soffit carriage steps climbing forward from landingZ to startZ
    const rise2 = (topY - midY) / stepCount;
    for (let i = 0; i < stepCount; i++) {
      const sy = midY + (i + 1) * rise2;
      const sz = st.landingZ + (i + 0.5) * stepD;
      const stepBlockH = rise2 + 0.1;
      const riser = new THREE.Mesh(
        new THREE.BoxGeometry(f2W, stepBlockH, stepD),
        interiorWallMat,
      );
      riser.position.set(f2MidX, sy - stepBlockH * 0.5, sz);
      const tread = new THREE.Mesh(new THREE.BoxGeometry(f2W + 0.04, 0.055, stepD + 0.03), teakMat);
      tread.position.set(f2MidX, sy, sz);
      tread.receiveShadow = true;
      parent.add(riser, tread);
    }

    // Sloped Under-Flight Steel Stringers for Flight 2 (and Upper Flight 1)
    const addSlopedStringer = (cx: number, yA: number, zA: number, yB: number, zB: number) => {
      const dy = yB - yA;
      const dz = zB - zA;
      const len = Math.hypot(dy, dz);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, len), fasciaMat);
      beam.position.set(cx, (yA + yB) * 0.5 - 0.14, (zA + zB) * 0.5);
      beam.rotation.x = Math.atan2(dy, -dz);
      parent.add(beam);
    };
    addSlopedStringer(f2MidX, midY, st.landingZ, topY, st.startZ);
    if (!isGroundFlight) {
      addSlopedStringer(f1MidX, baseY, st.startZ, midY, st.landingZ);
    }

    // Solid Under-Landing Enclosure ONLY on Ground Floor (keeps 2nd floor stairs completely unobstructed!)
    if (isGroundFlight) {
      const underCabinet = new THREE.Mesh(
        new THREE.BoxGeometry(landW, midY - baseY - 0.2, landD),
        walnutMat,
      );
      underCabinet.position.set(
        (st.f1MinX + st.f2MaxX) * 0.5,
        (baseY + midY) * 0.5 - 0.1,
        (st.landingZ + st.backZ) * 0.5,
      );
      // Ground-floor wooden storage enclosure closing off under-Flight-2 mouth
      const underF2Panel = new THREE.Mesh(
        new THREE.BoxGeometry(f2W + 0.04, 2.2, 0.12),
        walnutMat,
      );
      underF2Panel.position.set(f2MidX, baseY + 1.1, st.startZ - 0.08);
      parent.add(underCabinet, underF2Panel);
    }

    // Sleek Open Center Handrail Spine (lets 3rd-person camera see cleanly across lanes!)
    const spineMidX = (st.f1MaxX + st.f2MinX) * 0.5;
    const spineTopRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.06, runLen + 0.1),
      teakMat,
    );
    spineTopRail.position.set(spineMidX, midY + 0.92, (st.startZ + st.landingZ) * 0.5);
    const spineLowBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, runLen),
      steelMat,
    );
    spineLowBar.position.set(spineMidX, baseY + 0.45, (st.startZ + st.landingZ) * 0.5);
    parent.add(spineTopRail, spineLowBar);
    for (let p = 0; p <= 3; p++) {
      const pz = st.startZ - (runLen / 3) * p;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, midY - baseY + 0.95, 0.055), steelMat);
      post.position.set(spineMidX, (baseY + midY) * 0.5 + 0.45, pz);
      parent.add(post);
    }

    // Stairwell Perimeter Walls (Outer Left, Right, Back)
    const wallH = topY - baseY;
    const outerLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, wallH, runLen + landD),
      interiorWallMat,
    );
    outerLeft.position.set(st.f1MinX - 0.06, (baseY + topY) * 0.5, (st.startZ + st.backZ) * 0.5);
    const outerRight = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, wallH, runLen + landD),
      interiorWallMat,
    );
    outerRight.position.set(st.f2MaxX + 0.06, (baseY + topY) * 0.5, (st.startZ + st.backZ) * 0.5);
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(landW + 0.16, wallH, 0.12),
      interiorWallMat,
    );
    backWall.position.set((st.f1MinX + st.f2MaxX) * 0.5, (baseY + topY) * 0.5, st.backZ - 0.05);
    parent.add(outerLeft, outerRight, backWall);
  };

  // Ground -> 2nd Floor Stairs (always visible)
  buildSwitchbackStairs(scene, RECT_STAIR.gfY, RECT_STAIR.gfMidY, RECT_STAIR.sfY, true);
  // 2nd Floor -> Rooftop Stairs (always visible in GTA View & when on 2nd/Rooftop)
  buildSwitchbackStairs(upperCutawayGroup, RECT_STAIR.sfY, RECT_STAIR.sfMidY, RECT_STAIR.rfY, false);

  // ---------- 9. 2nd Floor Structure, Exterior Facade, Balconies & Rooms (upperCutawayGroup) ----------
  const SF_H = 3.75;
  const SF_Y = 4.5 + SF_H * 0.5; // 6.375

  // 2nd Floor Slab with Stairwell Opening Cutout (X ∈ [-2.75, 0.45], Z ∈ [-8.5, -3.7])
  const addSfSlab = (x1: number, x2: number, z1: number, z2: number) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(x2 - x1, 0.2, z2 - z1),
      new THREE.MeshStandardMaterial({ map: interiorMarbleTex, roughness: 0.34, metalness: 0.08 }),
    );
    m.position.set((x1 + x2) * 0.5, 4.4, (z1 + z2) * 0.5);
    m.receiveShadow = true;
    upperCutawayGroup.add(m);
  };
  addSfSlab(-10.0, -2.75, -15.2, 1.2);
  addSfSlab(0.45, 10.0, -15.2, 1.2);
  addSfSlab(-2.75, 0.45, -3.7, 1.2);
  addSfSlab(-2.75, 0.45, -15.2, -8.5);

  // Cantilevered Balcony Floors + Thin Charcoal Fascia Rim + Recessed Eave Lights
  const frontWingBalconyL = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.2, 1.75), fasciaMat);
  frontWingBalconyL.position.set(-6.775, 4.4, 2.075);
  const frontWingBalconyR = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.2, 1.75), fasciaMat);
  frontWingBalconyR.position.set(6.775, 4.4, 2.075);
  const frontCenterBalcony = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.2, 2.4), fasciaMat);
  frontCenterBalcony.position.set(0, 4.4, 2.4);
  const backBalconyDeck = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.2, 1.8), fasciaMat);
  backBalconyDeck.position.set(0, 4.4, -16.1);
  upperCutawayGroup.add(frontWingBalconyL, frontWingBalconyR, frontCenterBalcony, backBalconyDeck);

  // White Soffit Underside of Ground-to-2nd Slab Overhangs + Recessed LED Downlights (Photo 1-4!)
  for (const sx of [-8.4, -5.6, 5.6, 8.4]) {
    addCeilingDownlight(upperCutawayGroup, sx, 4.28, 2.25);
  }

  // Interior Ground Floor Warm Recessed Ceiling Downlights + Lobby Chandelier (for GTA 3rd-Person View!)
  for (const [lx, lz] of [
    [0, -1.6],
    [0, -11.5],
    [-6.6, -1.5],
    [-6.6, -7.0],
    [-6.6, -12.6],
    [6.6, -1.5],
    [6.6, -7.0],
    [6.6, -12.6],
  ]) {
    addCeilingDownlight(upperCutawayGroup, lx, 4.28, lz);
  }
  const lobbyChandelier = new THREE.Group();
  lobbyChandelier.position.set(0, 4.28, -1.5);
  const chanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 8), steelMat);
  chanRod.position.y = -0.32;
  const chanRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.035, 8, 24), ledDownlightMat);
  chanRing.rotation.x = Math.PI * 0.5;
  chanRing.position.y = -0.65;
  lobbyChandelier.add(chanRod, chanRing);
  upperCutawayGroup.add(lobbyChandelier);

  // Tempered Glass Railings Wrapping 2nd Floor Front & Back Balconies
  addGlassRailing(upperCutawayGroup, -10.4, 2.9, -3.1, 2.9, 4.5);
  addGlassRailing(upperCutawayGroup, -3.1, 2.9, -3.1, 3.55, 4.5);
  addGlassRailing(upperCutawayGroup, -3.1, 3.55, 3.1, 3.55, 4.5);
  addGlassRailing(upperCutawayGroup, 3.1, 3.55, 3.1, 2.9, 4.5);
  addGlassRailing(upperCutawayGroup, 3.1, 2.9, 10.4, 2.9, 4.5);
  addGlassRailing(upperCutawayGroup, -10.4, 1.2, -10.4, 2.9, 4.5);
  addGlassRailing(upperCutawayGroup, 10.4, 1.2, 10.4, 2.9, 4.5);

  addGlassRailing(upperCutawayGroup, -10.65, -16.95, 10.65, -16.95, 4.5);
  addGlassRailing(upperCutawayGroup, -10.65, -15.2, -10.65, -16.95, 4.5);
  addGlassRailing(upperCutawayGroup, 10.65, -15.2, 10.65, -16.95, 4.5);

  // 2nd Floor Exterior Front Wall (Z = 1.2):
  // - 3 outer vertical windows on Left & Right wings
  // - Innermost opening on Left (x = -4.2) & Right (x = +4.2) = WALKABLE BALCONY DOORS!
  // - Center Stone Bay = LARGE 3-PANE TEAK WINDOW (NO center door, matching Photos 1-3!)
  const addSfFrontWall = (x1: number, x2: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, SF_H, 0.32), mat);
    m.position.set((x1 + x2) * 0.5, SF_Y, 1.2);
    m.castShadow = true;
    m.receiveShadow = true;
    upperCutawayGroup.add(m);
  };
  addSfFrontWall(-10.0, -4.85, stuccoMat);
  addSfFrontWall(-3.55, -3.05, stuccoMat);
  addSfFrontWall(3.05, 3.55, stuccoMat);
  addSfFrontWall(4.85, 10.0, stuccoMat);
  // Lintels over the 2 balcony doors
  for (const dx of [-4.2, 4.2]) {
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 0.32), stuccoMat);
    lintel.position.set(dx, 7.675, 1.2);
    upperCutawayGroup.add(lintel);
  }
  for (const wx of [-8.4, -7.0, -5.6, 5.6, 7.0, 8.4]) {
    addTeakWindow(upperCutawayGroup, wx, 6.2, 1.37, 0.96, 2.38, 1);
  }
  addOpenTeakDoorway(upperCutawayGroup, -4.2, 4.5, 1.2, 1.14, 2.6, 0, -1.16);
  addOpenTeakDoorway(upperCutawayGroup, 4.2, 4.5, 1.2, 1.14, 2.6, 0, 1.16);

  // 2nd Floor Center Stone Bay (NO DOOR! Large multi-pane glowing teak window + 2 columns + arch!)
  const sfCenterStoneWall = new THREE.Mesh(new THREE.BoxGeometry(6.1, SF_H, 0.36), stoneMat);
  sfCenterStoneWall.position.set(0, SF_Y, 1.22);
  upperCutawayGroup.add(sfCenterStoneWall);
  addTeakWindow(upperCutawayGroup, 0, 6.18, 1.41, 2.95, 2.45, 3);
  addWallSconce(upperCutawayGroup, -2.18, 6.4, 1.43, 0, 0.85);
  addWallSconce(upperCutawayGroup, 2.18, 6.4, 1.43, 0, 0.85);

  const sfPorticoPierL = new THREE.Mesh(new THREE.BoxGeometry(0.62, SF_H, 0.62), stoneMat);
  sfPorticoPierL.position.set(-2.74, SF_Y, 2.18);
  const sfPorticoPierR = new THREE.Mesh(new THREE.BoxGeometry(0.62, SF_H, 0.62), stoneMat);
  sfPorticoPierR.position.set(2.74, SF_Y, 2.18);
  upperCutawayGroup.add(sfPorticoPierL, sfPorticoPierR);

  addMarbleColumn(upperCutawayGroup, -2.32, 4.5, 3.22, 2.72);
  addMarbleColumn(upperCutawayGroup, 2.32, 4.5, 3.22, 2.72);
  addPorticoArchedSpandrel(upperCutawayGroup, 0, 8.25, 3.24, 5.4, 0.44);
  addWallSconce(upperCutawayGroup, -2.32, 6.35, 3.45, 0, 0.65);
  addWallSconce(upperCutawayGroup, 2.32, 6.35, 3.45, 0, 0.65);

  // Upper Outer Corner Sandstone Piers (Front & Back!)
  for (const [cx, cz, ry] of [
    [-9.35, 2.42, 0],
    [9.35, 2.42, 0],
    [-9.35, -16.45, Math.PI],
    [9.35, -16.45, Math.PI],
  ] as Array<[number, number, number]>) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.76, SF_H, 0.76), stoneMat);
    pier.position.set(cx, SF_Y, cz);
    upperCutawayGroup.add(pier);
    addWallSconce(upperCutawayGroup, cx, 6.4, cz + (ry === 0 ? 0.39 : -0.39), ry, 0.7);
  }

  // 2nd Floor Side Walls (X = ±10.0)
  for (const side of [-1, 1] as const) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.32, SF_H, 16.4), stuccoMat);
    wall.position.set(side * 10.0, SF_Y, -7.0);
    upperCutawayGroup.add(wall);
    const rot = side === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;
    addTeakWindow(upperCutawayGroup, side * 10.17, 6.25, -2.0, 2.1, 1.85, 2, rot, true);
    addTeakWindow(upperCutawayGroup, side * 10.17, 6.75, -7.0, 0.72, 0.72, 1, rot, false);
    addTeakWindow(upperCutawayGroup, side * 10.17, 6.25, -12.0, 2.1, 1.85, 2, rot, true);
    addAcCondenser(upperCutawayGroup, side * 10.32, 7.35, -14.2, rot);
  }

  // 2nd Floor Rear Wall (Z = -15.2, Photo 4 match: doors at ±4.2 + center right + clerestory window!)
  const addSfRearSeg = (x1: number, x2: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, SF_H, 0.32), mat);
    m.position.set((x1 + x2) * 0.5, SF_Y, -15.2);
    upperCutawayGroup.add(m);
  };
  addSfRearSeg(-10.0, -4.85, stuccoMat);
  addSfRearSeg(-3.55, -3.05, stuccoMat);
  addSfRearSeg(-3.05, 0.75, stoneMat);
  addSfRearSeg(2.05, 3.05, stoneMat);
  addSfRearSeg(3.05, 3.55, stuccoMat);
  addSfRearSeg(4.85, 10.0, stuccoMat);
  for (const [dx, mat] of [
    [-4.2, stuccoMat],
    [1.4, stoneMat],
    [4.2, stuccoMat],
  ] as Array<[number, THREE.Material]>) {
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 0.32), mat);
    lintel.position.set(dx, 7.675, -15.2);
    upperCutawayGroup.add(lintel);
  }
  for (const wx of [-8.4, -7.0, -5.6, 5.6, 7.0, 8.4]) {
    addTeakWindow(upperCutawayGroup, wx, 6.2, -15.37, 0.96, 2.38, 1, Math.PI);
  }
  addTeakWindow(upperCutawayGroup, -1.35, 6.8, -15.38, 1.35, 0.62, 2, Math.PI);
  addOpenTeakDoorway(upperCutawayGroup, -4.2, 4.5, -15.2, 1.14, 2.6, Math.PI, -1.12);
  addOpenTeakDoorway(upperCutawayGroup, 1.4, 4.5, -15.2, 1.14, 2.6, Math.PI, 1.12);
  addOpenTeakDoorway(upperCutawayGroup, 4.2, 4.5, -15.2, 1.14, 2.6, Math.PI, 1.12);
  addWallSconce(upperCutawayGroup, -2.18, 6.4, -15.38, Math.PI, 0.8);
  addWallSconce(upperCutawayGroup, 2.35, 6.4, -15.38, Math.PI, 0.8);
  addAcCondenser(upperCutawayGroup, -8.85, 7.35, -15.54, Math.PI);
  addAcCondenser(upperCutawayGroup, 8.85, 7.35, -15.54, Math.PI);

  // 2nd Floor Interior Partitions & Room Furniture
  const addSfInteriorWall = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, SF_H, d), interiorWallMat);
    m.position.set(x, SF_Y, z);
    upperCutawayGroup.add(m);
  };
  // Hall walls at X = ±3.05 (with wide 2.0m doors at Z ∈ [-2.6, -0.6] and [-13.2, -11.2])
  for (const hx of [-3.05, 3.05]) {
    addSfInteriorWall(hx, 0.3, 0.2, 1.8);
    addSfInteriorWall(hx, -6.9, 0.2, 8.6);
    addSfInteriorWall(hx, -14.2, 0.2, 2.0);
  }
  // Left & Right front/back room dividers at Z = -6.8 (archways at X = ±6.7)
  addSfInteriorWall(-8.8, -6.8, 2.4, 0.2);
  addSfInteriorWall(-4.425, -6.8, 2.75, 0.2);
  addSfInteriorWall(4.425, -6.8, 2.75, 0.2);
  addSfInteriorWall(8.8, -6.8, 2.4, 0.2);

  // Guard sides & back of stairwell on 2nd floor (keep front f1 & f2 mouths completely OPEN to climb!)
  addGlassRailing(upperCutawayGroup, -2.75, -8.5, -2.75, -3.7, 4.5, 0.94);
  addGlassRailing(upperCutawayGroup, -2.75, -8.5, 0.45, -8.5, 4.5, 0.94);

  // 2nd Floor Furniture: Master Bed (+ Headboard & Bedding), Reading Sofa, Starlight Lounge
  const masterBed = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.48, 2.25),
    new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.84 }),
  );
  masterBed.position.set(-6.6, 4.74, -2.5);
  const masterHeadboard = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.24, 0.16), walnutMat);
  masterHeadboard.position.set(-6.6, 5.14, -3.56);
  addBedBedding(upperCutawayGroup, -6.6, 4.98, -2.5, 0xe8ded0);
  const libSofa = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.5, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x6f8474, roughness: 0.85 }),
  );
  libSofa.position.set(-6.6, 4.75, -11.3);
  const starSofa = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.5, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x52647e, roughness: 0.84 }),
  );
  starSofa.position.set(6.6, 4.75, -2.8);
  upperCutawayGroup.add(masterBed, masterHeadboard, libSofa, starSofa);

  // ---------- 10. Rooftop Terrace Slab, Mumty Pavilion, Glass Parapet, Plants & Flag (roofCutawayGroup) ----------
  const addRfSlab = (x1: number, x2: number, z1: number, z2: number) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(x2 - x1, 0.22, z2 - z1),
      new THREE.MeshStandardMaterial({ color: 0x6e6963, roughness: 0.72 }),
    );
    m.position.set((x1 + x2) * 0.5, 8.34, (z1 + z2) * 0.5);
    m.receiveShadow = true;
    roofCutawayGroup.add(m);
  };
  addRfSlab(-10.6, -2.75, -16.8, 2.75);
  addRfSlab(0.45, 10.6, -16.8, 2.75);
  addRfSlab(-2.75, 0.45, -3.7, 3.4);
  addRfSlab(-2.75, 0.45, -16.8, -8.5);

  // Main Roof Eave Overhang & Charcoal Fascia Rim + Recessed Eave Lights (Photo 1-4!)
  const roofFasciaFrontL = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.22, 0.3), fasciaMat);
  roofFasciaFrontL.position.set(-6.85, 8.34, 2.85);
  const roofFasciaFrontR = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.22, 0.3), fasciaMat);
  roofFasciaFrontR.position.set(6.85, 8.34, 2.85);
  const roofFasciaCenter = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.22, 0.3), fasciaMat);
  roofFasciaCenter.position.set(0, 8.34, 3.45);
  const roofFasciaBack = new THREE.Mesh(new THREE.BoxGeometry(21.8, 0.22, 0.3), fasciaMat);
  roofFasciaBack.position.set(0, 8.34, -16.95);
  roofCutawayGroup.add(roofFasciaFrontL, roofFasciaFrontR, roofFasciaCenter, roofFasciaBack);

  for (const sx of [-8.4, -5.6, 5.6, 8.4]) {
    addCeilingDownlight(roofCutawayGroup, sx, 8.21, 2.25);
  }
  addCeilingDownlight(roofCutawayGroup, -1.2, 8.21, 2.2);
  addCeilingDownlight(roofCutawayGroup, 1.2, 8.21, 2.2);
  // 2nd Floor Interior Recessed Ceiling Downlights
  for (const [lx, lz] of [
    [0, -1.5],
    [0, -11.5],
    [-6.6, -2.5],
    [-6.6, -11.0],
    [6.6, -2.5],
    [6.6, -11.0],
  ]) {
    addCeilingDownlight(roofCutawayGroup, lx, 8.21, lz);
  }

  // Centered Stone-Clad Rooftop Mumty Pavilion (X ∈ [-3.05, 3.05], Z ∈ [-8.6, 0.6])
  const MT_H = 2.85;
  const MT_Y = 8.45 + MT_H * 0.5;
  const mumtyFrontStone = new THREE.Mesh(new THREE.BoxGeometry(6.1, MT_H, 0.34), stoneMat);
  mumtyFrontStone.position.set(0, MT_Y, 0.6);
  const mumtySideL = new THREE.Mesh(new THREE.BoxGeometry(0.32, MT_H, 9.2), stuccoMat);
  mumtySideL.position.set(-3.05, MT_Y, -4.0);
  const mumtySideR = new THREE.Mesh(new THREE.BoxGeometry(0.32, MT_H, 9.2), stuccoMat);
  mumtySideR.position.set(3.05, MT_Y, -4.0);

  // Mumty Rear Wall with Open Walkable Terrace Door (X ∈ [0.6, 2.2], Z = -8.6)
  const mumtyBackL = new THREE.Mesh(new THREE.BoxGeometry(3.65, MT_H, 0.32), stuccoMat);
  mumtyBackL.position.set(-1.225, MT_Y, -8.6);
  const mumtyBackR = new THREE.Mesh(new THREE.BoxGeometry(0.85, MT_H, 0.32), stuccoMat);
  mumtyBackR.position.set(2.625, MT_Y, -8.6);
  const mumtyBackLintel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 0.32), stuccoMat);
  mumtyBackLintel.position.set(1.4, 11.02, -8.6);
  roofCutawayGroup.add(mumtyFrontStone, mumtySideL, mumtySideR, mumtyBackL, mumtyBackR, mumtyBackLintel);

  // Mumty Roof Cap Slab with Overhang & Charcoal Rim + Center Spot Light (Photo 1-3!)
  const mumtyCap = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 10.6), fasciaMat);
  mumtyCap.position.set(0, 11.4, -3.9);
  roofCutawayGroup.add(mumtyCap);
  addCeilingDownlight(roofCutawayGroup, 0, 11.27, 1.05);

  // Mumty Front Wide Teak Window + Sconces + Side Window
  addTeakWindow(roofCutawayGroup, 0, 9.85, 0.8, 3.05, 1.95, 3);
  addWallSconce(roofCutawayGroup, -2.18, 9.9, 0.82, 0, 0.8);
  addWallSconce(roofCutawayGroup, 2.18, 9.9, 0.82, 0, 0.8);
  addTeakWindow(roofCutawayGroup, 3.22, 9.85, -1.6, 1.45, 1.65, 2, Math.PI * 0.5);
  addOpenTeakDoorway(roofCutawayGroup, 1.4, 8.45, -8.6, 1.46, 2.28, Math.PI, 1.15);

  // Mumty Stairwell Glass Railing on Roof Hall
  addGlassRailing(roofCutawayGroup, -2.75, -3.7, -1.15, -3.7, 8.45, 0.94);

  // Rooftop Wrap-Around Glass Railings (Front Mumty Balcony + Main Terrace Perimeter, Photos 1-4!)
  addGlassRailing(roofCutawayGroup, -3.1, 0.6, -3.1, 2.55, 8.45, 0.95);
  addGlassRailing(roofCutawayGroup, -3.1, 2.55, 3.1, 2.55, 8.45, 0.95);
  addGlassRailing(roofCutawayGroup, 3.1, 2.55, 3.1, 0.6, 8.45, 0.95);

  addGlassRailing(roofCutawayGroup, -9.95, 2.0, -3.1, 2.0, 8.45, 0.95);
  addGlassRailing(roofCutawayGroup, 3.1, 2.0, 9.95, 2.0, 8.45, 0.95);
  addGlassRailing(roofCutawayGroup, -9.95, -15.6, -9.95, 2.0, 8.45, 0.95);
  addGlassRailing(roofCutawayGroup, 9.95, -15.6, 9.95, 2.0, 8.45, 0.95);
  addGlassRailing(roofCutawayGroup, -9.95, -15.6, 9.95, -15.6, 8.45, 0.95);

  // Rear-Right Saffron Flagpole (Seen in ALL 4 Photos!)
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 3.6, 8), fasciaMat);
  flagPole.position.set(9.2, 10.25, -15.0);
  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.05, 8, 2),
    new THREE.MeshStandardMaterial({
      map: createSaffronFlagTexture(maxAnisotropy),
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
      roughness: 0.72,
    }),
  );
  flagMesh.position.set(9.92, 11.45, -15.0);
  roofCutawayGroup.add(flagPole, flagMesh);

  // Lush Rooftop Garden Planters, Potted Plants & Stargazing Lounge
  for (const px of [-7.0, 7.0]) {
    const planterBox = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.42, 1.1), stuccoMat);
    planterBox.position.set(px, 8.66, -13.6);
    const planterTurf = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.44, 0.92), grassMat);
    planterTurf.position.set(px, 8.67, -13.6);
    roofCutawayGroup.add(planterBox, planterTurf);
    for (const bx of [px - 1.4, px, px + 1.4]) {
      addBonsaiPot(roofCutawayGroup, bx, 8.88, -13.6, 0.65, bx === px);
    }
  }
  for (const [rx, rz] of [
    [-8.6, -9.2],
    [-8.6, -4.5],
    [8.6, -9.2],
    [8.6, -4.5],
    [-2.5, -14.4],
    [2.5, -14.4],
  ]) {
    addBonsaiPot(roofCutawayGroup, rx, 8.45, rz, 0.8, rx > 0);
  }

  const roofSofa = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.5, 0.95),
    new THREE.MeshStandardMaterial({ color: 0xe6dacb, roughness: 0.85 }),
  );
  roofSofa.position.set(0, 8.7, -11.6);
  const roofTeaTable = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.36, 16), teakMat);
  roofTeaTable.position.set(0, 8.63, -12.95);
  const wishLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.34, 8),
    ledDownlightMat,
  );
  wishLantern.position.set(0, 8.98, -12.95);
  roofCutawayGroup.add(roofSofa, roofTeaTable, wishLantern);

  // ---------- 11. Exact Room/Wall Collision Boxes & Height Map ----------
  const groundWalls: WallBox[] = [
    // Exterior Front Wings
    { minX: -10.16, maxX: -3.05, minZ: 1.0, maxZ: 1.4 },
    { minX: 3.05, maxX: 10.16, minZ: 1.0, maxZ: 1.4 },
    // Front Center Bay (open between X = -1.2 and +1.2)
    { minX: -3.05, maxX: -1.2, minZ: 1.0, maxZ: 1.45 },
    { minX: 1.2, maxX: 3.05, minZ: 1.0, maxZ: 1.45 },
    // Exterior Left & Right Walls
    { minX: -10.18, maxX: -9.82, minZ: -15.36, maxZ: 1.36 },
    { minX: 9.82, maxX: 10.18, minZ: -15.36, maxZ: 1.36 },
    // Exterior Rear Wall (open center [-1.15, 1.15] & kitchen door [-4.85, -3.65])
    { minX: -10.16, maxX: -4.85, minZ: -15.4, maxZ: -15.0 },
    { minX: -3.65, maxX: -1.15, minZ: -15.4, maxZ: -15.0 },
    { minX: 1.15, maxX: 10.16, minZ: -15.4, maxZ: -15.0 },
    // Portico Marble Columns & Side Stone Piers
    { minX: -3.08, maxX: -2.4, minZ: 1.85, maxZ: 2.52 },
    { minX: 2.4, maxX: 3.08, minZ: 1.85, maxZ: 2.52 },
    { minX: -2.6, maxX: -2.04, minZ: 2.94, maxZ: 3.5 },
    { minX: 2.04, maxX: 2.6, minZ: 2.94, maxZ: 3.5 },
    { minX: -9.8, maxX: -8.9, minZ: 1.98, maxZ: 2.86 },
    { minX: 8.9, maxX: 9.8, minZ: 1.98, maxZ: 2.86 },
    { minX: -9.75, maxX: -8.95, minZ: -16.85, maxZ: -16.05 },
    { minX: 8.95, maxX: 9.75, minZ: -16.85, maxZ: -16.05 },
    // Lobby Interior Walls
    { minX: -3.22, maxX: -2.88, minZ: -0.6, maxZ: 1.2 },
    { minX: -3.22, maxX: -2.88, minZ: -8.5, maxZ: -2.6 },
    { minX: -3.22, maxX: -2.88, minZ: -11.6, maxZ: -10.0 },
    { minX: -3.22, maxX: -2.88, minZ: -15.2, maxZ: -13.6 },
    { minX: 2.88, maxX: 3.22, minZ: -0.6, maxZ: 1.2 },
    { minX: 2.88, maxX: 3.22, minZ: -6.2, maxZ: -2.6 },
    { minX: 2.88, maxX: 3.22, minZ: -11.6, maxZ: -8.2 },
    { minX: 2.88, maxX: 3.22, minZ: -15.2, maxZ: -13.6 },
    // Wing Dividers
    { minX: -10.0, maxX: -7.6, minZ: -4.35, maxZ: -4.05 },
    { minX: -5.8, maxX: -3.05, minZ: -4.35, maxZ: -4.05 },
    { minX: -10.0, maxX: -7.6, minZ: -10.35, maxZ: -10.05 },
    { minX: -5.8, maxX: -3.05, minZ: -10.35, maxZ: -10.05 },
    { minX: 3.05, maxX: 5.8, minZ: -4.35, maxZ: -4.05 },
    { minX: 7.6, maxX: 10.0, minZ: -4.35, maxZ: -4.05 },
    { minX: 3.05, maxX: 5.8, minZ: -10.35, maxZ: -10.05 },
    { minX: 7.6, maxX: 10.0, minZ: -10.35, maxZ: -10.05 },
  ];

  const secondWalls: WallBox[] = [
    // Exterior Front Wall (open balcony doors at X ∈ [-4.8, -3.6] and [3.6, 4.8]; center bay SOLID!)
    { minX: -10.16, maxX: -4.8, minZ: 1.0, maxZ: 1.4 },
    { minX: -3.6, maxX: 3.6, minZ: 1.0, maxZ: 1.45 },
    { minX: 4.8, maxX: 10.16, minZ: 1.0, maxZ: 1.4 },
    // Exterior Side Walls
    { minX: -10.18, maxX: -9.82, minZ: -15.36, maxZ: 1.36 },
    { minX: 9.82, maxX: 10.18, minZ: -15.36, maxZ: 1.36 },
    // Exterior Rear Wall (open balcony doors at [-4.8, -3.6], [0.8, 2.0], [3.6, 4.8])
    { minX: -10.16, maxX: -4.8, minZ: -15.4, maxZ: -15.0 },
    { minX: -3.6, maxX: 0.8, minZ: -15.4, maxZ: -15.0 },
    { minX: 2.0, maxX: 3.6, minZ: -15.4, maxZ: -15.0 },
    { minX: 4.8, maxX: 10.16, minZ: -15.4, maxZ: -15.0 },
    // 2nd Floor Hall Partition Walls (openings [-2.6, -0.6] and [-13.2, -11.2])
    { minX: -3.22, maxX: -2.88, minZ: -0.6, maxZ: 1.2 },
    { minX: -3.22, maxX: -2.88, minZ: -11.2, maxZ: -2.6 },
    { minX: -3.22, maxX: -2.88, minZ: -15.2, maxZ: -13.2 },
    { minX: 2.88, maxX: 3.22, minZ: -0.6, maxZ: 1.2 },
    { minX: 2.88, maxX: 3.22, minZ: -11.2, maxZ: -2.6 },
    { minX: 2.88, maxX: 3.22, minZ: -15.2, maxZ: -13.2 },
    // Wing Dividers Z = -6.8
    { minX: -10.0, maxX: -7.6, minZ: -6.95, maxZ: -6.65 },
    { minX: -5.8, maxX: -3.05, minZ: -6.95, maxZ: -6.65 },
    { minX: 3.05, maxX: 5.8, minZ: -6.95, maxZ: -6.65 },
    { minX: 7.6, maxX: 10.0, minZ: -6.95, maxZ: -6.65 },
    // 2nd Floor Balcony Stone Piers & Marble Columns
    { minX: -3.08, maxX: -2.4, minZ: 1.85, maxZ: 2.52 },
    { minX: 2.4, maxX: 3.08, minZ: 1.85, maxZ: 2.52 },
    { minX: -2.6, maxX: -2.04, minZ: 2.94, maxZ: 3.5 },
    { minX: 2.04, maxX: 2.6, minZ: 2.94, maxZ: 3.5 },
    { minX: -9.75, maxX: -8.95, minZ: 2.02, maxZ: 2.82 },
    { minX: 8.95, maxX: 9.75, minZ: 2.02, maxZ: 2.82 },
    { minX: -9.75, maxX: -8.95, minZ: -16.85, maxZ: -16.05 },
    { minX: 8.95, maxX: 9.75, minZ: -16.85, maxZ: -16.05 },
  ];

  const roofMumtyWalls: WallBox[] = [
    { minX: -3.22, maxX: 3.22, minZ: 0.42, maxZ: 0.78 }, // Front stone wall
    { minX: -3.22, maxX: -2.88, minZ: -8.76, maxZ: 0.76 }, // Left wall
    { minX: 2.88, maxX: 3.22, minZ: -8.76, maxZ: 0.76 }, // Right wall
    { minX: -3.22, maxX: 0.65, minZ: -8.78, maxZ: -8.42 }, // Back wall left of door
    { minX: 2.15, maxX: 3.22, minZ: -8.78, maxZ: -8.42 }, // Back wall right of door
  ];

  // Solid Prop & Furniture Colliders per floor (characters never clip through ANY furniture or pots!)
  const groundProps: WallBox[] = [
    // Living Room
    { minX: -7.82, maxX: -5.38, minZ: -2.82, maxZ: -1.86 }, // Sofa + Back
    { minX: -7.28, maxX: -5.92, minZ: -0.92, maxZ: -0.24 }, // Coffee Table
    { minX: -9.8, maxX: -9.32, minZ: -2.6, maxZ: -0.2 }, // TV Credenza
    // Khushi's Suite
    { minX: -7.74, maxX: -5.66, minZ: -8.35, maxZ: -6.1 }, // Canopy Bed + Headboard
    { minX: -9.84, maxX: -9.2, minZ: -7.98, maxZ: -6.42 }, // Vanity Desk (left wall)
    // Kitchen & Coffee Bar
    { minX: -7.96, maxX: -5.24, minZ: -13.18, maxZ: -12.02 }, // Kitchen Island
    { minX: -9.8, maxX: -9.0, minZ: -14.76, maxZ: -10.64 }, // Kitchen Back Counter
    // Dining Hall
    { minX: 5.42, maxX: 7.78, minZ: -2.52, maxZ: -0.48 }, // Dining Table + 6 Chairs
    // Harshit's Suite
    { minX: 5.66, maxX: 7.74, minZ: -8.35, maxZ: -6.1 }, // Harshit Bed + Headboard
    { minX: 9.0, maxX: 9.8, minZ: -8.12, maxZ: -6.28 }, // Study Desk
    { minX: 3.85, maxX: 4.35, minZ: -9.15, maxZ: -8.65 }, // Acoustic Guitar Stand
    // Home Cinema
    { minX: 5.44, maxX: 7.76, minZ: -12.48, maxZ: -11.52 }, // Cinema Sofa
    // Front Portico Chairs & Pots
    { minX: -2.06, maxX: -1.5, minZ: 2.44, maxZ: 3.0 },
    { minX: 1.5, maxX: 2.06, minZ: 2.44, maxZ: 3.0 },
    { minX: -1.78, maxX: -1.32, minZ: 1.42, maxZ: 1.88 },
    { minX: 1.32, maxX: 1.78, minZ: 1.42, maxZ: 1.88 },
    // Back Veranda Wash Basins & Patio Chairs
    { minX: -8.78, maxX: -8.22, minZ: -16.38, maxZ: -15.92 },
    { minX: 8.22, maxX: 8.78, minZ: -16.38, maxZ: -15.92 },
    { minX: 4.76, maxX: 6.24, minZ: -16.3, maxZ: -15.7 },
    // Front Courtyard Framed Lawn Turf Beds (flanking entrance steps)
    { minX: -9.2, maxX: -3.6, minZ: 2.48, maxZ: 5.22 },
    { minX: 3.6, maxX: 9.2, minZ: 2.48, maxZ: 5.22 },
  ];

  // Add all Front Courtyard & Back Veranda Bonsai Pots as solid colliders
  for (const [px, pz, sc] of frontPots) {
    const r = 0.28 * sc;
    groundProps.push({ minX: px - r, maxX: px + r, minZ: pz - r, maxZ: pz + r });
  }
  for (const bx of [-8.0, -6.5, -5.2, -2.0, -1.4, 1.4, 2.0, 4.0, 6.8]) {
    groundProps.push({ minX: bx - 0.22, maxX: bx + 0.22, minZ: -17.52, maxZ: -17.08 });
  }

  const secondProps: WallBox[] = [
    { minX: -7.7, maxX: -5.5, minZ: -3.64, maxZ: -1.36 }, // Upper Master Bed + Headboard
    { minX: -7.72, maxX: -5.48, minZ: -11.78, maxZ: -10.82 }, // Library Sofa
    { minX: 5.48, maxX: 7.72, minZ: -3.28, maxZ: -2.32 }, // Starlight Lounge Sofa
  ];

  const rooftopProps: WallBox[] = [
    { minX: -9.22, maxX: -4.78, minZ: -14.16, maxZ: -13.04 }, // Left Roof Planter Box
    { minX: 4.78, maxX: 9.22, minZ: -14.16, maxZ: -13.04 }, // Right Roof Planter Box
    { minX: -1.12, maxX: 1.12, minZ: -12.1, maxZ: -11.1 }, // Rooftop Stargazing Sofa
    { minX: -0.46, maxX: 0.46, minZ: -13.42, maxZ: -12.48 }, // Rooftop Tea Table
    { minX: 8.95, maxX: 9.45, minZ: -15.25, maxZ: -14.75 }, // Flagpole Base
  ];
  for (const [rx, rz] of [
    [-8.6, -9.2],
    [-8.6, -4.5],
    [8.6, -9.2],
    [8.6, -4.5],
    [-2.5, -14.4],
    [2.5, -14.4],
  ]) {
    rooftopProps.push({ minX: rx - 0.28, maxX: rx + 0.28, minZ: rz - 0.28, maxZ: rz + 0.28 });
  }

  const pushOutsideBox = (x: number, z: number, box: WallBox, pad = 0.24): { x: number; z: number } => {
    const minX = box.minX - pad;
    const maxX = box.maxX + pad;
    const minZ = box.minZ - pad;
    const maxZ = box.maxZ + pad;
    if (x > minX && x < maxX && z > minZ && z < maxZ) {
      const dl = x - minX;
      const dr = maxX - x;
      const db = z - minZ;
      const df = maxZ - z;
      const m = Math.min(dl, dr, db, df);
      if (m === dl) return { x: minX, z };
      if (m === dr) return { x: maxX, z };
      if (m === db) return { x, z: minZ };
      return { x, z: maxZ };
    }
    return { x, z };
  };

  const clampInsideStair = (
    x: number,
    z: number,
    half: 'lower' | 'upper',
  ): { x: number; z: number } => {
    const st = RECT_STAIR;
    let nx = x;
    let nz = Math.max(z, st.backZ + 0.22);
    if (nz > st.landingZ) {
      if (half === 'lower') {
        nx = THREE.MathUtils.clamp(nx, st.f1MinX + 0.16, st.f1MaxX - 0.16);
      } else {
        nx = THREE.MathUtils.clamp(nx, st.f2MinX + 0.16, st.f2MaxX - 0.16);
      }
    } else {
      nx = THREE.MathUtils.clamp(nx, st.f1MinX + 0.16, st.f2MaxX - 0.16);
    }
    return { x: nx, z: nz };
  };

  const resolveObstacles = (
    rawX: number,
    rawZ: number,
    floor: HomeFloorId,
    stairHalf: HomeStairHalf = 'none',
  ) => {
    let x = rawX;
    let z = rawZ;
    const st = RECT_STAIR;
    const solidStairBox: WallBox = {
      minX: st.f1MinX - 0.08,
      maxX: st.f2MaxX + 0.08,
      minZ: st.backZ - 0.08,
      maxZ: st.startZ - 0.02,
    };

    if (floor === 'ground') {
      if (stairHalf !== 'none') {
        return clampInsideStair(x, z, stairHalf);
      }
      x = THREE.MathUtils.clamp(x, -17.3, 17.3);
      z = THREE.MathUtils.clamp(z, -27.5, 18.6);
      for (const box of groundWalls) {
        const res = pushOutsideBox(x, z, box, 0.22);
        x = res.x;
        z = res.z;
      }
      for (const box of groundProps) {
        const res = pushOutsideBox(x, z, box, 0.2);
        x = res.x;
        z = res.z;
      }
      const resStair = pushOutsideBox(x, z, solidStairBox, 0.22);
      x = resStair.x;
      z = resStair.z;
    } else if (floor === 'second') {
      if (stairHalf !== 'none') {
        return clampInsideStair(x, z, stairHalf);
      }
      x = THREE.MathUtils.clamp(x, -10.1, 10.1);
      z = THREE.MathUtils.clamp(z, -16.65, 3.25);
      if (z > 2.6 && (x < -3.05 || x > 3.05)) {
        z = 2.6;
      }
      for (const box of secondWalls) {
        const res = pushOutsideBox(x, z, box, 0.22);
        x = res.x;
        z = res.z;
      }
      for (const box of secondProps) {
        const res = pushOutsideBox(x, z, box, 0.2);
        x = res.x;
        z = res.z;
      }
      const resStair = pushOutsideBox(x, z, solidStairBox, 0.22);
      x = resStair.x;
      z = resStair.z;
    } else {
      // Rooftop Terrace
      if (stairHalf !== 'none') {
        return clampInsideStair(x, z, stairHalf);
      }
      x = THREE.MathUtils.clamp(x, -9.65, 9.65);
      z = THREE.MathUtils.clamp(z, -15.3, 1.7);
      for (const box of roofMumtyWalls) {
        const res = pushOutsideBox(x, z, box, 0.22);
        x = res.x;
        z = res.z;
      }
      for (const box of rooftopProps) {
        const res = pushOutsideBox(x, z, box, 0.2);
        x = res.x;
        z = res.z;
      }
      const resStair = pushOutsideBox(x, z, solidStairBox, 0.22);
      x = resStair.x;
      z = resStair.z;
    }

    return { x, z };
  };

  const groundHeightAt = (
    x: number,
    z: number,
    floor: HomeFloorId,
    stairHalf: HomeStairHalf = 'none',
  ) => {
    const st = RECT_STAIR;
    const onStairs =
      stairHalf !== 'none' &&
      x >= st.f1MinX - 0.14 &&
      x <= st.f2MaxX + 0.14 &&
      z <= st.startZ + 0.18 &&
      z >= st.backZ - 0.14;

    if (floor === 'ground') {
      if (onStairs) {
        if (z <= st.landingZ) return st.gfMidY;
        const t = THREE.MathUtils.clamp((st.startZ - z) / (st.startZ - st.landingZ), 0, 1);
        return stairHalf === 'lower'
          ? THREE.MathUtils.lerp(st.gfY, st.gfMidY, t)
          : THREE.MathUtils.lerp(st.sfY, st.gfMidY, t);
      }
      if (x >= -3.1 && x <= 3.1 && z > 1.2 && z <= 3.6) return 0.34;
      if (x >= -10.05 && x <= 10.05 && z >= -16.95 && z <= 1.2) return 0.34;
      if (z > 3.6 && z <= 4.3 && Math.abs(x) < 3.0) {
        return THREE.MathUtils.lerp(0.34, 0.0, THREE.MathUtils.clamp((z - 3.6) / 0.7, 0, 1));
      }
      return 0;
    }

    if (floor === 'second') {
      if (onStairs) {
        if (z <= st.landingZ) return st.sfMidY;
        const t = THREE.MathUtils.clamp((st.startZ - z) / (st.startZ - st.landingZ), 0, 1);
        return stairHalf === 'lower'
          ? THREE.MathUtils.lerp(st.sfY, st.sfMidY, t)
          : THREE.MathUtils.lerp(st.rfY, st.sfMidY, t);
      }
      return 4.5;
    }

    if (onStairs) {
      if (z <= st.landingZ) return st.sfMidY;
      const t = THREE.MathUtils.clamp((st.startZ - z) / (st.startZ - st.landingZ), 0, 1);
      return THREE.MathUtils.lerp(st.rfY, st.sfMidY, t);
    }
    return 8.45;
  };

  const isInsideHouse = (x: number, z: number) => {
    return x >= -9.9 && x <= 9.9 && z >= -15.1 && z <= 1.15;
  };

  // Fast analytical ray-AABB segment test for jitter-free GTA wall & ceiling collision
  const raySegmentAABB = (
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
  ): number | null => {
    let tmin = 0;
    let tmax = 1;

    const checkAxis = (o: number, d: number, bmin: number, bmax: number) => {
      if (Math.abs(d) < 1e-6) {
        return o >= bmin && o <= bmax;
      }
      let t1 = (bmin - o) / d;
      let t2 = (bmax - o) / d;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      return tmin <= tmax;
    };

    if (!checkAxis(ox, dx, minX, maxX)) return null;
    if (!checkAxis(oy, dy, minY, maxY)) return null;
    if (!checkAxis(oz, dz, minZ, maxZ)) return null;
    return tmin > 0.02 && tmin <= 1 ? tmin : null;
  };

  const clipCameraPosition = (
    pivotX: number,
    pivotY: number,
    pivotZ: number,
    camX: number,
    camY: number,
    camZ: number,
    floor: HomeFloorId,
    cutawayMode: HomeCutawayMode,
  ) => {
    let cx = camX;
    let cy = camY;
    let cz = camZ;
    let clipped = false;
    const inside = isInsideHouse(pivotX, pivotZ);
    const st = RECT_STAIR;
    const pivotInStairwell =
      pivotX >= st.f1MinX - 0.15 &&
      pivotX <= st.f2MaxX + 0.15 &&
      pivotZ <= st.startZ + 0.08 &&
      pivotZ >= st.backZ - 0.15;

    // Prevent camera from dropping below the current floor slab or piercing solid ceilings,
    // while giving full vertical clearance when climbing inside the open stairwell shaft!
    if (cutawayMode === 'full' && inside) {
      if (pivotInStairwell) {
        cy = THREE.MathUtils.clamp(cy, Math.max(0.72, pivotY - 0.75), 10.92);
      } else if (floor === 'ground') {
        cy = THREE.MathUtils.clamp(cy, 0.72, 3.88);
      } else if (floor === 'second') {
        cy = THREE.MathUtils.clamp(cy, 4.86, 7.82);
      } else if (pivotX >= -3.05 && pivotX <= 3.05 && pivotZ >= -8.6 && pivotZ <= 0.6) {
        cy = THREE.MathUtils.clamp(cy, 8.8, 10.92);
      }
    } else if (floor === 'ground') {
      cy = Math.max(cy, 0.48);
    } else if (floor === 'second') {
      cy = Math.max(cy, 4.72);
    } else {
      cy = Math.max(cy, 8.7);
    }

    const dx = cx - pivotX;
    const dy = cy - pivotY;
    const dz = cz - pivotZ;
    const segLen = Math.hypot(dx, dy, dz);
    if (segLen < 0.05) {
      return { x: cx, y: cy, z: cz, clipped };
    }

    let bestT = 1;
    const pad = 0.14;
    const testBoxes = (boxes: WallBox[], minY: number, maxY: number) => {
      for (const b of boxes) {
        const hitT = raySegmentAABB(
          pivotX,
          pivotY,
          pivotZ,
          dx,
          dy,
          dz,
          b.minX - pad,
          b.maxX + pad,
          minY,
          maxY,
          b.minZ - pad,
          b.maxZ + pad,
        );
        if (hitT !== null && hitT < bestT) {
          bestT = hitT;
        }
      }
    };

    if (inside) {
      if (pivotInStairwell) {
        // Test stairwell outer left/right/back walls so camera smoothly zooms inside shaft instead of clipping
        testBoxes(
          [
            { minX: st.f1MinX - 0.12, maxX: st.f1MinX, minZ: st.backZ - 0.12, maxZ: st.startZ },
            { minX: st.f2MaxX, maxX: st.f2MaxX + 0.12, minZ: st.backZ - 0.12, maxZ: st.startZ },
            { minX: st.f1MinX - 0.12, maxX: st.f2MaxX + 0.12, minZ: st.backZ - 0.12, maxZ: st.backZ },
          ],
          0.34,
          11.3,
        );
      } else if (floor === 'ground') {
        testBoxes(groundWalls, 0.34, 4.3);
      } else if (floor === 'second') {
        testBoxes(secondWalls, 4.5, 8.25);
      } else {
        testBoxes(roofMumtyWalls, 8.45, 11.3);
      }
    } else {
      // Outside: collide camera cleanly against exterior shell walls so spinning never slices into rooms
      testBoxes(groundWalls.slice(0, 9), 0.34, 4.3);
      if (cutawayMode === 'full' || cutawayMode === 'second_inside') {
        testBoxes(secondWalls.slice(0, 9), 4.5, 8.25);
      }
    }

    if (bestT < 1) {
      clipped = true;
      const pullDist = Math.max(0.28, segLen * bestT - 0.16);
      const scaleT = Math.min(1, pullDist / segLen);
      cx = pivotX + dx * scaleT;
      cy = pivotY + dy * scaleT;
      cz = pivotZ + dz * scaleT;
    }

    return { x: cx, y: cy, z: cz, clipped };
  };

  // ---------- 12. Dollhouse Cutaway, Time Mode & Furniture Interactions ----------
  let tvMode = 0;
  let cinemaMode = 0;
  let vanityBright = true;

  const setCutawayMode = (mode: HomeCutawayMode) => {
    if (mode === 'full') {
      upperCutawayGroup.visible = true;
      roofCutawayGroup.visible = true;
    } else if (mode === 'ground_inside') {
      upperCutawayGroup.visible = false;
      roofCutawayGroup.visible = false;
    } else {
      upperCutawayGroup.visible = true;
      roofCutawayGroup.visible = false;
    }
  };

  const setTimeMode = (mode: 'night' | 'dusk') => {
    if (mode === 'night') {
      scene.background = nightSkyColor.clone();
      (scene.fog as THREE.FogExp2).color.copy(nightSkyColor);
      hemiLight.color.setHex(0x4b6a9a);
      hemiLight.intensity = 0.65;
      moonKeyLight.color.setHex(0xcfe0ff);
      moonKeyLight.intensity = 0.72;
      starMat.opacity = 0.85;
    } else {
      scene.background = duskSkyColor.clone();
      (scene.fog as THREE.FogExp2).color.copy(duskSkyColor);
      hemiLight.color.setHex(0xe8967a);
      hemiLight.intensity = 0.92;
      moonKeyLight.color.setHex(0xffc99e);
      moonKeyLight.intensity = 1.15;
      starMat.opacity = 0.25;
    }
  };

  const tvColors = [0xff9238, 0xe85a90, 0x4ca6e8];
  const cinemaColors = [0x8864d8, 0xee7848, 0x3eb489];

  const triggerInteraction = (kind: HomeInteractionKind) => {
    if (kind === 'tv') {
      tvMode = (tvMode + 1) % tvColors.length;
      tvScreenMat.emissive.setHex(tvColors[tvMode]);
      return tvMode === 0
        ? 'Cozy fireplace glow on the Living Room TV!'
        : tvMode === 1
          ? 'Romantic sunset playlist playing on TV!'
          : 'Starry night ambience on the Living Room TV!';
    }
    if (kind === 'vanity') {
      vanityBright = !vanityBright;
      vanityMirrorMat.emissiveIntensity = vanityBright ? 1.15 : 0.2;
      return vanityBright
        ? "Khushi's glam vanity mirror lights turned ON!"
        : "Khushi's vanity mirror lights dimmed softly.";
    }
    if (kind === 'coffee') {
      return 'Fresh warm hazelnut coffee brewed at the Kitchen Bar!';
    }
    if (kind === 'guitar') {
      return 'Harshit strummed a sweet acoustic melody for Khushi!';
    }
    if (kind === 'cinema') {
      cinemaMode = (cinemaMode + 1) % cinemaColors.length;
      cinemaScreenMat.emissive.setHex(cinemaColors[cinemaMode]);
      return 'Home Cinema projection switched — grab your cozy blanket!';
    }
    if (kind === 'doorbell') {
      return 'Ding-dong! Welcome home to Harshit & Khushi Villa!';
    }
    if (kind === 'wish') {
      return 'A quiet midnight wish sent up from our rooftop lantern!';
    }
    if (kind === 'view') {
      return 'Admiring the glowing front courtyard from our 2nd floor balcony!';
    }
    return 'Feeling right at home together!';
  };

  const update = (_delta: number, elapsed: number) => {
    // Gentle breeze ripple on the rooftop saffron flag
    const posAttr = flagMesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const t = (vx + 0.72) / 1.45;
      posAttr.setZ(i, Math.sin(elapsed * 4.2 - t * 4.5) * 0.14 * t);
    }
    posAttr.needsUpdate = true;
    candleCenter.scale.y = 0.94 + Math.sin(elapsed * 7.5) * 0.08;
    wishLantern.scale.y = 0.95 + Math.sin(elapsed * 6.0) * 0.06;
  };

  return {
    shadowTex,
    spots: HOME_SPOTS,
    stair: RECT_STAIR,
    groundHeightAt,
    resolveObstacles,
    isInsideHouse,
    clipCameraPosition,
    setCutawayMode,
    setTimeMode,
    triggerInteraction,
    update,
  };
}
