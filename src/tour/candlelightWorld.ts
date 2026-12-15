import * as THREE from 'three';
import { createRadialSoftTexture } from './parkTextures';

export interface CandlelightWorld {
  shadowTex: THREE.Texture;
  setTableGlassesVisible: (visible: boolean) => void;
  update: (delta: number, elapsed: number) => void;
}

function createTerraceTileTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2d2430';
    ctx.fillRect(0, 0, 512, 512);

    const tile = 64;
    for (let y = 0; y < 512; y += tile) {
      for (let x = 0; x < 512; x += tile) {
        const shade = ((x / tile + y / tile) % 2 === 0 ? 1 : -1) * 6;
        const r = 48 + shade + Math.floor(Math.random() * 6);
        const g = 37 + shade + Math.floor(Math.random() * 5);
        const b = 50 + shade + Math.floor(Math.random() * 6);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      }
    }

    ctx.strokeStyle = 'rgba(18, 13, 22, 0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += tile) {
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
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function buildCandlelightWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): CandlelightWorld {
  const shadowTex = createRadialSoftTexture('rgba(12, 6, 14, 0.72)', 'rgba(12, 6, 14, 0)');
  const flameGlowTex = createRadialSoftTexture('rgba(255, 200, 105, 0.92)', 'rgba(255, 130, 50, 0)');

  // 1. Starlit Twilight Sky Dome
  const skyGeo = new THREE.SphereGeometry(55, 28, 20);
  const posAttr = skyGeo.attributes.position;
  const skyColors = new Float32Array(posAttr.count * 3);
  const topColor = new THREE.Color(0x070a1c);
  const midColor = new THREE.Color(0x16142e);
  const horizonColor = new THREE.Color(0x301b2d);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const t = THREE.MathUtils.clamp((posAttr.getY(i) + 6) / 52, 0, 1);
    if (t < 0.35) {
      tmpColor.copy(horizonColor).lerp(midColor, t / 0.35);
    } else {
      tmpColor.copy(midColor).lerp(topColor, (t - 0.35) / 0.65);
    }
    skyColors[i * 3] = tmpColor.r;
    skyColors[i * 3 + 1] = tmpColor.g;
    skyColors[i * 3 + 2] = tmpColor.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyDome = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false }),
  );
  scene.add(skyDome);

  // Soft Glowing Moon in the Starry Sky
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff3d4 }),
  );
  moonMesh.position.set(-14, 15, -26);
  scene.add(moonMesh);

  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialSoftTexture('rgba(255, 238, 190, 0.45)', 'rgba(255, 238, 190, 0)'),
      transparent: true,
      depthWrite: false,
    }),
  );
  moonHalo.scale.set(9, 9, 1);
  moonHalo.position.copy(moonMesh.position);
  scene.add(moonHalo);

  // Twinkling Starfield
  const starCount = 260;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.46;
    const r = 42 + Math.random() * 6;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = 4 + r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfff5e4,
    size: 0.24,
    transparent: true,
    opacity: 0.85,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Distant Romantic Night City Skyline Silhouettes + Warm Windows
  const cityMat = new THREE.MeshStandardMaterial({ color: 0x100f1f, roughness: 0.9 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffcf87 });
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const dist = 23 + (i % 3) * 3.2;
    const h = 4.5 + ((i * 7) % 9);
    const w = 1.8 + (i % 3) * 0.8;
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), cityMat);
    bldg.position.set(Math.cos(angle) * dist, h * 0.5 - 4.5, Math.sin(angle) * dist);
    bldg.lookAt(0, bldg.position.y, 0);
    scene.add(bldg);

    // Subtle warm rooftop/window dots
    for (let wy = 0; wy < 3; wy++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.22), winMat);
      win.position.set(0, h * 0.15 - wy * 0.7, w * 0.505);
      bldg.add(win);
    }
  }

  // 2. Warm Stone Rooftop Terrace Floor & Plush Circular Burgundy Rug
  const floorTex = createTerraceTileTexture(maxAnisotropy);
  const terraceFloor = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.4, 9.6),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.08 }),
  );
  terraceFloor.position.y = -0.2;
  terraceFloor.receiveShadow = true;
  scene.add(terraceFloor);

  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.68, 0.018, 36),
    new THREE.MeshStandardMaterial({ color: 0x5c1a28, roughness: 0.94 }),
  );
  rug.position.y = 0.009;
  rug.receiveShadow = true;
  scene.add(rug);

  const rugRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.64, 0.025, 8, 42),
    new THREE.MeshStandardMaterial({ color: 0xc99c52, roughness: 0.6, metalness: 0.2 }),
  );
  rugRim.rotation.x = Math.PI / 2;
  rugRim.position.y = 0.016;
  scene.add(rugRim);

  // 3. Wrought-Iron Terrace Railings + Warm String Fairy Lights + Rose Planters
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1d1a24, roughness: 0.45, metalness: 0.55 });
  const fairyBulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf94 });
  const R = 4.55;
  const corners = [
    new THREE.Vector3(-R, 0, -R),
    new THREE.Vector3(R, 0, -R),
    new THREE.Vector3(R, 0, R),
    new THREE.Vector3(-R, 0, R),
  ];

  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0x7b3b2d, roughness: 0.85 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x265432, roughness: 0.85 });
  const roseBloomMat = new THREE.MeshStandardMaterial({ color: 0xc82342, roughness: 0.45 });

  for (let i = 0; i < 4; i++) {
    const c1 = corners[i];
    const c2 = corners[(i + 1) % 4];

    // Corner post + string light pole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.55, 10), ironMat);
    pole.position.set(c1.x, 1.275, c1.z);
    scene.add(pole);

    // Top railing bar
    const mid = new THREE.Vector3().addVectors(c1, c2).multiplyScalar(0.5);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(R * 2, 0.05, 0.06), ironMat);
    bar.position.set(mid.x, 0.92, mid.z);
    if (i % 2 === 1) bar.rotation.y = Math.PI / 2;
    scene.add(bar);

    const lowBar = new THREE.Mesh(new THREE.BoxGeometry(R * 2, 0.035, 0.04), ironMat);
    lowBar.position.set(mid.x, 0.16, mid.z);
    if (i % 2 === 1) lowBar.rotation.y = Math.PI / 2;
    scene.add(lowBar);

    // Balusters along each rail
    for (let b = -3; b <= 3; b++) {
      const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6), ironMat);
      const t = b / 4;
      bal.position.lerpVectors(c1, c2, 0.5 + t * 0.45);
      bal.position.y = 0.46;
      scene.add(bal);
    }

    // Catenary string fairy lights hanging across the perimeter
    const lightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(c1.x, 2.48, c1.z),
      new THREE.Vector3(mid.x, 2.15, mid.z),
      new THREE.Vector3(c2.x, 2.48, c2.z),
    ]);
    const cord = new THREE.Mesh(new THREE.TubeGeometry(lightCurve, 18, 0.012, 6, false), ironMat);
    scene.add(cord);

    for (let k = 1; k <= 9; k++) {
      const pt = lightCurve.getPoint(k / 10);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), fairyBulbMat);
      bulb.position.copy(pt).setY(pt.y - 0.03);
      scene.add(bulb);
    }

    // Corner flower planter with blooming red roses
    const planterX = c1.x * 0.87;
    const planterZ = c1.z * 0.87;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.36, 12), terracottaMat);
    pot.position.set(planterX, 0.18, planterZ);
    pot.castShadow = !isSoftwareGl;
    scene.add(pot);

    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), foliageMat);
    bush.position.set(planterX, 0.44, planterZ);
    scene.add(bush);

    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + i * 0.4;
      const rose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), roseBloomMat);
      rose.position.set(
        planterX + Math.cos(a) * 0.17,
        0.52 + (r % 2) * 0.06,
        planterZ + Math.sin(a) * 0.17,
      );
      scene.add(rose);
    }
  }

  // 4. Romantic Candlelight Dinner Table at (0, 0, 0)
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2119, roughness: 0.55, metalness: 0.08 });
  const clothMat = new THREE.MeshStandardMaterial({
    color: 0xf6efe5,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const runnerMat = new THREE.MeshStandardMaterial({ color: 0x801a2e, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe2b95b, roughness: 0.25, metalness: 0.78 });

  // Table pedestal & base
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.08, 16), woodMat);
  pedBase.position.y = 0.04;
  const pedStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.66, 14), woodMat);
  pedStem.position.y = 0.38;
  scene.add(pedBase, pedStem);

  // Draped pleated ivory tablecloth (top surface at y = 0.74m, radius = 0.51m)
  const clothProfile = [
    new THREE.Vector2(0.0, 0.742),
    new THREE.Vector2(0.51, 0.742),
    new THREE.Vector2(0.52, 0.72),
    new THREE.Vector2(0.535, 0.58),
    new THREE.Vector2(0.55, 0.49),
  ];
  const tableCloth = new THREE.Mesh(new THREE.LatheGeometry(clothProfile, 32), clothMat);
  tableCloth.castShadow = !isSoftwareGl;
  tableCloth.receiveShadow = true;
  scene.add(tableCloth);

  // Burgundy silk table runner running between Harshit (-Z) and Khushi (+Z)
  const runner = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 1.03), runnerMat);
  runner.position.y = 0.744;
  runner.receiveShadow = true;
  scene.add(runner);

  // Centerpiece Brass Candelabra + 3 Flickering Candles
  const candelabraBase = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.028, 14), goldMat);
  candelabraBase.position.y = 0.76;
  scene.add(candelabraBase);

  const candleFlames: { flame: THREE.Mesh; halo: THREE.Sprite; baseY: number; phase: number }[] = [];
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.6 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd268 });

  const addCandle = (x: number, z: number, height: number, phase: number) => {
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.016, 10), goldMat);
    holder.position.set(x, 0.774, z);
    scene.add(holder);

    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, height, 10), waxMat);
    wax.position.set(x, 0.782 + height * 0.5, z);
    scene.add(wax);

    const flameY = 0.788 + height + 0.022;
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), flameMat);
    flame.scale.set(0.65, 1.65, 0.65);
    flame.position.set(x, flameY, z);
    scene.add(flame);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flameGlowTex,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.scale.set(0.24, 0.24, 1);
    halo.position.set(x, flameY + 0.01, z);
    scene.add(halo);

    candleFlames.push({ flame, halo, baseY: flameY, phase });
  };

  addCandle(0, 0, 0.14, 0);
  addCandle(-0.075, -0.02, 0.105, 1.4);
  addCandle(0.075, 0.02, 0.105, 2.7);

  // Warm flickering candlelight PointLight casting romantic golden glow across faces
  const candleLight = new THREE.PointLight(0xffa94d, 3.6, 8.5, 1.6);
  candleLight.position.set(0, 1.04, 0);
  scene.add(candleLight);

  // Crystal Rose Vase beside the candles
  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.038, 0.1, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf7dfe6,
      roughness: 0.18,
      transparent: true,
      opacity: 0.75,
    }),
  );
  vase.position.set(0.19, 0.795, -0.04);
  scene.add(vase);

  for (let i = 0; i < 3; i++) {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.11, 6),
      foliageMat,
    );
    const ox = (i - 1) * 0.018;
    const oz = (i % 2 === 0 ? 1 : -1) * 0.014;
    stem.position.set(0.19 + ox, 0.87, -0.04 + oz);
    stem.rotation.z = ox * 1.6;
    scene.add(stem);

    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), roseBloomMat);
    bloom.position.set(0.19 + ox * 1.4, 0.925, -0.04 + oz * 1.2);
    scene.add(bloom);
  }

  // Dinner Place Settings + Table Wine Glasses (hidden when raised in Cheers!)
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xfaf6f0, roughness: 0.28 });
  const pastaMat = new THREE.MeshStandardMaterial({ color: 0xf0c975, roughness: 0.65 });
  const sauceMat = new THREE.MeshStandardMaterial({ color: 0xc83e3b, roughness: 0.55 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xd8dce3, metalness: 0.85, roughness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.62,
  });
  const wineMat = new THREE.MeshStandardMaterial({ color: 0xb81d42, roughness: 0.25 });

  const tableGlasses: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const pz = side * 0.31;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.014, 20), plateMat);
    plate.position.set(0, 0.752, pz);
    scene.add(plate);

    const plateRim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.004, 6, 20), goldMat);
    plateRim.rotation.x = Math.PI / 2;
    plateRim.position.set(0, 0.759, pz);
    scene.add(plateRim);

    // Gourmet food & garnish on each plate
    const food = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 8), pastaMat);
    food.scale.set(1.25, 0.42, 1.15);
    food.position.set(0, 0.768, pz);
    scene.add(food);

    const garnish = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), sauceMat);
    garnish.scale.set(1.1, 0.5, 1.1);
    garnish.position.set(0, 0.785, pz);
    scene.add(garnish);

    // Silver fork & knife
    for (const s of [-1, 1]) {
      const utensil = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.004, 0.13), silverMat);
      utensil.position.set(s * 0.135, 0.75, pz);
      scene.add(utensil);
    }

    // Crystal goblet sitting on table beside plate
    const goblet = new THREE.Group();
    goblet.position.set(side * -0.15, 0.748, pz + side * 0.06);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.007, 12), glassMat);
    base.position.y = 0.004;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.06, 8), glassMat);
    stem.position.y = 0.036;
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.016, 0.058, 14, 1, true),
      glassMat,
    );
    bowl.position.y = 0.095;
    const wine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.015, 0.032, 12), wineMat);
    wine.position.y = 0.082;
    goblet.add(base, stem, bowl, wine);
    scene.add(goblet);
    tableGlasses.push(goblet);
  }

  // 5. Two Elegant Cushioned Dining Chairs (Harshit at z = -0.73, Khushi at z = +0.73)
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x7a1c30, roughness: 0.78 });
  for (const side of [-1, 1]) {
    const chair = new THREE.Group();
    chair.position.set(0, 0, side * 0.73);
    if (side === 1) chair.rotation.y = Math.PI;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.36), cushionMat);
    seat.position.y = 0.45;
    seat.castShadow = !isSoftwareGl;
    chair.add(seat);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.38), woodMat);
    frame.position.y = 0.41;
    chair.add(frame);

    for (const lx of [-0.17, 0.17]) {
      for (const lz of [-0.16, 0.16]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.41, 8), woodMat);
        leg.position.set(lx, 0.205, lz);
        chair.add(leg);
      }
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8), woodMat);
      post.position.set(lx, 0.71, -0.17);
      chair.add(post);
    }

    const backPad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.045), cushionMat);
    backPad.position.set(0, 0.82, -0.17);
    chair.add(backPad);

    scene.add(chair);
  }

  // 6. Gentle Floating Golden Candlelight Sparkles
  const sparkleCount = 34;
  const sparkleGeo = new THREE.SphereGeometry(0.022, 6, 6);
  const sparkleMat = new THREE.MeshBasicMaterial({
    color: 0xffd782,
    transparent: true,
    opacity: 0.8,
  });
  const sparkles: { mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; speed: number; phase: number }[] = [];
  for (let i = 0; i < sparkleCount; i++) {
    const mesh = new THREE.Mesh(sparkleGeo, sparkleMat);
    const baseX = (Math.random() - 0.5) * 7.2;
    const baseY = 0.55 + Math.random() * 2.1;
    const baseZ = (Math.random() - 0.5) * 7.2;
    mesh.position.set(baseX, baseY, baseZ);
    scene.add(mesh);
    sparkles.push({
      mesh,
      baseX,
      baseY,
      baseZ,
      speed: 0.6 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
    });
  }

  return {
    shadowTex,
    setTableGlassesVisible(visible: boolean) {
      for (const g of tableGlasses) {
        g.visible = visible;
      }
    },
    update(_delta: number, elapsed: number) {
      // Soft realistic candlelight flicker
      candleLight.intensity =
        3.4 + Math.sin(elapsed * 7.5) * 0.25 + Math.sin(elapsed * 13.1) * 0.14;

      for (const c of candleFlames) {
        const flicker = 1 + Math.sin(elapsed * 9.0 + c.phase) * 0.14;
        c.flame.scale.set(0.65, 1.65 * flicker, 0.65);
        c.flame.position.y = c.baseY + (flicker - 1) * 0.01;
        c.halo.scale.setScalar(0.24 + (flicker - 1) * 0.08);
      }

      for (const s of sparkles) {
        s.mesh.position.y = s.baseY + Math.sin(elapsed * s.speed + s.phase) * 0.28;
        s.mesh.position.x = s.baseX + Math.cos(elapsed * 0.45 + s.phase) * 0.18;
      }

      starMat.opacity = 0.72 + Math.sin(elapsed * 1.4) * 0.18;
    },
  };
}
