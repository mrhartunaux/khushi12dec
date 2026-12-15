import * as THREE from 'three';
import {
  createAwningStripeTexture,
  createCityBuildingTexture,
  createCobblestoneTexture,
  createMemoryPhotoTexture,
  createRadialSoftTexture,
  createSignBannerTexture,
  createWetGrassTexture,
} from './parkTextures';

export interface SeatPose {
  x: number;
  z: number;
  rotY: number;
}

export interface ParkSpot {
  id: 'chai' | 'gazebo' | 'bench1' | 'bench2' | 'bench3' | 'swing' | 'pond';
  label: string;
  actionLabel: string;
  x: number;
  z: number;
  radius: number;
  seatA?: SeatPose;
  seatB?: SeatPose;
}

function makeBenchSeats(
  bx: number,
  bz: number,
  rotY: number,
  forwardOffset = 0.08,
  halfGap = 0.34,
): { seatA: SeatPose; seatB: SeatPose } {
  // Local +Z = (sin(rotY), cos(rotY)), Local +X = (cos(rotY), -sin(rotY))
  const sinR = Math.sin(rotY);
  const cosR = Math.cos(rotY);
  const cx = bx + sinR * forwardOffset;
  const cz = bz + cosR * forwardOffset;

  return {
    seatA: {
      x: cx - cosR * halfGap,
      z: cz + sinR * halfGap,
      rotY,
    },
    seatB: {
      x: cx + cosR * halfGap,
      z: cz - sinR * halfGap,
      rotY,
    },
  };
}

const bench1Seats = makeBenchSeats(-4.2, 3.4, Math.PI / 2, 0.08, 0.34);
const bench2Seats = makeBenchSeats(4.6, 3.4, -Math.PI / 2, 0.08, 0.34);
const bench3Seats = makeBenchSeats(-8.5, -1.5, 0, 0.08, 0.34);
const swingSeats = makeBenchSeats(-7.2, 6.4, 0.35, 0.04, 0.33);

export const PARK_SPOTS: ParkSpot[] = [
  {
    id: 'chai',
    label: 'Garden Chai Café ☕',
    actionLabel: 'Sip Warm Chai Together ☕',
    x: -6.5,
    z: -7.0,
    radius: 3.3,
  },
  {
    id: 'gazebo',
    label: 'Flower Gazebo 🌸',
    actionLabel: 'Hug in Flower Gazebo 💖',
    x: 11.0,
    z: -6.5,
    radius: 4.3,
  },
  {
    id: 'pond',
    label: 'Sunny Duck Pond 🦆',
    actionLabel: 'Wave & Feed Ducks 🦆',
    x: 6.8,
    z: -0.3,
    radius: 3.1,
  },
  {
    id: 'swing',
    label: 'Garden Swing 🌿',
    actionLabel: 'Swing Together 🌿',
    x: -7.2,
    z: 6.4,
    radius: 2.6,
    seatA: swingSeats.seatA,
    seatB: swingSeats.seatB,
  },
  {
    id: 'bench1',
    label: 'Walkway Bench',
    actionLabel: 'Sit Together on Bench 🪑',
    x: -4.2,
    z: 3.4,
    radius: 2.4,
    seatA: bench1Seats.seatA,
    seatB: bench1Seats.seatB,
  },
  {
    id: 'bench2',
    label: 'Sunny Bench',
    actionLabel: 'Sit Together on Bench 🪑',
    x: 4.6,
    z: 3.4,
    radius: 2.4,
    seatA: bench2Seats.seatA,
    seatB: bench2Seats.seatB,
  },
  {
    id: 'bench3',
    label: 'Meadow Bench',
    actionLabel: 'Sit Together on Bench 🪑',
    x: -8.5,
    z: -1.5,
    radius: 2.4,
    seatA: bench3Seats.seatA,
    seatB: bench3Seats.seatB,
  },
];

// Soft obstacle colliders so characters walk around ponds, benches, and carts cleanly
const CIRCLE_OBSTACLES: Array<{ x: number; z: number; r: number }> = [
  { x: 8.2, z: 2.2, r: 2.55 }, // Duck pond water basin
  { x: -4.2, z: 3.4, r: 0.92 }, // Bench 1 footprint
  { x: 4.6, z: 3.4, r: 0.92 }, // Bench 2 footprint
  { x: -8.5, z: -1.5, r: 0.92 }, // Bench 3 footprint
  { x: -7.2, z: 6.4, r: 0.95 }, // Swing footprint
];

export function resolveParkObstacles(x: number, z: number): { x: number; z: number } {
  let nx = THREE.MathUtils.clamp(x, -16.2, 16.2);
  let nz = THREE.MathUtils.clamp(z, -16.2, 16.2);

  // Chai stall counter box
  if (nx > -8.3 && nx < -4.7 && nz > -10.4 && nz < -7.9) {
    nz = -7.9;
  }

  // Push gently out of circular obstacles (pond, benches, swing)
  for (const obs of CIRCLE_OBSTACLES) {
    const dx = nx - obs.x;
    const dz = nz - obs.z;
    const dist = Math.hypot(dx, dz);
    if (dist < obs.r && dist > 0.001) {
      nx = obs.x + (dx / dist) * obs.r;
      nz = obs.z + (dz / dist) * obs.r;
    }
  }

  return { x: nx, z: nz };
}

export interface ParkWorldHandles {
  update: (delta: number, elapsed: number, focusX: number, focusZ: number) => void;
  shadowTex: THREE.CanvasTexture;
}

export function buildRainyParkWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): ParkWorldHandles {
  const grassTex = createWetGrassTexture(maxAnisotropy);
  const cobbleTex = createCobblestoneTexture(maxAnisotropy);
  const shadowTex = createRadialSoftTexture('rgba(16, 28, 18, 0.45)', 'rgba(16, 28, 18, 0)');
  const sunGlowTex = createRadialSoftTexture('rgba(255, 245, 195, 0.9)', 'rgba(255, 224, 130, 0)');

  // 0. Bright Sunny Blue Sky Dome + Glowing Golden Sun
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(74, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 horizon = vec3(0.76, 0.91, 0.99);
          vec3 zenith = vec3(0.28, 0.62, 0.94);
          gl_FragColor = vec4(mix(horizon, zenith, pow(h, 0.6)), 1.0);
        }
      `,
    }),
  );
  scene.add(skyDome);

  // Warm Golden Sun + Halo high in the sky
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xfff3b8 }),
  );
  sunDisc.position.set(22, 28, -32);
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sunGlowTex,
      color: 0xffe89c,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sunHalo.position.copy(sunDisc.position);
  sunHalo.scale.set(16, 16, 1);
  scene.add(sunDisc, sunHalo);

  // Fluffy Drifting White Clouds
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });
  const clouds: Array<{ group: THREE.Group; baseX: number; speed: number }> = [];
  for (let c = 0; c < 6; c++) {
    const cg = new THREE.Group();
    const puffs = [
      [0, 0, 0, 1.5],
      [1.2, -0.15, 0.1, 1.1],
      [-1.15, -0.2, -0.1, 1.05],
      [0.45, 0.45, -0.15, 0.95],
    ];
    puffs.forEach(([px, py, pz, pr]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cloudMat);
      m.scale.set(1.25, 0.72, 0.95);
      m.position.set(px, py, pz);
      cg.add(m);
    });
    const bx = -24 + c * 9.5;
    cg.position.set(bx, 18 + (c % 3) * 2.4, -26 - (c % 2) * 8);
    cg.scale.setScalar(1.1 + (c % 3) * 0.25);
    scene.add(cg);
    clouds.push({ group: cg, baseX: bx, speed: 0.35 + (c % 3) * 0.12 });
  }

  // 1. Lush Sunlit Park Meadow
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(115, 115),
    new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 3D Instanced Grass Tufts scattered across sunlit lawn
  const tuftGeo = new THREE.ConeGeometry(0.055, 0.22, 5);
  tuftGeo.translate(0, 0.11, 0);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x4ca644, roughness: 0.82 });
  const tuftCount = isSoftwareGl ? 180 : 380;
  const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  let placed = 0;
  for (let i = 0; i < 680 && placed < tuftCount; i++) {
    const gx = ((i * 193) % 340) / 10 - 17;
    const gz = ((i * 277) % 340) / 10 - 17;
    if (
      Math.abs(gx) < 3.4 ||
      (gz > -9.2 && gz < -3.8 && gx > -12.5 && gx < 14.5) ||
      Math.hypot(gx - 8.2, gz - 2.2) < 3.1
    ) {
      continue;
    }
    dummy.position.set(gx, 0, gz);
    dummy.rotation.y = (i % 7) * 0.9;
    dummy.scale.setScalar(0.75 + (i % 5) * 0.14);
    dummy.updateMatrix();
    tuftInst.setMatrixAt(placed, dummy.matrix);
    tintColor.setHSL(0.31, 0.52, 0.38 + (i % 4) * 0.04);
    tuftInst.setColorAt(placed, tintColor);
    placed++;
  }
  tuftInst.count = placed;
  tuftInst.computeBoundingSphere();
  scene.add(tuftInst);

  // 2. Warm Sunlit Sandstone Walkway + Garden Curbs
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    roughness: 0.78,
    metalness: 0.04,
  });

  const mainPath = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.03, 36), cobbleMat);
  mainPath.position.set(0, 0.015, 0);
  mainPath.receiveShadow = true;
  scene.add(mainPath);

  const crossPath = new THREE.Mesh(new THREE.BoxGeometry(28, 0.03, 4.6), cobbleMat);
  crossPath.position.set(1.5, 0.018, -6.5);
  crossPath.receiveShadow = true;
  scene.add(crossPath);

  const curbMat = new THREE.MeshStandardMaterial({ color: 0xd6cab9, roughness: 0.72 });
  for (const side of [-2.95, 2.95]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 36), curbMat);
    curb.position.set(side, 0.055, 0);
    curb.receiveShadow = true;
    scene.add(curb);
  }

  // 3. Sparkling Sunny Duck Pond with Stone Rim, Lily Pads & Swimming Mama + Baby Ducks!
  const pondX = 8.2;
  const pondZ = 2.2;
  const pondWater = new THREE.Mesh(
    new THREE.CircleGeometry(2.35, 36),
    new THREE.MeshPhysicalMaterial({
      color: 0x39a7d6,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    }),
  );
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(pondX, 0.035, pondZ);
  pondWater.receiveShadow = true;
  scene.add(pondWater);

  // Stone border around the duck pond
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xbcb3a4, roughness: 0.8 });
  for (let s = 0; s < 24; s++) {
    const a = (s / 24) * Math.PI * 2;
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (s % 3) * 0.04, 0), stoneMat);
    pebble.scale.set(1.1, 0.55, 1.0);
    pebble.position.set(pondX + Math.cos(a) * 2.42, 0.09, pondZ + Math.sin(a) * 2.42);
    pebble.rotation.y = a;
    pebble.castShadow = true;
    scene.add(pebble);
  }

  // Floating Lily Pads + Pink Lotus Flowers
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x3f9c42, roughness: 0.65 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xff85a8, roughness: 0.45 });
  [
    [pondX - 0.95, pondZ + 0.75, 0.28, true],
    [pondX + 1.05, pondZ - 0.8, 0.24, true],
    [pondX - 0.55, pondZ - 1.15, 0.22, false],
  ].forEach(([lx, lz, lr, hasFlower]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(lr as number, lr as number, 0.02, 14), lilyMat);
    pad.position.set(lx as number, 0.045, lz as number);
    scene.add(pad);
    if (hasFlower) {
      const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.12, 6), lotusMat);
      lotus.position.set(lx as number, 0.1, lz as number);
      lotus.rotation.x = Math.PI;
      scene.add(lotus);
    }
  });

  // Mama & Baby Ducks swimming in the sunny pond
  const makeDuck = (scale: number) => {
    const d = new THREE.Group();
    const duckMat = new THREE.MeshStandardMaterial({ color: 0xffd02b, roughness: 0.35 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf26822, roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), duckMat);
    body.scale.set(1.25, 0.85, 0.95);
    body.position.y = 0.09;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), duckMat);
    head.position.set(0.1, 0.21, 0);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.07, 8), beakMat);
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.19, 0.2, 0);
    d.add(body, head, beak);
    d.scale.setScalar(scale);
    return d;
  };
  const duck = makeDuck(1.0);
  const duckling = makeDuck(0.62);
  scene.add(duck, duckling);

  // 4. Classic Garden Lamp Posts (off during sunny daytime)
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x2d353a,
    roughness: 0.45,
    metalness: 0.6,
  });
  const glassDayMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf6ff,
    roughness: 0.15,
    transmission: 0.4,
    transparent: true,
    opacity: 0.85,
  });

  const lampPostCoords: Array<[number, number]> = [
    [-2.75, 8.5],
    [2.75, 8.5],
    [-2.75, 1.8],
    [2.75, 1.8],
    [-2.75, -4.4],
    [2.75, -4.4],
  ];
  lampPostCoords.forEach(([lx, lz]) => {
    const lamp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.45, 10), poleMat);
    base.position.y = 0.225;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 3.2, 10), poleMat);
    post.position.y = 2.0;
    post.castShadow = true;
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.4, 6), glassDayMat);
    housing.position.y = 3.72;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.24, 6), poleMat);
    cap.position.y = 4.02;
    lamp.add(base, post, housing, cap);
    lamp.position.set(lx, 0, lz);
    scene.add(lamp);
  });

  // 5. Festive Sunny Flower Bunting Banners overhead!
  const buntingColors = [0xff758f, 0xffd166, 0x70d6ff, 0xff9770, 0x9bf6ff];
  const stringLinks: Array<[THREE.Vector3, THREE.Vector3]> = [
    [new THREE.Vector3(-2.75, 3.65, 8.5), new THREE.Vector3(2.75, 3.65, 8.5)],
    [new THREE.Vector3(-2.75, 3.65, 1.8), new THREE.Vector3(2.75, 3.65, 1.8)],
    [new THREE.Vector3(-2.75, 3.65, -4.4), new THREE.Vector3(2.75, 3.65, -4.4)],
  ];
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x5c4f49 });
  stringLinks.forEach(([a, b]) => {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y -= 0.42;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.012, 6, false), wireMat));
    for (let s = 1; s < 10; s++) {
      const pt = curve.getPoint(s / 10);
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.16, 3),
        new THREE.MeshStandardMaterial({ color: buntingColors[s % buntingColors.length], roughness: 0.6 }),
      );
      flag.position.copy(pt).add(new THREE.Vector3(0, -0.07, 0));
      flag.rotation.x = Math.PI;
      scene.add(flag);
    }
  });

  // 6. Sunny Chai & Café Cart ("CHAI ☕")
  const chaiGroup = new THREE.Group();
  chaiGroup.position.set(-6.5, 0, -9.2);

  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x734932, roughness: 0.68 });
  const tealCartMat = new THREE.MeshStandardMaterial({ color: 0x269299, roughness: 0.48 });
  const awningTex = createAwningStripeTexture(maxAnisotropy);
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.55 });

  const cartBody = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.05, 1.35), tealCartMat);
  cartBody.position.y = 0.525;
  cartBody.castShadow = true;
  cartBody.receiveShadow = true;

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.1, 1.5), woodDarkMat);
  counterTop.position.y = 1.08;

  for (const px of [-1.25, 1.25]) {
    for (const pz of [-0.58, 0.58]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.65, 8), poleMat);
      pillar.position.set(px, 1.9, pz);
      chaiGroup.add(pillar);
    }
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.12, 1.95), awningMat);
  roof.position.y = 2.75;
  roof.rotation.x = 0.1;
  roof.castShadow = true;

  const chaiSignTex = createSignBannerTexture('CHAI ☕', 'Sunny Café Cart', '#f5ab3d', '#241208', maxAnisotropy);
  const chaiSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.5, 0.08),
    new THREE.MeshStandardMaterial({ map: chaiSignTex, roughness: 0.42 }),
  );
  chaiSign.position.set(0, 2.55, 1.02);

  const kettle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.2, 0.3, 12),
    new THREE.MeshStandardMaterial({ color: 0xd9dfe8, metalness: 0.85, roughness: 0.2 }),
  );
  kettle.position.set(-0.42, 1.28, 0.1);
  chaiGroup.add(cartBody, counterTop, roof, chaiSign, kettle);

  const cupMat = new THREE.MeshStandardMaterial({ color: 0xc97447, roughness: 0.65 });
  for (let c = 0; c < 4; c++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.11, 8), cupMat);
    cup.position.set(0.2 + c * 0.2, 1.18, 0.22);
    chaiGroup.add(cup);
  }
  scene.add(chaiGroup);

  // Rising Chai Steam Puffs
  const steamPuffs: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), steamMat.clone());
    puff.position.set(-6.92, 1.48, -9.1);
    scene.add(puff);
    steamPuffs.push({ mesh: puff, phase: i * 0.38 });
  }

  // 7. Sunlit White Flower Gazebo ("Khushi ♥ Harshit")
  const gazebo = new THREE.Group();
  gazebo.position.set(11.0, 0, -6.5);

  const whiteWoodMat = new THREE.MeshStandardMaterial({ color: 0xf8f4ee, roughness: 0.45 });
  const gazeboDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.7, 0.26, 8), whiteWoodMat);
  gazeboDeck.position.y = 0.13;
  gazeboDeck.receiveShadow = true;
  gazebo.add(gazeboDeck);

  const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 2.2), whiteWoodMat);
  stepMesh.position.set(-3.7, 0.07, 0);
  gazebo.add(stepMesh);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.85, 10), whiteWoodMat);
    col.position.set(Math.cos(angle) * 3.15, 1.55, Math.sin(angle) * 3.15);
    col.castShadow = true;
    gazebo.add(col);
  }

  for (let i = 0; i < 8; i++) {
    if (i === 3 || i === 4) continue;
    const a1 = (i / 8) * Math.PI * 2;
    const a2 = ((i + 1) / 8) * Math.PI * 2;
    const mx = ((Math.cos(a1) + Math.cos(a2)) * 0.5) * 3.15;
    const mz = ((Math.sin(a1) + Math.sin(a2)) * 0.5) * 3.15;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.1, 0.1), whiteWoodMat);
    rail.position.set(mx, 0.92, mz);
    rail.rotation.y = -(a1 + a2) * 0.5 + Math.PI / 2;
    gazebo.add(rail);

    for (let s = 1; s <= 4; s++) {
      const t = s / 5;
      const sx = THREE.MathUtils.lerp(Math.cos(a1), Math.cos(a2), t) * 3.15;
      const sz = THREE.MathUtils.lerp(Math.sin(a1), Math.sin(a2), t) * 3.15;
      const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), whiteWoodMat);
      spindle.position.set(sx, 0.56, sz);
      gazebo.add(spindle);
    }
  }

  // Cheerful rosewood-shingle Gazebo Roof + Golden Spire + Pink Flower Garland
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9c4153, roughness: 0.58 });
  const gazeboRoof = new THREE.Mesh(new THREE.ConeGeometry(3.88, 1.55, 8), roofMat);
  gazeboRoof.position.y = 3.7;
  gazeboRoof.castShadow = true;
  const upperCupola = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.75, 8), roofMat);
  upperCupola.position.y = 4.65;
  const spire = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd170, metalness: 0.85, roughness: 0.2 }),
  );
  spire.position.y = 5.1;
  gazebo.add(gazeboRoof, upperCupola, spire);

  // Pink & yellow flower garland around Gazebo eaves
  const garlandColors = [0xff85a1, 0xffd166, 0xffa6c1];
  for (let b = 0; b < 24; b++) {
    const ba = (b / 24) * Math.PI * 2;
    const blossom = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 6, 6),
      new THREE.MeshStandardMaterial({ color: garlandColors[b % garlandColors.length], roughness: 0.6 }),
    );
    blossom.position.set(Math.cos(ba) * 3.45, 2.92, Math.sin(ba) * 3.45);
    gazebo.add(blossom);
  }

  const gazeboBannerTex = createSignBannerTexture(
    'Khushi ♥ Harshit',
    '12 Dec 2026 · Forever',
    '#fff5f7',
    '#8c2339',
    maxAnisotropy,
  );
  const gazeboBanner = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 0.62, 0.1),
    new THREE.MeshStandardMaterial({ map: gazeboBannerTex, roughness: 0.45 }),
  );
  gazeboBanner.position.set(-3.05, 2.65, 0);
  gazeboBanner.rotation.y = -Math.PI / 2;
  gazebo.add(gazeboBanner);

  // 4 Sunny Memory Polaroid Frames inside Gazebo
  const memoryCaptions = ['Sunny Walk', '12 Dec 2026', 'Forever Us', 'Harshit ♥ Khushi'];
  memoryCaptions.forEach((cap, idx) => {
    const tex = createMemoryPhotoTexture(cap, '#e05a6d', maxAnisotropy);
    const frame = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.8),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
    );
    const a = (idx - 1.5) * 0.55;
    frame.position.set(Math.cos(a) * 2.65, 1.92, Math.sin(a) * 2.65);
    frame.rotation.y = -a - Math.PI / 2;
    gazebo.add(frame);
  });
  scene.add(gazebo);

  // 8. Properly Oriented Park Benches (Matching exact seatA/seatB poses!)
  const benchPositions: Array<{ x: number; z: number; rotY: number }> = [
    { x: -4.2, z: 3.4, rotY: Math.PI / 2 },
    { x: 4.6, z: 3.4, rotY: -Math.PI / 2 },
    { x: -8.5, z: -1.5, rotY: 0 },
  ];

  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x995f3c, roughness: 0.65 });
  benchPositions.forEach((bp) => {
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.58), benchWoodMat);
    seat.position.y = 0.45;
    seat.castShadow = true;
    seat.receiveShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, 0.08), benchWoodMat);
    back.position.set(0, 0.77, -0.25);
    back.rotation.x = -0.14;
    back.castShadow = true;

    for (const lx of [-0.74, 0.74]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.52), poleMat);
      leg.position.set(lx, 0.225, 0);
      bench.add(leg);
    }
    bench.add(seat, back);
    bench.position.set(bp.x, 0, bp.z);
    bench.rotation.y = bp.rotY;
    scene.add(bench);
  });

  // 8b. Interactive 2-Seater Garden Swing!
  const swingGroup = new THREE.Group();
  swingGroup.position.set(-7.2, 0, 6.4);
  swingGroup.rotation.y = 0.35;

  for (const sx of [-0.95, 0.95]) {
    const postF = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.35, 8), woodDarkMat);
    postF.position.set(sx, 1.12, 0.45);
    postF.rotation.x = -0.18;
    postF.castShadow = true;
    const postB = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.35, 8), woodDarkMat);
    postB.position.set(sx, 1.12, -0.45);
    postB.rotation.x = 0.18;
    postB.castShadow = true;
    swingGroup.add(postF, postB);
  }
  const topBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.25, 10), woodDarkMat);
  topBeam.rotation.z = Math.PI / 2;
  topBeam.position.y = 2.25;
  topBeam.castShadow = true;
  swingGroup.add(topBeam);

  const swingPivot = new THREE.Group();
  swingPivot.position.set(0, 2.22, 0);
  const chainMat = new THREE.MeshStandardMaterial({ color: 0x8b95a5, metalness: 0.8, roughness: 0.3 });
  for (const cx of [-0.74, 0.74]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.72, 6), chainMat);
    rod.position.set(cx, -0.86, 0);
    swingPivot.add(rod);
  }
  const swingSeat = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.56), benchWoodMat);
  swingSeat.position.y = -1.74;
  swingSeat.castShadow = true;
  const swingBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.45, 0.07), benchWoodMat);
  swingBack.position.set(0, -1.48, -0.24);
  swingBack.rotation.x = -0.12;
  swingPivot.add(swingSeat, swingBack);
  swingGroup.add(swingPivot);
  scene.add(swingGroup);

  // Sunny Photo Signboards along walkway
  const boardInfos = [
    { x: -3.2, z: 5.5, rotY: 0.35, cap: 'Sunny Park Walk' },
    { x: 3.2, z: 5.5, rotY: -0.35, cap: 'Harshit ♥ Khushi' },
  ];
  boardInfos.forEach((b) => {
    const board = new THREE.Group();
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.38, 0.12), woodDarkMat);
    post.position.y = 0.69;
    const picTex = createMemoryPhotoTexture(b.cap, '#e05a6d', maxAnisotropy);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.98, 0.06),
      [
        woodDarkMat,
        woodDarkMat,
        woodDarkMat,
        woodDarkMat,
        new THREE.MeshBasicMaterial({ map: picTex }),
        woodDarkMat,
      ],
    );
    frame.position.y = 1.32;
    board.add(post, frame);
    board.position.set(b.x, 0, b.z);
    board.rotation.y = b.rotY;
    scene.add(board);
  });

  // 9. Sunlit Green & Cherry-Blossom Trees + Colorful Flowerbeds
  const treeCoords: Array<[number, number, number, boolean]> = [
    [-7.5, 10.5, 1.15, true],
    [7.2, 10.5, 1.2, false],
    [-10.5, 5.5, 1.05, false],
    [11.2, 6.2, 1.18, true],
    [-12.5, -3.5, 1.18, false],
    [-11.8, -11.5, 1.28, true],
    [-1.5, -13.0, 1.18, false],
    [5.8, -13.2, 1.22, true],
    [15.8, -12.0, 1.12, false],
    [16.5, -1.5, 1.22, true],
    [-6.2, -13.5, 1.05, false],
    [14.2, 7.2, 1.08, false],
    [-15.5, 9.5, 1.3, true],
    [15.2, 11.0, 1.25, false],
  ];

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4832, roughness: 0.88 });
  const leafMatA = new THREE.MeshStandardMaterial({ color: 0x3f9142, roughness: 0.78 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: 0x52ad50, roughness: 0.78 });
  const sakuraMat = new THREE.MeshStandardMaterial({ color: 0xf7a8be, roughness: 0.75 });

  treeCoords.forEach(([tx, tz, scale, isSakura], i) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 2.2, 8), trunkMat);
    trunk.position.y = 1.1;
    trunk.castShadow = true;

    const matMain = isSakura ? sakuraMat : i % 2 === 0 ? leafMatA : leafMatB;
    const matAlt = isSakura ? sakuraMat : leafMatB;
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 10), matMain);
    c1.position.y = 2.7;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.92, 10, 8), matAlt);
    c2.position.set(0.58, 2.4, 0.36);
    const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.86, 10, 8), matMain);
    c3.position.set(-0.55, 2.46, -0.34);

    tree.add(trunk, c1, c2, c3);
    tree.position.set(tx, 0, tz);
    tree.scale.setScalar(scale);
    scene.add(tree);
  });

  const bushCoords: Array<[number, number]> = [
    [-4.2, 7.5],
    [4.4, 7.2],
    [-4.5, -1.2],
    [4.2, -1.5],
    [7.2, -9.8],
    [-3.5, -9.8],
    [3.8, 9.8],
    [-3.8, 9.8],
  ];
  const flowerPalette = [0xff5d8f, 0xffbe0b, 0xff758f, 0xb583ff];
  bushCoords.forEach(([bx, bz], idx) => {
    const bush = new THREE.Group();
    const main = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), leafMatB);
    main.scale.set(1.32, 0.8, 1.18);
    main.position.y = 0.32;
    bush.add(main);
    const fMat = new THREE.MeshStandardMaterial({
      color: flowerPalette[idx % flowerPalette.length],
      roughness: 0.55,
    });
    for (let f = 0; f < 6; f++) {
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), fMat);
      bloom.position.set(
        Math.cos(f * 1.05) * 0.44,
        0.44 + (f % 2) * 0.14,
        Math.sin(f * 1.05) * 0.38,
      );
      bush.add(bloom);
    }
    bush.position.set(bx, 0, bz);
    scene.add(bush);
  });

  // White Garden Picket Fence around perimeter
  const fenceRadius = 18.5;
  const railGeo = new THREE.BoxGeometry(37, 0.08, 0.08);
  const picketGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.05, 6);
  const picketPositions: Array<[number, number]> = [];
  for (let p = -18; p <= 18; p += 1.4) {
    picketPositions.push([p, -fenceRadius], [p, fenceRadius], [-fenceRadius, p], [fenceRadius, p]);
  }
  const picketInst = new THREE.InstancedMesh(picketGeo, whiteWoodMat, picketPositions.length);
  picketPositions.forEach(([px, pz], idx) => {
    dummy.position.set(px, 0.525, pz);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    picketInst.setMatrixAt(idx, dummy.matrix);
  });
  picketInst.computeBoundingSphere();
  scene.add(picketInst);

  for (const side of [-fenceRadius, fenceRadius]) {
    const barTop = new THREE.Mesh(railGeo, whiteWoodMat);
    barTop.position.set(0, 0.98, side);
    scene.add(barTop);

    const barSide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 37), whiteWoodMat);
    barSide.position.set(side, 0.98, 0);
    scene.add(barSide);
  }

  // 10. Crisp Daylight City Skyline Ring in the distance
  for (let b = 0; b < 22; b++) {
    const angle = (b / 22) * Math.PI * 2;
    const dist = 31 + (b % 3) * 5.5;
    const w = 4.2 + (b % 4) * 1.3;
    const h = 14 + (b % 5) * 4.5;
    const bTex = createCityBuildingTexture(maxAnisotropy, b + 1);
    const bMat = new THREE.MeshStandardMaterial({
      map: bTex,
      roughness: 0.75,
      metalness: 0.1,
    });
    const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bMat);
    building.position.set(Math.cos(angle) * dist, h * 0.5 - 0.2, Math.sin(angle) * dist);
    building.lookAt(0, h * 0.5, 0);
    scene.add(building);
  }

  // 11. Fluttering Sunny Park Butterflies over flowers & pond
  const butterflies: Array<{
    group: THREE.Group;
    wingL: THREE.Mesh;
    wingR: THREE.Mesh;
    cx: number;
    cz: number;
    phase: number;
  }> = [];
  const wingGeo = new THREE.PlaneGeometry(0.11, 0.14);
  for (let i = 0; i < 10; i++) {
    const bGroup = new THREE.Group();
    const bMat = new THREE.MeshBasicMaterial({
      color: flowerPalette[i % flowerPalette.length],
      side: THREE.DoubleSide,
    });
    const wingL = new THREE.Mesh(wingGeo, bMat);
    wingL.position.x = -0.05;
    const wingR = new THREE.Mesh(wingGeo, bMat);
    wingR.position.x = 0.05;
    bGroup.add(wingL, wingR);
    const [bx, bz] = bushCoords[i % bushCoords.length];
    bGroup.position.set(bx, 1.05, bz);
    scene.add(bGroup);
    butterflies.push({ group: bGroup, wingL, wingR, cx: bx, cz: bz, phase: i * 0.9 });
  }

  const update = (_delta: number, elapsed: number) => {
    // Drift clouds gently across sunny sky
    clouds.forEach((c) => {
      c.group.position.x = ((c.baseX + elapsed * c.speed + 35) % 70) - 35;
    });

    // Gentle swing rock
    swingPivot.rotation.x = Math.sin(elapsed * 1.6) * 0.15;

    // Mama & baby duck swimming gently around the pond
    const da = elapsed * 0.48;
    const dx = pondX + Math.cos(da) * 1.15;
    const dz = pondZ + Math.sin(da) * 0.95;
    duck.position.set(dx, 0.03 + Math.sin(elapsed * 2.5) * 0.01, dz);
    duck.rotation.y = -da + Math.PI / 2;

    const d2a = da - 0.55;
    duckling.position.set(
      pondX + Math.cos(d2a) * 1.05,
      0.03 + Math.sin(elapsed * 3.0) * 0.008,
      pondZ + Math.sin(d2a) * 0.85,
    );
    duckling.rotation.y = -d2a + Math.PI / 2;

    // Butterflies fluttering playfully
    butterflies.forEach((bf) => {
      const t = elapsed * 1.5 + bf.phase;
      bf.group.position.set(
        bf.cx + Math.cos(t) * 0.75,
        1.0 + Math.sin(t * 2.1) * 0.25,
        bf.cz + Math.sin(t * 0.8) * 0.75,
      );
      bf.group.rotation.y = -t;
      const flap = Math.sin(elapsed * 16 + bf.phase) * 0.85;
      bf.wingL.rotation.y = flap;
      bf.wingR.rotation.y = -flap;
    });

    // Chai kettle steam puffs
    steamPuffs.forEach((p, idx) => {
      const t = (elapsed * 0.55 + p.phase) % 1;
      p.mesh.position.y = 1.48 + t * 1.1;
      p.mesh.position.x = -6.92 + Math.sin(elapsed * 2 + idx) * 0.08;
      p.mesh.scale.setScalar(0.65 + t * 1.4);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.42;
    });
  };

  return { update, shadowTex };
}
