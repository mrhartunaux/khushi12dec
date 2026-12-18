import * as THREE from 'three';
import {
  createCharacterFaceTextures,
  createFloralSkirtTexture,
  createSweaterTexture,
  type CharacterFaceTextures,
} from './parkTextures';

export interface CoupleCharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  headMat: THREE.MeshStandardMaterial;
  faceTextures: CharacterFaceTextures;
  kissLips: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  chaiCup?: THREE.Mesh;
  roseBouquet?: THREE.Group;
  phoneMesh?: THREE.Group;
  wineGlass?: THREE.Group;
  cakeFork?: THREE.Group;
}

export function createHeartGeometry(scale = 0.22): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.7);
  shape.bezierCurveTo(0.8, -0.1, 1.1, 0.7, 0.55, 1.05);
  shape.bezierCurveTo(0.2, 1.25, 0, 0.95, 0, 0.75);
  shape.bezierCurveTo(0, 0.95, -0.2, 1.25, -0.55, 1.05);
  shape.bezierCurveTo(-1.1, 0.7, -0.8, -0.1, 0, -0.7);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  geo.center();
  geo.scale(scale, scale, scale);
  return geo;
}

export function buildChibiCharacter(
  role: 'harshit' | 'khushi',
  shadowTex: THREE.Texture,
  maxAnisotropy = 4,
): CoupleCharacterRig {
  const isHarshit = role === 'harshit';
  const root = new THREE.Group();

  // Contact shadow disc grounded at y = 0.028
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.028;
  root.add(contactShadow);

  const bodyPivot = new THREE.Group();
  // Natural height difference: Khushi slightly petite beside Harshit
  if (!isHarshit) {
    bodyPivot.scale.setScalar(0.94);
  }
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: isHarshit ? 0xdfa37f : 0xe4ab88,
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isHarshit ? 0x221816 : 0x261b1a,
    roughness: 0.68,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });

  const sweaterTex = createSweaterTexture(
    isHarshit ? '#f3ead8' : '#d87b81',
    isHarshit ? '#d2c0a5' : '#b55860',
    isHarshit ? '#fff9ee' : '#ed9da2',
    maxAnisotropy,
  );
  const sweaterMat = new THREE.MeshStandardMaterial({
    map: sweaterTex,
    roughness: 0.84,
    metalness: 0.02,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: isHarshit ? 0xe8dcc6 : 0xc76970,
    roughness: 0.84,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isHarshit ? 0x2f2a2d : 0x2b252c,
    roughness: 0.82,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: isHarshit ? 0x5f3a28 : 0xc8747e,
    roughness: 0.45,
    metalness: 0.06,
  });

  // 1. Natural Tapered Legs with Knee Joint (hip at y = 0.72, knee at y = -0.34)
  const makeLeg = (xOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.72, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.064, 0.34, 14), pantsMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.34, 0);
    legGroup.add(kneeGroup);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.05, 0.32, 14), pantsMat);
    calf.position.y = -0.16;
    calf.castShadow = true;
    kneeGroup.add(calf);

    if (isHarshit) {
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.054, 0.013, 6, 14),
        new THREE.MeshStandardMaterial({ color: 0x423a3b, roughness: 0.8 }),
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.26;
      kneeGroup.add(cuff);
    }

    // Sleek fitted boot / shoe
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.085, 6, 12), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(1.0, 1.0, 0.85);
    shoe.position.set(0, -0.335, 0.042);
    shoe.castShadow = true;
    kneeGroup.add(shoe);

    return { legGroup, kneeGroup };
  };

  const leftLegData = makeLeg(-0.095);
  const rightLegData = makeLeg(0.095);
  const leftLeg = leftLegData.legGroup;
  const rightLeg = rightLegData.legGroup;
  const leftKnee = leftLegData.kneeGroup;
  const rightKnee = rightLegData.kneeGroup;
  bodyPivot.add(leftLeg, rightLeg);

  // 2. Smooth Sculpted Sweater Torso (LatheGeometry silhouette: slim natural shoulders & waist)
  const torsoProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.165, 0.02),
    new THREE.Vector2(0.158, 0.14),
    new THREE.Vector2(0.178, 0.32),
    new THREE.Vector2(0.19, 0.45),
    new THREE.Vector2(0.155, 0.53),
    new THREE.Vector2(0.085, 0.56),
    new THREE.Vector2(0.01, 0.56),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 24), sweaterMat);
  torso.position.y = 0.7;
  torso.scale.set(1.06, 1.0, 0.74);
  torso.castShadow = true;
  bodyPivot.add(torso);

  if (!isHarshit) {
    // Smooth pleated floral skirt draping cleanly from Khushi's waist
    const skirtTex = createFloralSkirtTexture(maxAnisotropy);
    const skirtProfile = [
      new THREE.Vector2(0.155, 0.3),
      new THREE.Vector2(0.205, 0.2),
      new THREE.Vector2(0.255, 0.08),
      new THREE.Vector2(0.275, 0.0),
    ];
    const skirt = new THREE.Mesh(
      new THREE.LatheGeometry(skirtProfile, 26),
      new THREE.MeshStandardMaterial({
        map: skirtTex,
        roughness: 0.78,
        metalness: 0.03,
        side: THREE.DoubleSide,
      }),
    );
    skirt.position.y = 0.44;
    skirt.scale.set(1.02, 1.0, 0.85);
    skirt.castShadow = true;
    bodyPivot.add(skirt);
  }

  // Natural neck + snug ribbed sweater turtleneck collar
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.13, 14), skinMat);
  neck.position.y = 1.29;
  bodyPivot.add(neck);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.075, 18), cuffMat);
  collar.position.y = 1.265;
  collar.scale.set(1.04, 1.0, 0.84);
  bodyPivot.add(collar);

  // 3. Natural Tapered Arms (shoulder pivot at y = 1.19)
  const makeArm = (xOffset: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOffset, 1.19, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), sweaterMat);
    armGroup.add(shoulderCap);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.044, 0.41, 12), sweaterMat);
    sleeve.position.y = -0.21;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.011, 6, 12), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.41;
    armGroup.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), skinMat);
    hand.scale.set(0.9, 1.1, 0.82);
    hand.position.y = -0.455;
    armGroup.add(hand);

    return armGroup;
  };

  const leftArm = makeArm(-0.22);
  const rightArm = makeArm(0.22);
  bodyPivot.add(leftArm, rightArm);

  // Warm clay cup of chai (visible when sipping chai)
  const chaiCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.034, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe6c7, roughness: 0.55 }),
  );
  chaiCup.position.set(0, -0.46, 0.055);
  chaiCup.visible = false;
  rightArm.add(chaiCup);

  // Red rose & sleek selfie phone held by Harshit during Rose / Selfie activities
  let roseBouquet: THREE.Group | undefined;
  let phoneMesh: THREE.Group | undefined;
  if (isHarshit) {
    roseBouquet = new THREE.Group();
    roseBouquet.position.set(0, -0.46, 0.055);
    roseBouquet.rotation.x = Math.PI * 0.42;

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.009, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0x2f7d3a, roughness: 0.7 }),
    );
    stem.position.y = 0.08;
    roseBouquet.add(stem);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b9647, roughness: 0.65 });
    for (const s of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), leafMat);
      leaf.scale.set(0.55, 1.35, 0.25);
      leaf.position.set(s * 0.024, 0.11, 0);
      leaf.rotation.z = s * -0.65;
      roseBouquet.add(leaf);
    }

    const petalOuter = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xc91e3a, roughness: 0.45 }),
    );
    petalOuter.scale.set(1.05, 1.18, 1.05);
    petalOuter.position.y = 0.23;
    roseBouquet.add(petalOuter);

    const petalInner = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf24464, roughness: 0.35 }),
    );
    petalInner.position.y = 0.255;
    roseBouquet.add(petalInner);

    roseBouquet.visible = false;
    rightArm.add(roseBouquet);

    phoneMesh = new THREE.Group();
    phoneMesh.position.set(0, -0.47, 0.045);
    phoneMesh.rotation.set(Math.PI * 0.48, 0, 0);
    const phoneBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.078, 0.135, 0.012),
      new THREE.MeshStandardMaterial({ color: 0x1e1d26, roughness: 0.25, metalness: 0.45 }),
    );
    const phoneScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.068, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xffe6ef }),
    );
    phoneScreen.position.z = -0.007;
    phoneScreen.rotation.y = Math.PI;
    phoneMesh.add(phoneBody, phoneScreen);
    phoneMesh.visible = false;
    rightArm.add(phoneMesh);
  }

  // Crystal wine/mocktail goblet for Candlelight Dinner Cheers
  const wineGlass = new THREE.Group();
  wineGlass.position.set(0, -0.46, 0.055);
  wineGlass.rotation.x = Math.PI * 0.44;
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.1,
    metalness: 0.15,
    transparent: true,
    opacity: 0.65,
  });
  const glassBase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.008, 12), glassMat);
  glassBase.position.y = -0.02;
  const glassStem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.07, 8), glassMat);
  glassStem.position.y = 0.02;
  const glassBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.018, 0.068, 14, 1, true),
    glassMat,
  );
  glassBowl.position.y = 0.088;
  const drinkFill = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.017, 0.038, 12),
    new THREE.MeshStandardMaterial({ color: 0xb81d42, roughness: 0.25 }),
  );
  drinkFill.position.y = 0.075;
  wineGlass.add(glassBase, glassStem, glassBowl, drinkFill);
  wineGlass.visible = false;
  rightArm.add(wineGlass);

  // Silver dessert fork with strawberry cake bite (for Harshit during Feed Dessert)
  let cakeFork: THREE.Group | undefined;
  if (isHarshit) {
    cakeFork = new THREE.Group();
    cakeFork.position.set(0, -0.46, 0.055);
    cakeFork.rotation.x = Math.PI * 0.48;
    const forkHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.004, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0xd8dce3, metalness: 0.85, roughness: 0.2 }),
    );
    forkHandle.position.y = 0.06;
    const cakeBite = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.03, 0.036),
      new THREE.MeshStandardMaterial({ color: 0xffe4ec, roughness: 0.6 }),
    );
    cakeBite.position.y = 0.145;
    const berryTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xd92647, roughness: 0.35 }),
    );
    berryTop.position.y = 0.165;
    cakeFork.add(forkHandle, cakeBite, berryTop);
    cakeFork.visible = false;
    rightArm.add(cakeFork);
  }

  // 4. Smooth Illustrated Character Head (UV-mapped face texture, zero chunky stacked shapes!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.49, 0);
  bodyPivot.add(headGroup);

  const HEAD_R = 0.182;
  const HEAD_SX = 0.98;
  const HEAD_SY = 1.01;
  const HEAD_SZ = 0.96;
  const rx = HEAD_R * HEAD_SX;
  const ry = HEAD_R * HEAD_SY;
  const rz = HEAD_R * HEAD_SZ;

  const faceTextures = createCharacterFaceTextures(role, maxAnisotropy);
  const headMat = new THREE.MeshStandardMaterial({
    map: faceTextures.normal,
    roughness: 0.62,
    metalness: 0.02,
  });

  // phiStart = -PI/2 centers texture u=0.5 squarely on the +Z front face with zero horizontal distortion
  const headSphere = new THREE.Mesh(
    new THREE.SphereGeometry(HEAD_R, 36, 28, -Math.PI / 2, Math.PI * 2),
    headMat,
  );
  headSphere.scale.set(HEAD_SX, HEAD_SY, HEAD_SZ);
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  // Subtle ears (+ delicate gold stud for Khushi)
  const earringMat = new THREE.MeshStandardMaterial({
    color: 0xf4c977,
    metalness: 0.75,
    roughness: 0.25,
  });
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), skinMat);
    ear.scale.set(0.58, 0.92, 0.74);
    ear.position.set(side * (rx - 0.002), -0.018, -0.006);
    headGroup.add(ear);

    if (!isHarshit) {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 8), earringMat);
      stud.position.set(side * (rx + 0.007), -0.038, 0.008);
      headGroup.add(stud);
    }
  }

  // Subtle 3D puckered lips shown ONLY during Kiss so lips cleanly meet
  const kissLips = new THREE.Group();
  const lipY = -0.068;
  const lipZ = rz * Math.sqrt(Math.max(0.1, 1 - (lipY / ry) ** 2)) + 0.007;
  kissLips.position.set(0, lipY, lipZ);
  kissLips.rotation.x = 0.28;
  const lipMat = new THREE.MeshStandardMaterial({
    color: isHarshit ? 0xc85d63 : 0xd94b64,
    roughness: 0.42,
  });
  const upperLip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), lipMat);
  upperLip.scale.set(1.15, 0.72, 0.95);
  upperLip.position.y = 0.0045;
  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), lipMat);
  lowerLip.scale.set(1.05, 0.72, 0.95);
  lowerLip.position.y = -0.0055;
  kissLips.add(upperLip, lowerLip);
  kissLips.visible = false;
  headGroup.add(kissLips);

  // 5. Sleek Sculpted Hair Silhouette (clean top & back coverage, zero forehead capsules!)
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.188, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.48),
    hairMat,
  );
  hairCrown.scale.set(1.0, 1.02, 1.0);
  hairCrown.rotation.x = -0.36;
  hairCrown.position.set(0, 0.014, -0.018);
  hairCrown.castShadow = false;
  headGroup.add(hairCrown);

  // Smooth back-of-head hair shell tucked cleanly behind the ears
  const backHairCap = new THREE.Mesh(new THREE.SphereGeometry(0.183, 24, 18), hairMat);
  backHairCap.scale.set(0.96, 0.94, 0.8);
  backHairCap.position.set(0, -0.015, -0.048);
  backHairCap.castShadow = false;
  headGroup.add(backHairCap);

  if (isHarshit) {
    // Fuller, slightly longer medium-length boy hairstyle (cleanly above eyebrows!)
    const topSweep = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 14), hairMat);
    topSweep.scale.set(1.08, 0.44, 0.96);
    topSweep.position.set(0.01, 0.166, 0.012);
    topSweep.rotation.x = -0.06;
    topSweep.rotation.z = -0.1;
    headGroup.add(topSweep);

    // Soft layered front wave adding natural volume on top
    const frontWave = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 12), hairMat);
    frontWave.scale.set(1.14, 0.36, 0.74);
    frontWave.position.set(-0.018, 0.152, 0.068);
    frontWave.rotation.set(0.04, 0.08, 0.14);
    headGroup.add(frontWave);

    // Neat, cleanly tapered back haircut stopping at the base of the skull (well above collar)
    const boyBackProfile = [
      new THREE.Vector2(0.142, -0.105),
      new THREE.Vector2(0.178, -0.065),
      new THREE.Vector2(0.19, 0.01),
      new THREE.Vector2(0.186, 0.11),
      new THREE.Vector2(0.165, 0.2),
    ];
    const boyBackHair = new THREE.Mesh(
      new THREE.LatheGeometry(boyBackProfile, 22, Math.PI * 0.48, Math.PI * 1.04),
      hairMat,
    );
    boyBackHair.position.set(0, -0.01, -0.02);
    boyBackHair.rotation.x = 0.04;
    headGroup.add(boyBackHair);

    // Smooth curved side-swept locks beside the temples/ears
    for (const side of [-1, 1]) {
      const lockCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.156, 0.095, 0.035),
        new THREE.Vector3(side * 0.172, 0.02, 0.032),
        new THREE.Vector3(side * 0.164, -0.045, 0.012),
      ]);
      const sideLock = new THREE.Mesh(
        new THREE.TubeGeometry(lockCurve, 10, 0.021, 8, false),
        hairMat,
      );
      headGroup.add(sideLock);
    }
  } else {
    // Smooth flowing long hair drape down Khushi's back (bottom-to-top profile + DoubleSide)
    const drapeProfile = [
      new THREE.Vector2(0.182, -0.38),
      new THREE.Vector2(0.242, -0.34),
      new THREE.Vector2(0.228, -0.18),
      new THREE.Vector2(0.204, 0.04),
      new THREE.Vector2(0.18, 0.21),
    ];
    const backHairDrape = new THREE.Mesh(
      new THREE.LatheGeometry(drapeProfile, 24, Math.PI * 0.5, Math.PI * 1.0),
      hairMat,
    );
    backHairDrape.position.set(0, -0.02, -0.025);
    backHairDrape.rotation.x = 0.08;
    backHairDrape.castShadow = false;
    headGroup.add(backHairDrape);

    // Lush inner volume along the back so hair looks full and thick from behind
    const backVolume = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), hairMat);
    backVolume.scale.set(1.06, 1.48, 0.62);
    backVolume.position.set(0, -0.19, -0.11);
    backVolume.rotation.x = 0.1;
    backVolume.castShadow = false;
    headGroup.add(backVolume);

    // Smooth curved side-framing locks behind ears (no stiff sausage capsules)
    for (const side of [-1, 1]) {
      const lockCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.162, 0.045, 0.005),
        new THREE.Vector3(side * 0.174, -0.06, 0.03),
        new THREE.Vector3(side * 0.165, -0.18, 0.038),
        new THREE.Vector3(side * 0.145, -0.26, 0.02),
      ]);
      const sideLock = new THREE.Mesh(
        new THREE.TubeGeometry(lockCurve, 12, 0.024, 10, false),
        hairMat,
      );
      headGroup.add(sideLock);
    }

    // Delicate 5-petal dusty-pink blossom hairclip
    const clipGroup = new THREE.Group();
    clipGroup.position.set(0.138, 0.118, 0.095);
    clipGroup.rotation.set(-0.2, 0.55, 0);
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xf497a9,
      emissive: 0x5c1d2d,
      roughness: 0.35,
    });
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), petalMat);
      petal.scale.set(1, 1, 0.55);
      petal.position.set(Math.cos(a) * 0.019, Math.sin(a) * 0.019, 0);
      clipGroup.add(petal);
    }
    const clipCenter = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf7d070, roughness: 0.3 }),
    );
    clipCenter.position.z = 0.007;
    clipGroup.add(clipCenter);
    headGroup.add(clipGroup);
  }

  return {
    root,
    bodyPivot,
    headGroup,
    headMat,
    faceTextures,
    kissLips,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    chaiCup,
    roseBouquet,
    phoneMesh,
    wineGlass,
    cakeFork,
  };
}

export function animateCharacterRig(
  rig: CoupleCharacterRig,
  elapsed: number,
  isMoving: boolean,
  action: string,
  role: 'harshit' | 'khushi' = 'harshit',
) {
  const isHarshit = role === 'harshit';
  if (rig.chaiCup) {
    rig.chaiCup.visible = action === 'chai';
  }
  if (rig.roseBouquet) {
    rig.roseBouquet.visible = action === 'flower';
  }
  if (rig.phoneMesh) {
    rig.phoneMesh.visible = action === 'selfie';
  }
  if (rig.wineGlass) {
    rig.wineGlass.visible = action === 'cheers';
  }
  if (rig.cakeFork) {
    rig.cakeFork.visible = action === 'feed';
  }

  const isKissing = action === 'kiss';
  rig.kissLips.visible = isKissing;
  const targetFaceTex = isKissing
    ? rig.faceTextures.kiss
    : action === 'hug' ||
        action === 'sleep' ||
        (action === 'flower' && !isHarshit) ||
        action === 'cheers' ||
        (action === 'feed' && !isHarshit) ||
        action === 'vb_celebrate'
      ? rig.faceTextures.happy
      : rig.faceTextures.normal;
  if (rig.headMat.map !== targetFaceTex) {
    rig.headMat.map = targetFaceTex;
  }

  if (action === 'vb_bump' || action === 'vb_jump' || action === 'vb_celebrate' || action === 'vb_idle') {
    if (action === 'vb_celebrate') {
      rig.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 7.6)) * 0.12;
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0, 0.2);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.2);
      rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.2);
      rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.2);
      rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0, 0.2);
      rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0, 0.2);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -2.65, 0.24);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -2.65, 0.24);
      rig.leftArm.rotation.z = -0.25 + Math.sin(elapsed * 9) * 0.18;
      rig.rightArm.rotation.z = 0.25 - Math.sin(elapsed * 9) * 0.18;
      rig.headGroup.rotation.x = -0.06;
      rig.headGroup.rotation.y = Math.sin(elapsed * 3) * 0.1;
      rig.headGroup.rotation.z = 0;
    } else if (action === 'vb_bump') {
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, -0.08, 0.28);
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.22, 0.28);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.22);
      rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -0.34, 0.28);
      rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -0.34, 0.28);
      rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0.56, 0.28);
      rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0.56, 0.28);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -1.24, 0.32);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.24, 0.32);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.3, 0.32);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.3, 0.32);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.22, 0.25);
      rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0, 0.2);
      rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, 0, 0.2);
    } else if (action === 'vb_jump') {
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.04, 0.26);
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.08, 0.26);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.22);
      rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -0.24, 0.28);
      rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -0.24, 0.28);
      rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0.68, 0.28);
      rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0.68, 0.28);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -2.45, 0.32);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -2.72, 0.32);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.18, 0.28);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.16, 0.28);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.24, 0.25);
      rig.headGroup.rotation.y = 0;
      rig.headGroup.rotation.z = 0;
    } else if (isMoving) {
      const stride = Math.sin(elapsed * 10.5);
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(
        rig.bodyPivot.position.y,
        Math.abs(Math.cos(elapsed * 10.5)) * 0.036,
        0.26,
      );
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.08, 0.2);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.2);
      rig.leftLeg.rotation.x = stride * 0.5;
      rig.rightLeg.rotation.x = -stride * 0.5;
      rig.leftKnee.rotation.x = Math.max(0, -stride) * 0.48;
      rig.rightKnee.rotation.x = Math.max(0, stride) * 0.48;
      rig.leftArm.rotation.x = -stride * 0.38;
      rig.rightArm.rotation.x = stride * 0.38;
      rig.leftArm.rotation.z = -0.12;
      rig.rightArm.rotation.z = 0.12;
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.06, 0.2);
      rig.headGroup.rotation.y = 0;
      rig.headGroup.rotation.z = Math.sin(elapsed * 5.2) * 0.025;
    } else {
      // Athletic ready volleyball stance
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(
        rig.bodyPivot.position.y,
        -0.035 + Math.sin(elapsed * 4.2) * 0.014,
        0.22,
      );
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.11, 0.2);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.2);
      rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -0.2, 0.2);
      rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -0.2, 0.2);
      rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0.34, 0.2);
      rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0.34, 0.2);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.78, 0.2);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -0.78, 0.2);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.24, 0.2);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.24, 0.2);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.1, 0.2);
      rig.headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.06;
      rig.headGroup.rotation.z = 0;
    }
  } else if (action === 'sit') {
    // Realistic bench / swing sitting: hips rest cleanly on seat, knees bend 90° downward
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, -0.19, 0.22);
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, -0.05, 0.18);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.18);
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -1.5, 0.22);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -1.5, 0.22);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 1.44, 0.22);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 1.44, 0.22);
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.45, 0.18);
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -0.45, 0.18);
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(
      rig.leftArm.rotation.z,
      isHarshit ? 0.04 : -0.1,
      0.18,
    );
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(
      rig.rightArm.rotation.z,
      isHarshit ? 0.1 : -0.04,
      0.18,
    );
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0.04, 0.18);
    rig.headGroup.rotation.y = Math.sin(elapsed * 0.85) * 0.14;
    rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, 0, 0.18);
  } else if (action === 'sleep') {
    // Cozy side-by-side sleeping pose on mattress: reclined flat (-90deg), faces up/slightly toward partner, gentle breathing
    const breath = Math.sin(elapsed * 1.55) * 0.008;
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.2 + breath, 0.22);
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, -Math.PI * 0.5, 0.22);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(
      rig.bodyPivot.rotation.z,
      isHarshit ? -0.18 : 0.18,
      0.18,
    );
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -0.06, 0.18);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -0.12, 0.18);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0.14, 0.18);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0.22, 0.18);
    // Inner arm reaches warmly toward partner; outer arm rests peacefully by side
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(
      rig.leftArm.rotation.x,
      isHarshit ? -0.15 : -0.58,
      0.18,
    );
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(
      rig.rightArm.rotation.x,
      isHarshit ? -0.58 : -0.15,
      0.18,
    );
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(
      rig.leftArm.rotation.z,
      isHarshit ? -0.14 : 0.36,
      0.18,
    );
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(
      rig.rightArm.rotation.z,
      isHarshit ? -0.36 : 0.14,
      0.18,
    );
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0.12, 0.18);
    rig.headGroup.rotation.y = THREE.MathUtils.lerp(
      rig.headGroup.rotation.y,
      isHarshit ? 0.28 : -0.28,
      0.18,
    );
    rig.headGroup.rotation.z = THREE.MathUtils.lerp(
      rig.headGroup.rotation.z,
      isHarshit ? -0.12 : 0.12,
      0.18,
    );
  } else if (action === 'dine' || action === 'cheers' || action === 'holdhands' || action === 'feed') {
    // Seated Candlelight Dinner poses across the table (legs tucked neatly beneath tabletop)
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, -0.19, 0.22);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.18);
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -1.5, 0.22);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -1.5, 0.22);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 1.44, 0.22);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 1.44, 0.22);

    if (action === 'cheers') {
      const toastBob = Math.sin(elapsed * 3.0) * 0.05;
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.04, 0.18);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.92, 0.18);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.12, 0.18);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.58 + toastBob, 0.2);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.22, 0.2);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.03, 0.18);
      rig.headGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.08;
      rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, isHarshit ? -0.05 : 0.06, 0.18);
    } else if (action === 'holdhands') {
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.14, 0.18);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -1.28, 0.2);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.28, 0.2);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.28, 0.2);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.28, 0.2);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.06, 0.18);
      rig.headGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.06;
      rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, isHarshit ? -0.05 : 0.06, 0.18);
    } else if (action === 'feed') {
      if (isHarshit) {
        rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.12, 0.18);
        rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.95, 0.18);
        rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.08, 0.18);
        rig.rightArm.rotation.x = THREE.MathUtils.lerp(
          rig.rightArm.rotation.x,
          -1.46 + Math.sin(elapsed * 2.2) * 0.04,
          0.2,
        );
        rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.18, 0.2);
        rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.04, 0.18);
        rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0.05, 0.18);
        rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, -0.04, 0.18);
      } else {
        rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.1, 0.18);
        rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -1.08, 0.18);
        rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.08, 0.18);
        rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.2, 0.18);
        rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.2, 0.18);
        rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0.02, 0.18);
        rig.headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.06;
        rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, 0.08, 0.18);
      }
    } else {
      // 'dine': Warm relaxed candlelight eye contact across the table
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, -0.02, 0.18);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -1.05, 0.18);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.05, 0.18);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.16, 0.18);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.16, 0.18);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0.02, 0.18);
      rig.headGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.1;
      rig.headGroup.rotation.z = Math.sin(elapsed * 0.5) * 0.04;
    }
  } else if (action === 'hug') {
    // Super close chest-to-chest tight hug with arms wrapped securely around shoulders/back
    const sway = Math.sin(elapsed * 2.2) * 0.025;
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(
      rig.bodyPivot.position.y,
      Math.sin(elapsed * 2.8) * 0.01,
      0.2,
    );
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.02, 0.2);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, sway, 0.2);
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.2);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.2);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0, 0.2);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0, 0.2);
    // Offset Harshit & Khushi arm heights slightly so sleeves wrap cleanly without colliding
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(
      rig.leftArm.rotation.x,
      isHarshit ? -1.42 : -1.24,
      0.22,
    );
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(
      rig.rightArm.rotation.x,
      isHarshit ? -1.42 : -1.24,
      0.22,
    );
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.48, 0.22);
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.48, 0.22);
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0.06, 0.2);
    rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, -0.14, 0.2);
    rig.headGroup.rotation.z = THREE.MathUtils.lerp(
      rig.headGroup.rotation.z,
      0.12 + sway * 0.4,
      0.2,
    );
  } else if (action === 'kiss') {
    // Unmistakable romantic kiss: Khushi lifts on tiptoes, Harshit leans slightly down, heads tilt gently, lips meet cleanly
    const kissPulse = 0.5 - 0.5 * Math.cos(elapsed * 2.5);
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(
      rig.bodyPivot.position.y,
      isHarshit ? -0.015 : 0.062,
      0.22,
    );
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(
      rig.bodyPivot.rotation.x,
      0.03 + kissPulse * 0.04,
      0.2,
    );
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.2);
    // Subtle tiptoe stance for Khushi
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, isHarshit ? 0 : -0.08, 0.2);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, isHarshit ? 0 : 0.06, 0.2);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, isHarshit ? 0 : 0.14, 0.2);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0, 0.2);
    // Harshit holds her waist softly; Khushi lifts arms tenderly toward his shoulders
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(
      rig.leftArm.rotation.x,
      isHarshit ? -0.82 : -1.36,
      0.2,
    );
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(
      rig.rightArm.rotation.x,
      isHarshit ? -0.82 : -1.36,
      0.2,
    );
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.34, 0.2);
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.34, 0.2);
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(
      rig.headGroup.rotation.x,
      isHarshit ? 0.11 + kissPulse * 0.04 : -0.14 - kissPulse * 0.04,
      0.22,
    );
    rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0, 0.2);
    rig.headGroup.rotation.z = THREE.MathUtils.lerp(
      rig.headGroup.rotation.z,
      0.15,
      0.2,
    );
  } else if (action === 'carry') {
    // Piggyback ride: Harshit carries Khushi on his back and can walk around the park!
    if (isHarshit) {
      const stride = isMoving ? Math.sin(elapsed * 7.8) : 0;
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(
        rig.bodyPivot.position.y,
        isMoving ? Math.abs(Math.cos(elapsed * 7.8)) * 0.025 : 0,
        0.22,
      );
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.16, 0.2);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.2);
      rig.leftLeg.rotation.x = stride * 0.4;
      rig.rightLeg.rotation.x = -stride * 0.4;
      rig.leftKnee.rotation.x = Math.max(0, -stride) * 0.36;
      rig.rightKnee.rotation.x = Math.max(0, stride) * 0.36;
      // Arms reach back under Khushi's knees to hold her securely
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, 0.62, 0.2);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, 0.62, 0.2);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.22, 0.2);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.22, 0.2);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.1, 0.2);
      rig.headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.08;
      rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, 0, 0.2);
    } else {
      // Khushi wraps legs around Harshit's waist & arms warmly over his shoulders
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(
        rig.bodyPivot.position.y,
        isMoving ? Math.abs(Math.cos(elapsed * 7.8)) * 0.025 : Math.sin(elapsed * 2.4) * 0.01,
        0.22,
      );
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.14, 0.2);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.2);
      rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -0.95, 0.22);
      rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -0.95, 0.22);
      rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 1.45, 0.22);
      rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 1.45, 0.22);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -1.25, 0.2);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.25, 0.2);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.2, 0.2);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.2, 0.2);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.06, 0.2);
      rig.headGroup.rotation.y = Math.sin(elapsed * 1.5) * 0.12;
      rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, 0.06, 0.2);
    }
  } else if (action === 'flower') {
    // Romantic rose gesture: Harshit kneels on one knee holding a red rose; Khushi reacts happily!
    if (isHarshit) {
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, -0.33, 0.2);
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.05, 0.18);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.18);
      rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -1.45, 0.2);
      rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 1.45, 0.2);
      rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0.42, 0.2);
      rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 1.2, 0.2);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.2, 0.18);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.15, 0.18);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(
        rig.rightArm.rotation.x,
        -1.26 + Math.sin(elapsed * 2.2) * 0.04,
        0.2,
      );
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.18, 0.2);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.18, 0.18);
      rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0, 0.18);
      rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, 0.04, 0.18);
    } else {
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(
        rig.bodyPivot.position.y,
        Math.abs(Math.sin(elapsed * 3.0)) * 0.02,
        0.2,
      );
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.06, 0.18);
      rig.bodyPivot.rotation.z = Math.sin(elapsed * 2.4) * 0.04;
      rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.18);
      rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.18);
      rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0, 0.18);
      rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0, 0.18);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -1.78, 0.2);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.78, 0.2);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.22, 0.2);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.22, 0.2);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0.14, 0.18);
      rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0, 0.18);
      rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, -0.1, 0.18);
    }
  } else if (action === 'selfie') {
    // Cozy side-by-side selfie pose: Harshit holds up phone, both lean heads sweetly toward each other
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(
      rig.bodyPivot.position.y,
      Math.sin(elapsed * 2.2) * 0.01,
      0.2,
    );
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0, 0.18);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(
      rig.bodyPivot.rotation.z,
      isHarshit ? -0.05 : 0.05,
      0.18,
    );
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.18);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.18);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0, 0.18);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0, 0.18);
    if (isHarshit) {
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.35, 0.2);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.18, 0.2);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.62, 0.22);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.08, 0.22);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.04, 0.18);
      rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0.08, 0.18);
      rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, -0.12, 0.18);
    } else {
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.45, 0.2);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.24, 0.2);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -2.08, 0.22);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.34, 0.22);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -0.03, 0.18);
      rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, -0.08, 0.18);
      rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, 0.14, 0.18);
    }
  } else if (action === 'dance') {
    const step = Math.sin(elapsed * 4.8);
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(
      rig.bodyPivot.position.y,
      Math.abs(Math.sin(elapsed * 4.8)) * 0.045,
      0.2,
    );
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.04, 0.18);
    rig.bodyPivot.rotation.z = Math.sin(elapsed * 2.4) * 0.06;
    rig.leftLeg.rotation.x = step * 0.28;
    rig.rightLeg.rotation.x = -step * 0.28;
    rig.leftKnee.rotation.x = Math.max(0, -step) * 0.35;
    rig.rightKnee.rotation.x = Math.max(0, step) * 0.35;
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.96, 0.18);
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -0.96, 0.18);
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.18, 0.18);
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.18, 0.18);
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0, 0.18);
    rig.headGroup.rotation.y = Math.sin(elapsed * 2.4) * 0.1;
    rig.headGroup.rotation.z = Math.sin(elapsed * 2.4) * 0.07;
  } else if (action === 'wave') {
    // Cheerful duck-feeding / greeting wave
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(
      rig.bodyPivot.position.y,
      Math.sin(elapsed * 3.0) * 0.015,
      0.2,
    );
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.04, 0.18);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.18);
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.2);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.2);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0, 0.2);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0, 0.2);
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.15, 0.18);
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.12, 0.18);
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -2.25, 0.22);
    rig.rightArm.rotation.z = 0.35 + Math.sin(elapsed * 7.5) * 0.28;
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0.05, 0.18);
    rig.headGroup.rotation.y = Math.sin(elapsed * 1.6) * 0.12;
    rig.headGroup.rotation.z = 0.06;
  } else if (action === 'chai') {
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(
      rig.bodyPivot.position.y,
      Math.sin(elapsed * 2.0) * 0.012,
      0.2,
    );
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0, 0.18);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.18);
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.18);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.18);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0, 0.18);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0, 0.18);
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.18, 0.18);
    rig.rightArm.rotation.x = -1.15 + Math.sin(elapsed * 2.8) * 0.16;
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.06, 0.18);
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.06, 0.18);
    rig.headGroup.rotation.x = Math.sin(elapsed * 2.8) * 0.04;
    rig.headGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.08;
    rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, 0, 0.18);
  } else if (isMoving) {
    const stride = Math.sin(elapsed * 9.0);
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(
      rig.bodyPivot.position.y,
      Math.abs(Math.cos(elapsed * 9.0)) * 0.032,
      0.25,
    );
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.035, 0.18);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.18);
    rig.leftLeg.rotation.x = stride * 0.48;
    rig.rightLeg.rotation.x = -stride * 0.48;
    rig.leftKnee.rotation.x = Math.max(0, -stride) * 0.42;
    rig.rightKnee.rotation.x = Math.max(0, stride) * 0.42;
    rig.leftArm.rotation.x = -stride * 0.34;
    rig.rightArm.rotation.x = stride * 0.34;
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.08, 0.18);
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.08, 0.18);
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0, 0.18);
    rig.headGroup.rotation.z = Math.sin(elapsed * 4.5) * 0.025;
    rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0, 0.18);
  } else {
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(
      rig.bodyPivot.position.y,
      Math.sin(elapsed * 2.0) * 0.012,
      0.2,
    );
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0, 0.18);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, 0.18);
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.18);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.18);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0, 0.18);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0, 0.18);
    // Gentle hand-holding inclination toward each other when standing side-by-side
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(
      rig.leftArm.rotation.x,
      isHarshit ? 0 : -0.14,
      0.15,
    );
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(
      rig.rightArm.rotation.x,
      isHarshit ? -0.14 : 0,
      0.15,
    );
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(
      rig.leftArm.rotation.z,
      isHarshit ? -0.07 : 0.14,
      0.15,
    );
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(
      rig.rightArm.rotation.z,
      isHarshit ? -0.14 : 0.07,
      0.15,
    );
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0, 0.15);
    rig.headGroup.rotation.y = Math.sin(elapsed * 0.85) * 0.08;
    rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, 0, 0.15);
  }
}
