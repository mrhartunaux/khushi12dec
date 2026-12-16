import * as THREE from 'three';
import { createRadialSoftTexture, createSignBannerTexture } from './parkTextures';

export const COURT_HALF_W = 3.2; // x in [-3.2, 3.2] (6.4m wide)
export const COURT_HALF_L = 5.4; // z in [-5.4, 5.4] (10.8m long)
export const NET_TOP_Y = 2.08;
export const NET_BOTTOM_Y = 1.18;
export const BALL_RADIUS = 0.22;

export interface VolleyballBotRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
}

export interface VolleyballWorldHandle {
  ballGroup: THREE.Group;
  ballMesh: THREE.Mesh;
  ballShadow: THREE.Mesh;
  landingRing: THREE.Mesh;
  shadowTex: THREE.Texture;
  bots: [VolleyballBotRig, VolleyballBotRig];
  setBotsVisible: (visible: boolean) => void;
  updateScoreboard: (leftLabel: string, leftScore: number, rightLabel: string, rightScore: number) => void;
  update: (
    delta: number,
    elapsed: number,
    ballX: number,
    ballY: number,
    ballZ: number,
    predX: number,
    predZ: number,
    showLandingRing: boolean,
    inHitZone?: boolean,
  ) => void;
  disposeExtra: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createBeachSandTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#edd09f');
    grad.addColorStop(0.5, '#e7c58f');
    grad.addColorStop(1, '#dfc089');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle wind-blown beach ripples
    ctx.strokeStyle = 'rgba(196, 152, 92, 0.2)';
    ctx.lineWidth = 3;
    for (let y = 12; y < 512; y += 26) {
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 32) {
        const py = y + Math.sin((x / 512) * Math.PI * 4 + y * 0.1) * 4;
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }

    // Fine mineral sand grains
    for (let i = 0; i < 3200; i++) {
      const x = (i * 193 + 17) % 512;
      const y = (i * 317 + 41) % 512;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(255, 245, 224, 0.35)'
          : i % 3 === 1
            ? 'rgba(176, 134, 80, 0.25)'
            : 'rgba(218, 178, 120, 0.3)';
      ctx.fillRect(x, y, 2, 2);
    }
  }
  return finalizeTexture(canvas, anisotropy, 18, 18);
}

function createOceanWaterTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#1e88a8');
    grad.addColorStop(0.6, '#28a9c4');
    grad.addColorStop(1, '#5cd1dc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 180; i++) {
      const x = (i * 149) % 512;
      const y = (i * 89) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 238, 198, 0.22)' : 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.ellipse(x, y, 22 + (i % 18), 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(canvas, anisotropy, 10, 6);
}

function createVolleyballTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const panelColors = ['#fff6ec', '#e5536b', '#4197d4', '#fff6ec', '#f2b84b', '#4197d4'];
    const sliceW = 512 / panelColors.length;
    panelColors.forEach((col, idx) => {
      ctx.fillStyle = col;
      ctx.fillRect(idx * sliceW, 0, sliceW + 1, 256);

      ctx.strokeStyle = 'rgba(42, 32, 36, 0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(idx * sliceW, 0);
      ctx.lineTo(idx * sliceW, 256);
      ctx.stroke();
    });

    // Horizontal stitched seam bands
    ctx.strokeStyle = 'rgba(42, 32, 36, 0.28)';
    ctx.lineWidth = 4;
    for (const sy of [68, 188]) {
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(512, sy);
      ctx.stroke();
    }
  }
  return finalizeTexture(canvas, anisotropy);
}

function createNetMeshTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 128);
    ctx.strokeStyle = 'rgba(250, 246, 238, 0.9)';
    ctx.lineWidth = 2.6;
    const step = 16;
    for (let x = 0; x <= 256; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    for (let y = 0; y <= 128; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  }
  return finalizeTexture(canvas, anisotropy, 12, 2);
}

function createSunsetSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#3665a8');
    grad.addColorStop(0.32, '#5e88be');
    grad.addColorStop(0.56, '#d9917e');
    grad.addColorStop(0.76, '#f6bb7d');
    grad.addColorStop(1, '#ffe3aa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawScoreboardCanvas(
  canvas: HTMLCanvasElement,
  leftLabel: string,
  leftScore: number,
  rightLabel: string,
  rightScore: number,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#1f1924';
  ctx.fillRect(0, 0, 512, 224);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 208);

  ctx.fillStyle = '#e8c48b';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUNSET BEACH VOLLEYBALL', 256, 40);

  // Left card
  ctx.fillStyle = '#2d2336';
  ctx.beginPath();
  ctx.roundRect(26, 62, 206, 134, 14);
  ctx.fill();
  ctx.fillStyle = '#f7a5b5';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(leftLabel, 129, 98);
  ctx.fillStyle = '#faf6ee';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText(String(leftScore), 129, 172);

  // Right card
  ctx.fillStyle = '#2d2336';
  ctx.beginPath();
  ctx.roundRect(280, 62, 206, 134, 14);
  ctx.fill();
  ctx.fillStyle = '#92cdf7';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(rightLabel, 383, 98);
  ctx.fillStyle = '#faf6ee';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText(String(rightScore), 383, 172);

  ctx.fillStyle = '#d4af37';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(':', 256, 152);
}

function buildBeachBot(
  variant: 'leo' | 'maya',
  shadowTex: THREE.Texture,
): VolleyballBotRig {
  const isLeo = variant === 'leo';
  const root = new THREE.Group();

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const bodyPivot = new THREE.Group();
  if (!isLeo) bodyPivot.scale.setScalar(0.95);
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: isLeo ? 0xd99b76 : 0xe3a884,
    roughness: 0.62,
  });
  const jerseyMat = new THREE.MeshStandardMaterial({
    color: isLeo ? 0x2c78b8 : 0xe57e38,
    roughness: 0.72,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: isLeo ? 0x1c2b3d : 0x26293a,
    roughness: 0.78,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isLeo ? 0x3a261d : 0x45281c,
    roughness: 0.65,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: isLeo ? 0xf7f2e8 : 0xffd166,
    roughness: 0.4,
  });

  const makeLeg = (xOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.72, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.34, 12), shortsMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.34, 0);
    legGroup.add(kneeGroup);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.32, 12), skinMat);
    calf.position.y = -0.16;
    calf.castShadow = true;
    kneeGroup.add(calf);

    const sandal = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.044, 0.08, 4, 10),
      new THREE.MeshStandardMaterial({ color: isLeo ? 0x296296 : 0xf2a65a, roughness: 0.55 }),
    );
    sandal.rotation.x = Math.PI / 2;
    sandal.scale.set(1, 1, 0.75);
    sandal.position.set(0, -0.335, 0.04);
    kneeGroup.add(sandal);

    return { legGroup, kneeGroup };
  };

  const leftLegData = makeLeg(-0.095);
  const rightLegData = makeLeg(0.095);
  bodyPivot.add(leftLegData.legGroup, rightLegData.legGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.145, 0.52, 16), jerseyMat);
  torso.position.y = 0.97;
  torso.scale.set(1.05, 1, 0.74);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const stripeBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.168, 0.166, 0.1, 16),
    new THREE.MeshStandardMaterial({ color: 0xfff5e6, roughness: 0.7 }),
  );
  stripeBand.position.y = 0.98;
  stripeBand.scale.set(1.05, 1, 0.75);
  bodyPivot.add(stripeBand);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.12, 10), skinMat);
  neck.position.y = 1.28;
  bodyPivot.add(neck);

  const makeArm = (xOffset: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOffset, 1.18, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), jerseyMat);
    const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.41, 10), skinMat);
    armMesh.position.y = -0.21;
    armMesh.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), skinMat);
    hand.position.y = -0.44;
    armGroup.add(shoulder, armMesh, hand);
    return armGroup;
  };
  const leftArm = makeArm(-0.21);
  const rightArm = makeArm(0.21);
  bodyPivot.add(leftArm, rightArm);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0);
  bodyPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 16), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Sporty sunglasses + cap/visor
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x161822, roughness: 0.15, metalness: 0.4 });
  for (const s of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.042, 0.025), glassMat);
    lens.position.set(s * 0.05, 0.015, 0.165);
    headGroup.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.014, 0.02), glassMat);
  bridge.position.set(0, 0.02, 0.168);
  headGroup.add(bridge);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.006, 6, 10, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x9b453c }),
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.045, 0.166);
  headGroup.add(smile);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCap.rotation.x = -0.32;
  hairCap.position.y = 0.01;
  headGroup.add(hairCap);

  if (!isLeo) {
    const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 10), hairMat);
    ponytail.position.set(0, 0.0, -0.2);
    ponytail.rotation.x = -2.25;
    headGroup.add(ponytail);
  }

  const visorBand = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.018, 6, 18), visorMat);
  visorBand.rotation.x = Math.PI / 2 - 0.15;
  visorBand.position.set(0, 0.068, 0);
  headGroup.add(visorBand);

  const visorBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.19, 0.012, 16, 1, false, -0.85, 1.7),
    visorMat,
  );
  visorBrim.position.set(0, 0.058, 0.075);
  visorBrim.rotation.x = 0.16;
  headGroup.add(visorBrim);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg: leftLegData.legGroup,
    rightLeg: rightLegData.legGroup,
    leftKnee: leftLegData.kneeGroup,
    rightKnee: rightLegData.kneeGroup,
  };
}

export function animateBeachBot(
  bot: VolleyballBotRig,
  elapsed: number,
  isMoving: boolean,
  action: 'idle' | 'bump' | 'jump' | 'celebrate',
) {
  if (action === 'bump') {
    bot.bodyPivot.position.y = THREE.MathUtils.lerp(bot.bodyPivot.position.y, -0.08, 0.25);
    bot.bodyPivot.rotation.x = THREE.MathUtils.lerp(bot.bodyPivot.rotation.x, 0.2, 0.25);
    bot.leftLeg.rotation.x = -0.32;
    bot.rightLeg.rotation.x = -0.32;
    bot.leftKnee.rotation.x = 0.5;
    bot.rightKnee.rotation.x = 0.5;
    bot.leftArm.rotation.x = THREE.MathUtils.lerp(bot.leftArm.rotation.x, -1.2, 0.28);
    bot.rightArm.rotation.x = THREE.MathUtils.lerp(bot.rightArm.rotation.x, -1.2, 0.28);
    bot.leftArm.rotation.z = THREE.MathUtils.lerp(bot.leftArm.rotation.z, 0.28, 0.28);
    bot.rightArm.rotation.z = THREE.MathUtils.lerp(bot.rightArm.rotation.z, -0.28, 0.28);
  } else if (action === 'jump') {
    bot.bodyPivot.position.y = THREE.MathUtils.lerp(bot.bodyPivot.position.y, 0.04, 0.25);
    bot.bodyPivot.rotation.x = THREE.MathUtils.lerp(bot.bodyPivot.rotation.x, 0.08, 0.25);
    bot.leftLeg.rotation.x = -0.22;
    bot.rightLeg.rotation.x = -0.22;
    bot.leftKnee.rotation.x = 0.65;
    bot.rightKnee.rotation.x = 0.65;
    bot.leftArm.rotation.x = THREE.MathUtils.lerp(bot.leftArm.rotation.x, -2.55, 0.28);
    bot.rightArm.rotation.x = THREE.MathUtils.lerp(bot.rightArm.rotation.x, -2.7, 0.28);
    bot.leftArm.rotation.z = -0.18;
    bot.rightArm.rotation.z = 0.18;
  } else if (action === 'celebrate') {
    bot.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 7.5)) * 0.14;
    bot.bodyPivot.rotation.x = 0;
    bot.leftLeg.rotation.x = 0;
    bot.rightLeg.rotation.x = 0;
    bot.leftKnee.rotation.x = 0;
    bot.rightKnee.rotation.x = 0;
    bot.leftArm.rotation.x = -2.65;
    bot.rightArm.rotation.x = -2.65;
    bot.leftArm.rotation.z = -0.25 + Math.sin(elapsed * 9) * 0.2;
    bot.rightArm.rotation.z = 0.25 - Math.sin(elapsed * 9) * 0.2;
  } else if (isMoving) {
    const stride = Math.sin(elapsed * 10);
    bot.bodyPivot.position.y = Math.abs(Math.cos(elapsed * 10)) * 0.035;
    bot.bodyPivot.rotation.x = 0.08;
    bot.leftLeg.rotation.x = stride * 0.48;
    bot.rightLeg.rotation.x = -stride * 0.48;
    bot.leftKnee.rotation.x = Math.max(0, -stride) * 0.45;
    bot.rightKnee.rotation.x = Math.max(0, stride) * 0.45;
    bot.leftArm.rotation.x = -stride * 0.36;
    bot.rightArm.rotation.x = stride * 0.36;
    bot.leftArm.rotation.z = -0.14;
    bot.rightArm.rotation.z = 0.14;
  } else {
    bot.bodyPivot.position.y = THREE.MathUtils.lerp(
      bot.bodyPivot.position.y,
      -0.03 + Math.sin(elapsed * 4) * 0.015,
      0.2,
    );
    bot.bodyPivot.rotation.x = THREE.MathUtils.lerp(bot.bodyPivot.rotation.x, 0.1, 0.18);
    bot.leftLeg.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.rotation.x, -0.18, 0.18);
    bot.rightLeg.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.rotation.x, -0.18, 0.18);
    bot.leftKnee.rotation.x = THREE.MathUtils.lerp(bot.leftKnee.rotation.x, 0.32, 0.18);
    bot.rightKnee.rotation.x = THREE.MathUtils.lerp(bot.rightKnee.rotation.x, 0.32, 0.18);
    bot.leftArm.rotation.x = THREE.MathUtils.lerp(bot.leftArm.rotation.x, -0.75, 0.18);
    bot.rightArm.rotation.x = THREE.MathUtils.lerp(bot.rightArm.rotation.x, -0.75, 0.18);
    bot.leftArm.rotation.z = THREE.MathUtils.lerp(bot.leftArm.rotation.z, 0.22, 0.18);
    bot.rightArm.rotation.z = THREE.MathUtils.lerp(bot.rightArm.rotation.z, -0.22, 0.18);
  }
}

export function buildVolleyballWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  _isSoftwareGl: boolean,
): VolleyballWorldHandle {
  const shadowTex = createRadialSoftTexture('rgba(32, 20, 12, 0.56)', 'rgba(32, 20, 12, 0)');
  const sandTex = createBeachSandTexture(maxAnisotropy);
  const oceanTex = createOceanWaterTexture(maxAnisotropy);
  const ballTex = createVolleyballTexture(maxAnisotropy);
  const netTex = createNetMeshTexture(maxAnisotropy);
  const skyTex = createSunsetSkyTexture();

  // 1. Sunset Sky Dome & Glowing Sun on Ocean Horizon
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(78, 32, 24),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
  );
  scene.add(skyDome);

  const sunOrb = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xffe49e, fog: false }),
  );
  sunOrb.position.set(0, 6.2, -56);
  scene.add(sunOrb);

  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialSoftTexture('rgba(255, 212, 130, 0.6)', 'rgba(255, 160, 90, 0)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sunHalo.scale.set(22, 22, 1);
  sunHalo.position.set(0, 6.2, -55);
  scene.add(sunHalo);

  // 2. Vast Beach Sand Shore + Shimmering Turquoise Ocean beyond the far side
  const sandGround = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 64),
    new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.92, metalness: 0.02 }),
  );
  sandGround.rotation.x = -Math.PI / 2;
  sandGround.position.set(0, 0, 12);
  sandGround.receiveShadow = true;
  scene.add(sandGround);

  const oceanMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 62),
    new THREE.MeshStandardMaterial({
      map: oceanTex,
      roughness: 0.22,
      metalness: 0.25,
    }),
  );
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(0, -0.05, -42);
  scene.add(oceanMesh);

  const shoreFoam = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 1.1),
    new THREE.MeshBasicMaterial({
      color: 0xfff8eb,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  shoreFoam.rotation.x = -Math.PI / 2;
  shoreFoam.position.set(0, 0.015, -14.2);
  scene.add(shoreFoam);

  // 3. Crisp Court Boundary Lines (slightly raised y = 0.022 with polygonOffset so zero Z-fighting)
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ef,
    roughness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const lineW = 0.09;
  const sideLineGeo = new THREE.BoxGeometry(lineW, 0.014, COURT_HALF_L * 2 + lineW);
  const endLineGeo = new THREE.BoxGeometry(COURT_HALF_W * 2 + lineW, 0.014, lineW);
  const attackLineGeo = new THREE.BoxGeometry(COURT_HALF_W * 2, 0.01, 0.06);

  for (const sx of [-COURT_HALF_W, COURT_HALF_W]) {
    const line = new THREE.Mesh(sideLineGeo, lineMat);
    line.position.set(sx, 0.012, 0);
    line.receiveShadow = true;
    scene.add(line);
  }
  for (const sz of [-COURT_HALF_L, COURT_HALF_L]) {
    const line = new THREE.Mesh(endLineGeo, lineMat);
    line.position.set(0, 0.012, sz);
    line.receiveShadow = true;
    scene.add(line);
  }
  // Subtle attack / 3m reference lines + center shadow tape under net
  for (const az of [-1.85, 0, 1.85]) {
    const line = new THREE.Mesh(attackLineGeo, lineMat);
    line.position.set(0, 0.01, az);
    line.receiveShadow = true;
    scene.add(line);
  }

  // Subtle tinted sand inside the court rectangle for clear spatial contrast
  const courtFill = new THREE.Mesh(
    new THREE.PlaneGeometry(COURT_HALF_W * 2 - 0.1, COURT_HALF_L * 2 - 0.1),
    new THREE.MeshStandardMaterial({
      color: 0xf4d8a8,
      roughness: 0.94,
      transparent: true,
      opacity: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: 1,
    }),
  );
  courtFill.rotation.x = -Math.PI / 2;
  courtFill.position.y = 0.008;
  courtFill.receiveShadow = true;
  scene.add(courtFill);

  // 4. Multi-part Volleyball Net Assembly at z = 0
  const netGroup = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xd4dbe2,
    metalness: 0.72,
    roughness: 0.28,
  });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xa62d3f, roughness: 0.6 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.55 });
  const antennaMat = new THREE.MeshStandardMaterial({ color: 0xe6485e, roughness: 0.4 });

  for (const side of [-1, 1]) {
    const px = side * (COURT_HALF_W + 0.34);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 2.38, 12), postMat);
    pole.position.set(px, 1.19, 0);
    pole.castShadow = true;
    netGroup.add(pole);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.25, 12), padMat);
    pad.position.set(px, 0.66, 0);
    pad.castShadow = true;
    netGroup.add(pad);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), postMat);
    finial.position.set(px, 2.4, 0);
    netGroup.add(finial);

    // Red-white boundary antenna at court edge
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 1.28, 8),
      antennaMat,
    );
    antenna.position.set(side * COURT_HALF_W, 1.9, 0);
    netGroup.add(antenna);
  }

  const netMeshWidth = COURT_HALF_W * 2 + 0.56;
  const netHeight = NET_TOP_Y - NET_BOTTOM_Y;
  const netCenterY = (NET_TOP_Y + NET_BOTTOM_Y) * 0.5;

  const netPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(netMeshWidth, netHeight),
    new THREE.MeshStandardMaterial({
      map: netTex,
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
      roughness: 0.7,
    }),
  );
  netPanel.position.set(0, netCenterY, 0);
  netGroup.add(netPanel);

  const topTape = new THREE.Mesh(new THREE.BoxGeometry(netMeshWidth, 0.075, 0.045), tapeMat);
  topTape.position.set(0, NET_TOP_Y - 0.02, 0);
  topTape.castShadow = true;
  netGroup.add(topTape);

  const bottomTape = new THREE.Mesh(new THREE.BoxGeometry(netMeshWidth, 0.055, 0.035), tapeMat);
  bottomTape.position.set(0, NET_BOTTOM_Y + 0.02, 0);
  netGroup.add(bottomTape);

  scene.add(netGroup);

  // 5. Sideline 3D Scoreboard Stand (updates live via CanvasTexture!)
  const scoreCanvas = document.createElement('canvas');
  scoreCanvas.width = 512;
  scoreCanvas.height = 224;
  drawScoreboardCanvas(scoreCanvas, 'KHUSHI', 0, 'HARSHIT', 0);
  const scoreTex = new THREE.CanvasTexture(scoreCanvas);
  scoreTex.colorSpace = THREE.SRGBColorSpace;
  scoreTex.anisotropy = maxAnisotropy;

  const scoreStand = new THREE.Group();
  scoreStand.position.set(-4.65, 0, 0.2);
  scoreStand.rotation.y = Math.PI * 0.38;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b472f, roughness: 0.82 });
  for (const lx of [-0.55, 0.55]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.55, 8), woodMat);
    leg.position.set(lx, 0.77, 0);
    leg.castShadow = true;
    scoreStand.add(leg);
  }
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.68, 0.08), woodMat);
  boardFrame.position.y = 1.48;
  boardFrame.castShadow = true;
  scoreStand.add(boardFrame);
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 0.6),
    new THREE.MeshBasicMaterial({ map: scoreTex }),
  );
  boardFace.position.set(0, 1.48, 0.044);
  scoreStand.add(boardFace);
  scene.add(scoreStand);

  // Cute beach sign banner on opposite sideline
  const bannerTex = createSignBannerTexture(
    'Harshit ❤ Khushi',
    'SUNSET BEACH COURT · 12 DEC 2026',
    '#2a1a28',
    '#ffe7cf',
    maxAnisotropy,
  );
  const bannerGroup = new THREE.Group();
  bannerGroup.position.set(4.85, 0, -0.35);
  bannerGroup.rotation.y = -Math.PI * 0.36;
  for (const bx of [-0.72, 0.72]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 1.65, 8), woodMat);
    post.position.set(bx, 0.82, 0);
    post.castShadow = true;
    bannerGroup.add(post);
  }
  const bannerSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.58, 0.06),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.5 }),
  );
  bannerSign.position.set(0, 1.42, 0);
  bannerGroup.add(bannerSign);
  scene.add(bannerGroup);

  // 6. Swaying Beach Palm Trees & Striped Beach Umbrellas around Perimeter
  const palmMat = new THREE.MeshStandardMaterial({ color: 0x7c5337, roughness: 0.9 });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x3b8c47,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  const palmPositions: Array<[number, number, number, number]> = [
    [-8.6, -7.8, 0.98, 0.25],
    [8.8, -7.4, 1.05, -0.3],
    [-9.8, 3.6, 1.08, 0.45],
    [9.4, 4.2, 0.95, -0.4],
    [-7.6, -11.4, 0.9, 0.12],
    [7.8, -11.0, 0.92, -0.18],
  ];

  const palmCrowns: THREE.Group[] = [];
  palmPositions.forEach(([px, pz, scale, lean], idx) => {
    const palm = new THREE.Group();
    palm.position.set(px, 0, pz);
    palm.scale.setScalar(scale);

    // Curved segmented trunk
    let curY = 0;
    let curX = 0;
    for (let s = 0; s < 6; s++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 - s * 0.016, 0.21 - s * 0.016, 0.82, 8),
        palmMat,
      );
      curX += lean * 0.16 * (s * 0.45);
      curY = s * 0.72 + 0.41;
      seg.position.set(curX, curY, 0);
      seg.rotation.z = -lean * 0.08 * s;
      seg.castShadow = true;
      palm.add(seg);
    }

    const crown = new THREE.Group();
    crown.position.set(curX + lean * 0.15, curY + 0.35, 0);
    for (let f = 0; f < 7; f++) {
      const ang = (f / 7) * Math.PI * 2 + idx * 0.4;
      const frondGroup = new THREE.Group();
      frondGroup.rotation.y = ang;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.2, 5), frondMat);
      leaf.scale.set(1.1, 1, 0.14);
      leaf.position.set(0, -0.18, 1.02);
      leaf.rotation.x = Math.PI * 0.62;
      leaf.castShadow = true;
      frondGroup.add(leaf);
      crown.add(frondGroup);
    }
    palm.add(crown);
    palmCrowns.push(crown);
    scene.add(palm);
  });

  // Striped Beach Umbrellas & Loungers along sidelines
  const umbrellaSpots: Array<[number, number, number]> = [
    [-6.6, 3.2, 0xd84e62],
    [6.6, 2.8, 0x2d85b8],
    [6.8, -4.6, 0xe89c3a],
  ];
  umbrellaSpots.forEach(([ux, uz, colorHex]) => {
    const umb = new THREE.Group();
    umb.position.set(ux, 0, uz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.3, 8), woodMat);
    pole.position.y = 1.15;
    pole.castShadow = true;
    umb.add(pole);

    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.38, 0.54, 12),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.72, side: THREE.DoubleSide }),
    );
    canopy.position.y = 2.34;
    canopy.castShadow = true;
    umb.add(canopy);

    const lounger = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.18, 1.65),
      new THREE.MeshStandardMaterial({ color: 0xf7efe4, roughness: 0.8 }),
    );
    lounger.position.set(ux > 0 ? -0.65 : 0.65, 0.12, 0.35);
    lounger.castShadow = true;
    umb.add(lounger);

    scene.add(umb);
  });

  // 7. Volleyball + Contact Shadow + Predicted Landing Target Ring
  const ballGroup = new THREE.Group();
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_RADIUS, 24, 18),
    new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.38,
      metalness: 0.04,
    }),
  );
  ballMesh.castShadow = true;
  ballGroup.add(ballMesh);
  ballGroup.position.set(0, 1.6, 2.4);
  scene.add(ballGroup);

  const ballShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.66),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.set(0, 0.028, 2.4);
  scene.add(ballShadow);

  const landingRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.48, 28),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  landingRing.rotation.x = -Math.PI / 2;
  landingRing.position.set(0, 0.032, 2.4);
  scene.add(landingRing);

  // 8. Sunset Beach Bot Duo for 2v2 Allies Mode (hidden in Coop & 1v1 modes)
  const botLeo = buildBeachBot('leo', shadowTex);
  const botMaya = buildBeachBot('maya', shadowTex);
  botLeo.root.position.set(-1.35, 0, -2.85);
  botMaya.root.position.set(1.35, 0, -3.45);
  botLeo.root.visible = false;
  botMaya.root.visible = false;
  scene.add(botLeo.root, botMaya.root);

  return {
    ballGroup,
    ballMesh,
    ballShadow,
    landingRing,
    shadowTex,
    bots: [botLeo, botMaya],
    setBotsVisible: (visible: boolean) => {
      botLeo.root.visible = visible;
      botMaya.root.visible = visible;
    },
    updateScoreboard: (
      leftLabel: string,
      leftScore: number,
      rightLabel: string,
      rightScore: number,
    ) => {
      drawScoreboardCanvas(scoreCanvas, leftLabel, leftScore, rightLabel, rightScore);
      scoreTex.needsUpdate = true;
    },
    update: (delta, elapsed, ballX, ballY, ballZ, predX, predZ, showLandingRing, inHitZone = false) => {
      // Gentle palm crown breeze sway
      palmCrowns.forEach((crown, i) => {
        crown.rotation.z = Math.sin(elapsed * 1.1 + i * 1.3) * 0.04;
        crown.rotation.x = Math.cos(elapsed * 0.9 + i) * 0.03;
      });

      // Shimmer ocean tide foam
      shoreFoam.position.z = -14.1 + Math.sin(elapsed * 1.4) * 0.32;
      oceanTex.offset.x = (elapsed * 0.015) % 1;

      // Update ball ground shadow scale/opacity based on ball height
      ballShadow.position.set(ballX, 0.028, ballZ);
      const heightFactor = Math.max(0.28, 1 - ballY * 0.14);
      ballShadow.scale.setScalar(heightFactor);
      (ballShadow.material as THREE.MeshBasicMaterial).opacity = 0.5 * heightFactor;

      // Update predicted landing target ring pulse + strike-zone flash
      landingRing.visible = showLandingRing;
      if (showLandingRing) {
        landingRing.position.set(predX, 0.033, predZ);
        const pulse = (inHitZone ? 1.15 : 1) + Math.sin(elapsed * (inHitZone ? 14 : 8)) * 0.12;
        landingRing.scale.setScalar(pulse);
        (landingRing.material as THREE.MeshBasicMaterial).color.setHex(
          inHitZone ? 0x4ef09c : 0xffd166,
        );
      }

      // Unused delta warning guard if needed
      void delta;
    },
    disposeExtra: () => {
      shadowTex.dispose();
      sandTex.dispose();
      oceanTex.dispose();
      ballTex.dispose();
      netTex.dispose();
      skyTex.dispose();
      scoreTex.dispose();
      bannerTex.dispose();
    },
  };
}
