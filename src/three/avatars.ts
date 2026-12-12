import * as THREE from 'three';
import type { CharacterRole, EmoteType } from '../types/museum';
import { createHeartSpriteTexture, createPetalSpriteTexture } from './textures';

export interface CoupleAvatarRig {
  role: CharacterRole;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  pelvisPivot: THREE.Group;
  spinePivot: THREE.Group;
  neckPivot: THREE.Group;
  head: THREE.Group;
  eyeL: THREE.Mesh;
  eyeR: THREE.Mesh;
  eyeClosedL: THREE.Mesh;
  eyeClosedR: THREE.Mesh;
  cheekBlushL?: THREE.Mesh;
  cheekBlushR?: THREE.Mesh;
  hairBackPivot?: THREE.Group;
  hairSideLPivot?: THREE.Group;
  hairSideRPivot?: THREE.Group;
  leftShoulderPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  leftWristPivot: THREE.Group;
  rightShoulderPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  rightWristPivot: THREE.Group;
  leftHipPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  leftAnklePivot: THREE.Group;
  rightHipPivot: THREE.Group;
  rightKneePivot: THREE.Group;
  rightAnklePivot: THREE.Group;
  ringBox?: THREE.Group;
  ringGlow?: THREE.PointLight;
  teaCup?: THREE.Group;
  dinnerGlass?: THREE.Group;
  contactShadowMat: THREE.MeshBasicMaterial;
  headLabelAnchor: THREE.Object3D;
  metrics: {
    hipH: number;
    thighLen: number;
    shinLen: number;
    ankleH: number;
    heelZ: number;
    toeZ: number;
    baseLabelY: number;
    spineBaseY: number;
  };
  state: {
    x: number;
    z: number;
    yaw: number;
    isMoving: boolean;
    walkTogetherLean: number;
    emote: EmoteType;
    walkPhase: number;
    kneelAmount: number;
    hugAmount: number;
    kissAmount: number;
    slowDanceAmount: number;
    foreheadKissAmount: number;
    heartHandsAmount: number;
    giveRoseAmount: number;
    carryAmount: number;
    sitAmount: number;
    chatAmount: number;
    teaAmount: number;
    dinnerAmount: number;
    blinkTimer: number;
    carryLocalX: number;
    carryLocalY: number;
    carryTiltZ: number;
    carryYawOffset: number;
  };
  dispose: () => void;
}

// Seamless tapered human limb with smooth hemispherical joint caps at y = 0 and y = -length
// so upper & lower segments blend cleanly at elbows and knees with ZERO separate ball-joint spheres.
function createSeamlessTaperedLimb(
  rTop: number,
  rMid: number,
  rBot: number,
  length: number,
  radialSegs = 22,
  zFlatten = 1.0,
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  // Top hemisphere cap centered at (0, 0) with radius rTop
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(0.0008, Math.sin(a) * rTop), Math.cos(a) * rTop));
  }
  pts.push(new THREE.Vector2(rTop, -length * 0.12));
  pts.push(new THREE.Vector2(rMid, -length * 0.52));
  pts.push(new THREE.Vector2(rBot, -length * 0.88));
  // Bottom hemisphere cap centered at (0, -length) with radius rBot
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        Math.max(0.0008, Math.cos(a) * rBot),
        -length - Math.sin(a) * rBot,
      ),
    );
  }
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  if (zFlatten !== 1.0) {
    geo.scale(1, 1, zFlatten);
  }
  geo.computeVertexNormals();
  return geo;
}

// Curved eye patch conforming cleanly onto the sculpted 3D human face (+Z)
function createCurvedEyeGeo(
  width: number,
  height: number,
  ellipsoidRx: number,
  ellipsoidRy: number,
  ellipsoidRz: number,
  offsetZ = 0.0028,
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 8, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / ellipsoidRx;
    const ny = y / ellipsoidRy;
    const inside = Math.max(0.08, 1 - nx * nx - ny * ny);
    const zCurve = (Math.sqrt(inside) - 1) * ellipsoidRz + offsetZ;
    pos.setZ(i, zCurve);
  }
  geo.computeVertexNormals();
  return geo;
}

// Sleek sculpted human hand with fingers & thumb (+Z forward)
function createSleekHandMesh(
  side: 'L' | 'R',
  skinMat: THREE.Material,
  scaleFactor: number,
  isSoftwareGl: boolean,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const hand = new THREE.Group();
  const s = scaleFactor;
  const inwardSign = side === 'L' ? -1 : 1;

  const palmPts = [
    new THREE.Vector2(0.001, 0.008 * s),
    new THREE.Vector2(0.022 * s, -0.008 * s),
    new THREE.Vector2(0.024 * s, -0.036 * s),
    new THREE.Vector2(0.021 * s, -0.058 * s),
    new THREE.Vector2(0.001, -0.064 * s),
  ];
  const palmGeo = new THREE.LatheGeometry(palmPts, 16);
  palmGeo.scale(0.5, 1.0, 1.08);
  palmGeo.computeVertexNormals();
  disposables.push(palmGeo);

  const palmMesh = new THREE.Mesh(palmGeo, skinMat);
  palmMesh.castShadow = !isSoftwareGl;
  hand.add(palmMesh);

  const fingerSpecs = [
    { z: 0.015 * s, len: 0.04 * s, r: 0.0056 * s, yOff: -0.054 * s, curl: 0.2 },
    { z: 0.005 * s, len: 0.045 * s, r: 0.0058 * s, yOff: -0.056 * s, curl: 0.22 },
    { z: -0.005 * s, len: 0.041 * s, r: 0.0055 * s, yOff: -0.054 * s, curl: 0.24 },
    { z: -0.014 * s, len: 0.033 * s, r: 0.0049 * s, yOff: -0.05 * s, curl: 0.26 },
  ];
  for (const f of fingerSpecs) {
    const fingerGeo = new THREE.CapsuleGeometry(f.r, f.len * 0.72, 5, 8);
    disposables.push(fingerGeo);
    const finger = new THREE.Mesh(fingerGeo, skinMat);
    finger.position.set(inwardSign * 0.004 * s, f.yOff - f.len * 0.36, f.z);
    finger.rotation.z = inwardSign * f.curl;
    hand.add(finger);
  }

  const thumbGeo = new THREE.CapsuleGeometry(0.0062 * s, 0.024 * s, 5, 8);
  disposables.push(thumbGeo);
  const thumb = new THREE.Mesh(thumbGeo, skinMat);
  thumb.position.set(inwardSign * 0.008 * s, -0.03 * s, 0.022 * s);
  thumb.rotation.x = -0.44;
  thumb.rotation.z = inwardSign * 0.28;
  hand.add(thumb);

  return hand;
}

// White dress sneakers for Boy, white ankle boots for Girl
function createFootwearMesh(
  isIqbal: boolean,
  upperMat: THREE.Material,
  soleMat: THREE.Material,
  ankleH: number,
  scaleFactor: number,
  isSoftwareGl: boolean,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const shoe = new THREE.Group();
  const s = scaleFactor;

  const soleShape = new THREE.Shape();
  const w = (isIqbal ? 0.046 : 0.04) * s;
  const heelZ = -0.056 * s;
  const toeZ = (isIqbal ? 0.145 : 0.13) * s;
  soleShape.moveTo(-w * 0.82, heelZ);
  soleShape.bezierCurveTo(-w * 1.02, heelZ + 0.05 * s, -w * 1.02, toeZ - 0.055 * s, -w * 0.68, toeZ - 0.012 * s);
  soleShape.bezierCurveTo(-w * 0.3, toeZ + 0.015 * s, w * 0.3, toeZ + 0.015 * s, w * 0.68, toeZ - 0.012 * s);
  soleShape.bezierCurveTo(w * 1.02, toeZ - 0.055 * s, w * 1.02, heelZ + 0.05 * s, w * 0.82, heelZ);
  soleShape.bezierCurveTo(w * 0.42, heelZ - 0.016 * s, -w * 0.42, heelZ - 0.016 * s, -w * 0.82, heelZ);

  const soleDepth = 0.018 * s;
  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: soleDepth,
    bevelEnabled: true,
    bevelThickness: 0.004 * s,
    bevelSize: 0.003 * s,
    bevelSegments: 2,
    curveSegments: 14,
  });
  soleGeo.rotateX(Math.PI / 2);
  soleGeo.computeBoundingBox();
  const soleMinY = soleGeo.boundingBox?.min.y ?? -0.02;
  soleGeo.translate(0, -ankleH - soleMinY, 0);
  disposables.push(soleGeo);

  const soleMesh = new THREE.Mesh(soleGeo, soleMat);
  soleMesh.castShadow = !isSoftwareGl;
  shoe.add(soleMesh);

  if (isIqbal) {
    // Boy: sleek white dress sneaker
    const upperGeo = new THREE.SphereGeometry(0.046 * s, 18, 14);
    upperGeo.scale(0.92, 0.68, 1.98);
    disposables.push(upperGeo);
    const upperMesh = new THREE.Mesh(upperGeo, upperMat);
    upperMesh.position.set(0, -ankleH + 0.042 * s, 0.042 * s);
    upperMesh.castShadow = !isSoftwareGl;
    shoe.add(upperMesh);

    const collarGeo = new THREE.CylinderGeometry(0.038 * s, 0.042 * s, 0.038 * s, 16);
    disposables.push(collarGeo);
    const collar = new THREE.Mesh(collarGeo, upperMat);
    collar.position.set(0, -ankleH + 0.06 * s, -0.005 * s);
    shoe.add(collar);
  } else {
    // Girl: sleek white ankle boot with subtle block heel
    const heelGeo = new THREE.BoxGeometry(0.054 * s, 0.022 * s, 0.052 * s);
    disposables.push(heelGeo);
    const heel = new THREE.Mesh(heelGeo, soleMat);
    heel.position.set(0, -ankleH + 0.012 * s, -0.024 * s);
    shoe.add(heel);

    const vampGeo = new THREE.SphereGeometry(0.042 * s, 18, 14);
    vampGeo.scale(0.9, 0.72, 1.92);
    disposables.push(vampGeo);
    const vamp = new THREE.Mesh(vampGeo, upperMat);
    vamp.position.set(0, -ankleH + 0.044 * s, 0.036 * s);
    vamp.castShadow = !isSoftwareGl;
    shoe.add(vamp);

    const shaftGeo = new THREE.CylinderGeometry(0.042 * s, 0.044 * s, 0.115 * s, 18);
    disposables.push(shaftGeo);
    const shaft = new THREE.Mesh(shaftGeo, upperMat);
    shaft.position.set(0, -ankleH + 0.095 * s, -0.004 * s);
    shaft.castShadow = !isSoftwareGl;
    shoe.add(shaft);
  }

  return shoe;
}

// Expressive stylized anime/editorial 3D human eye texture
function createHumanEyeTexture(isFemale: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Crisp sclera almond
  ctx.fillStyle = '#fffdf9';
  ctx.beginPath();
  ctx.ellipse(128, 134, 96, isFemale ? 84 : 74, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm rich espresso iris
  const irisGrad = ctx.createRadialGradient(128, 122, 8, 128, 136, 68);
  irisGrad.addColorStop(0, '#140e0c');
  irisGrad.addColorStop(0.55, isFemale ? '#2e1d18' : '#3a261e');
  irisGrad.addColorStop(1, isFemale ? '#54352a' : '#5e3f32');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.ellipse(128, 136, 62, isFemale ? 68 : 60, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pupil
  ctx.fillStyle = '#0c0807';
  ctx.beginPath();
  ctx.ellipse(128, 134, 28, isFemale ? 32 : 28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft amber iris highlight
  ctx.fillStyle = 'rgba(224, 175, 138, 0.32)';
  ctx.beginPath();
  ctx.ellipse(128, 172, 36, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glossy twin catchlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(102, 108, isFemale ? 17 : 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(154, 154, 8, 0, Math.PI * 2);
  ctx.fill();

  // Clean dark upper lash line
  ctx.strokeStyle = '#181110';
  ctx.lineWidth = isFemale ? 16 : 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 146, 86, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  if (isFemale) {
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(202, 96);
    ctx.quadraticCurveTo(222, 84, 234, 72);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createClosedEyeTexture(isFemale: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);

  ctx.strokeStyle = '#1b1412';
  ctx.lineWidth = isFemale ? 14 : 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 36, 76, Math.PI * 0.16, Math.PI * 0.84);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// High-res natural human face map with brows, warm blush, lips & smile on +Z
function createHumanFaceMap(skinHex: string, isFemale: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 1024, 1024);

  // Center at u = 0.5 (+Z after skullMesh.rotation.y = -Math.PI / 2)
  const cx = 512;

  // Gentle natural cheek blush
  const blushR = isFemale ? 54 : 36;
  const blushA = isFemale ? 0.36 : 0.18;
  for (const bx of [cx - 80, cx + 80]) {
    const grad = ctx.createRadialGradient(bx, 580, 4, bx, 580, blushR);
    grad.addColorStop(0, `rgba(240, 124, 134, ${blushA})`);
    grad.addColorStop(1, 'rgba(240, 124, 134, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bx, 580, blushR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clean eyebrows well above eye sockets
  ctx.strokeStyle = isFemale ? '#3b2314' : '#1f1a18';
  ctx.lineWidth = isFemale ? 9 : 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 104, 434);
  ctx.quadraticCurveTo(cx - 72, 418, cx - 38, 432);
  ctx.moveTo(cx + 38, 432);
  ctx.quadraticCurveTo(cx + 72, 418, cx + 104, 434);
  ctx.stroke();

  // Warm natural smile & soft lips
  ctx.fillStyle = isFemale ? 'rgba(218, 118, 124, 0.72)' : 'rgba(182, 108, 96, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, 646, isFemale ? 24 : 26, isFemale ? 10 : 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isFemale ? '#9b4448' : '#7b4138';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, 624, 28, 0.24 * Math.PI, 0.76 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHairStrandGeo(
  rTop: number,
  rMid: number,
  rBot: number,
  length: number,
  curveBackZ: number,
): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0.006),
    new THREE.Vector2(rTop, -length * 0.14),
    new THREE.Vector2(rMid, -length * 0.55),
    new THREE.Vector2(rBot, -length * 0.9),
    new THREE.Vector2(0.001, -length),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, -y / length));
    pos.setZ(i, pos.getZ(i) * 0.65 + Math.sin(t * Math.PI * 0.85) * curveBackZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createHumanCharacter(role: CharacterRole, isSoftwareGl: boolean): CoupleAvatarRig {
  const isIqbal = role === 'iqbal';
  const disposables: Array<{ dispose: () => void }> = [];

  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const pelvisPivot = new THREE.Group();
  pelvisPivot.rotation.order = 'YXZ';
  pelvisPivot.position.set(0, 0, 0);
  bodyPivot.add(pelvisPivot);

  // Sleek ~6.5-head stylized 3D human proportions:
  // Boy ~ 1.75m tall (head ~ 0.265m -> 1.75 / 0.265 = 6.6 heads)
  // Girl ~ 1.62m tall (head ~ 0.248m -> 1.62 / 0.248 = 6.53 heads)
  const ankleH = isIqbal ? 0.08 : 0.075;
  const shinLen = isIqbal ? 0.41 : 0.375;
  const thighLen = isIqbal ? 0.42 : 0.385;
  const hipH = ankleH + shinLen + thighLen; // Boy: 0.91, Girl: 0.835
  const spineBaseY = hipH + 0.11; // Boy: 1.02, Girl: 0.945
  const torsoHeight = isIqbal ? 0.415 : 0.365;
  const upperArmLen = isIqbal ? 0.275 : 0.245;
  const forearmLen = isIqbal ? 0.245 : 0.215;
  const scaleFactor = isIqbal ? 1.0 : 0.9;
  const heelZ = -0.056 * scaleFactor;
  const toeZ = (isIqbal ? 0.145 : 0.13) * scaleFactor;

  const skinColorHex = isIqbal ? '#f1c4ac' : '#f6cdba';
  const faceMap = createHumanFaceMap(skinColorHex, !isIqbal);
  disposables.push(faceMap);

  const skinMat = new THREE.MeshStandardMaterial({
    color: isIqbal ? 0xf1c4ac : 0xf6cdba,
    roughness: 0.65,
    metalness: 0.02,
    envMapIntensity: 0.75,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceMap,
    roughness: 0.65,
    metalness: 0.02,
    envMapIntensity: 0.75,
  });

  const eyeTex = createHumanEyeTexture(!isIqbal);
  const closedEyeTex = createClosedEyeTexture(!isIqbal);
  disposables.push(eyeTex, closedEyeTex);

  const eyeMat = new THREE.MeshStandardMaterial({
    map: eyeTex,
    transparent: true,
    roughness: 0.16,
    metalness: 0.04,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const closedEyeMat = new THREE.MeshStandardMaterial({
    map: closedEyeTex,
    transparent: true,
    roughness: 0.65,
    metalness: 0.02,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Classic Hair Palettes:
  // Boy: Dark wavy espresso-black (#1f1a18)
  // Girl: Smooth long chestnut-brown (#3c2419)
  const hairMat = new THREE.MeshStandardMaterial({
    color: isIqbal ? 0x1f1a18 : 0x3c2419,
    roughness: 0.56,
    metalness: 0.03,
    envMapIntensity: 0.75,
  });
  const backHairSheetMat = new THREE.MeshStandardMaterial({
    color: 0x3c2419,
    roughness: 0.56,
    metalness: 0.03,
    envMapIntensity: 0.75,
    side: THREE.DoubleSide,
  });
  disposables.push(backHairSheetMat);

  // Boy Classic Outfit: Cream/off-white sleeveless knit vest over royal-blue collared long-sleeve shirt,
  // slim charcoal-black trousers, and white dress sneakers
  const creamVestMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe4,
    roughness: 0.78,
    metalness: 0.01,
  });
  const creamRibMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd0,
    roughness: 0.8,
    metalness: 0.01,
  });
  const royalBlueShirtMat = new THREE.MeshStandardMaterial({
    color: 0x264b8d,
    roughness: 0.68,
    metalness: 0.02,
  });
  const charcoalTrouserMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.74,
    metalness: 0.02,
  });

  // Girl Classic Outfit: Pastel baby-blue fitted long-sleeve top, high-waisted off-white straight-leg trousers, white ankle boots
  const babyBlueTopMat = new THREE.MeshStandardMaterial({
    color: 0x9bb7e8,
    roughness: 0.68,
    metalness: 0.02,
  });
  const offWhiteTrouserMat = new THREE.MeshStandardMaterial({
    color: 0xf3f1ec,
    roughness: 0.72,
    metalness: 0.02,
  });
  const whiteShoeMat = new THREE.MeshStandardMaterial({
    color: 0xf8f7f4,
    roughness: 0.45,
    metalness: 0.03,
  });
  const shoeSoleMat = new THREE.MeshStandardMaterial({
    color: 0xe5e0d8,
    roughness: 0.65,
    metalness: 0.02,
  });

  disposables.push(
    skinMat,
    faceMat,
    eyeMat,
    closedEyeMat,
    hairMat,
    creamVestMat,
    creamRibMat,
    royalBlueShirtMat,
    charcoalTrouserMat,
    babyBlueTopMat,
    offWhiteTrouserMat,
    whiteShoeMat,
    shoeSoleMat,
  );

  // Soft contact shadow disc
  const shadowGeo = new THREE.CircleGeometry(0.32, 24);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x221d1a,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  disposables.push(shadowGeo, shadowMat);
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.008;
  group.add(contactShadow);

  const trouserMat = isIqbal ? charcoalTrouserMat : offWhiteTrouserMat;

  // 1. Pelvis & High-Waisted / Classic Trousers Base
  const pelvisGeo = new THREE.LatheGeometry(
    isIqbal
      ? [
          new THREE.Vector2(0.001, -0.055),
          new THREE.Vector2(0.128, -0.015),
          new THREE.Vector2(0.14, 0.055),
          new THREE.Vector2(0.134, 0.13),
          new THREE.Vector2(0.001, 0.14),
        ]
      : [
          new THREE.Vector2(0.001, -0.05),
          new THREE.Vector2(0.122, -0.015),
          new THREE.Vector2(0.132, 0.048),
          new THREE.Vector2(0.108, 0.155), // High-waisted fit
          new THREE.Vector2(0.001, 0.165),
        ],
    24,
  );
  pelvisGeo.scale(1.06, 1, 0.78);
  pelvisGeo.computeVertexNormals();
  disposables.push(pelvisGeo);
  pelvisPivot.position.set(0, hipH, 0);

  const pelvisMesh = new THREE.Mesh(pelvisGeo, trouserMat);
  pelvisMesh.position.y = 0;
  pelvisMesh.castShadow = !isSoftwareGl;
  pelvisPivot.add(pelvisMesh);

  // 2. Seamless Tapered Legs (Zero sphere ball joints at knees!)
  const kneeR = isIqbal ? 0.05 : 0.046;
  const thighGeo = createSeamlessTaperedLimb(
    isIqbal ? 0.068 : 0.062,
    isIqbal ? 0.06 : 0.054,
    kneeR,
    thighLen,
    22,
    0.97,
  );
  const shinGeo = createSeamlessTaperedLimb(
    kneeR,
    isIqbal ? 0.046 : 0.045,
    isIqbal ? 0.038 : 0.042, // Straight-leg off-white drape on Girl, slim taper on Boy
    shinLen,
    22,
    0.97,
  );
  disposables.push(thighGeo, shinGeo);

  const makeLeg = (xOffset: number) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(xOffset, 0, 0);

    const thighMesh = new THREE.Mesh(thighGeo, trouserMat);
    thighMesh.castShadow = !isSoftwareGl;
    hipPivot.add(thighMesh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -thighLen, 0);
    hipPivot.add(kneePivot);

    const shinMesh = new THREE.Mesh(shinGeo, trouserMat);
    shinMesh.castShadow = !isSoftwareGl;
    kneePivot.add(shinMesh);

    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -shinLen, 0);
    kneePivot.add(anklePivot);

    const footwear = createFootwearMesh(
      isIqbal,
      whiteShoeMat,
      shoeSoleMat,
      ankleH,
      scaleFactor,
      isSoftwareGl,
      disposables,
    );
    anklePivot.add(footwear);

    return { hipPivot, kneePivot, anklePivot };
  };

  const rightLeg = makeLeg(isIqbal ? -0.082 : -0.068);
  const leftLeg = makeLeg(isIqbal ? 0.082 : 0.068);
  pelvisPivot.add(rightLeg.hipPivot, leftLeg.hipPivot);

  // 3. Sleek Upper Torso & Classic Outfits
  const spinePivot = new THREE.Group();
  spinePivot.position.set(0, spineBaseY - hipH, 0);
  pelvisPivot.add(spinePivot);

  if (isIqbal) {
    // Royal-blue collared shirt inner chest & neckline (recessed cleanly inside outer cream vest)
    const shirtGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, -0.01),
        new THREE.Vector2(0.124, 0.01),
        new THREE.Vector2(0.138, 0.16),
        new THREE.Vector2(0.15, 0.33),
        new THREE.Vector2(0.128, 0.395),
        new THREE.Vector2(0.062, 0.42),
        new THREE.Vector2(0.001, 0.42),
      ],
      24,
    );
    shirtGeo.scale(1.08, 1, 0.72);
    shirtGeo.computeVertexNormals();
    disposables.push(shirtGeo);
    const shirtMesh = new THREE.Mesh(shirtGeo, royalBlueShirtMat);
    shirtMesh.castShadow = !isSoftwareGl;
    spinePivot.add(shirtMesh);

    // Cream/off-white sleeveless knit vest with +0.018 radial clearance over the blue shirt (zero clipping!)
    const vestUpperMat = creamVestMat.clone();
    vestUpperMat.side = THREE.DoubleSide;
    disposables.push(vestUpperMat);

    // Solid lower vest torso below the V-neck apex (y = 0.012 to y = 0.195)
    const vestLowerGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0.01),
        new THREE.Vector2(0.143, 0.012),
        new THREE.Vector2(0.158, 0.16),
        new THREE.Vector2(0.161, 0.195),
        new THREE.Vector2(0.001, 0.195),
      ],
      26,
    );
    vestLowerGeo.scale(1.12, 1, 0.78);
    vestLowerGeo.computeVertexNormals();
    disposables.push(vestLowerGeo);
    const vestLower = new THREE.Mesh(vestLowerGeo, creamVestMat);
    vestLower.castShadow = !isSoftwareGl;
    spinePivot.add(vestLower);

    // Open V-neck upper vest shell wrapping back & sides cleanly (+0.019 outside shirt)
    const vestUpperGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.161, 0.192),
        new THREE.Vector2(0.169, 0.33),
        new THREE.Vector2(0.148, 0.392),
      ],
      28,
      Math.PI * 0.14,
      Math.PI * 1.72,
    );
    vestUpperGeo.scale(1.12, 1, 0.78);
    vestUpperGeo.computeVertexNormals();
    disposables.push(vestUpperGeo);
    const vestShell = new THREE.Mesh(vestUpperGeo, vestUpperMat);
    vestShell.castShadow = !isSoftwareGl;
    spinePivot.add(vestShell);

    // Front V-neck chest wedges filling cleanly from the lower vest up to the collar shoulders
    const vWedgeShapeL = new THREE.Shape();
    vWedgeShapeL.moveTo(0.0, 0.0);
    vWedgeShapeL.lineTo(0.078, 0.0);
    vWedgeShapeL.lineTo(0.072, 0.194);
    vWedgeShapeL.lineTo(0.058, 0.194);
    vWedgeShapeL.closePath();
    const vWedgeGeoL = new THREE.ExtrudeGeometry(vWedgeShapeL, {
      depth: 0.014,
      bevelEnabled: false,
    });
    disposables.push(vWedgeGeoL);
    const vWedgeL = new THREE.Mesh(vWedgeGeoL, creamVestMat);
    vWedgeL.position.set(0.0, 0.194, 0.121);
    vWedgeL.rotation.y = -0.18;
    vWedgeL.rotation.x = -0.03;
    spinePivot.add(vWedgeL);

    const vWedgeShapeR = new THREE.Shape();
    vWedgeShapeR.moveTo(0.0, 0.0);
    vWedgeShapeR.lineTo(-0.078, 0.0);
    vWedgeShapeR.lineTo(-0.072, 0.194);
    vWedgeShapeR.lineTo(-0.058, 0.194);
    vWedgeShapeR.closePath();
    const vWedgeGeoR = new THREE.ExtrudeGeometry(vWedgeShapeR, {
      depth: 0.014,
      bevelEnabled: false,
    });
    disposables.push(vWedgeGeoR);
    const vWedgeR = new THREE.Mesh(vWedgeGeoR, creamVestMat);
    vWedgeR.position.set(0.0, 0.194, 0.121);
    vWedgeR.rotation.y = 0.18;
    vWedgeR.rotation.x = -0.03;
    spinePivot.add(vWedgeR);

    // Ribbed bottom hem of knit vest
    const vestHemGeo = new THREE.TorusGeometry(0.144, 0.014, 10, 26);
    vestHemGeo.rotateX(Math.PI / 2);
    vestHemGeo.scale(1.12, 1, 0.78);
    disposables.push(vestHemGeo);
    const vestHem = new THREE.Mesh(vestHemGeo, creamRibMat);
    vestHem.position.y = 0.014;
    spinePivot.add(vestHem);

    // Crisp V-neck ribbed trim bars proudly in front of vest & shirt
    const vBarGeo = new THREE.CapsuleGeometry(0.011, 0.185, 5, 10);
    disposables.push(vBarGeo);
    const vBarL = new THREE.Mesh(vBarGeo, creamRibMat);
    vBarL.position.set(0.032, 0.292, 0.132);
    vBarL.rotation.z = -0.31;
    vBarL.rotation.x = 0.08;
    const vBarR = new THREE.Mesh(vBarGeo, creamRibMat);
    vBarR.position.set(-0.032, 0.292, 0.132);
    vBarR.rotation.z = 0.31;
    vBarR.rotation.x = 0.08;
    spinePivot.add(vBarL, vBarR);

    // Folded royal-blue shirt collar flaps cleanly above vest neckline
    const collarRingGeo = new THREE.TorusGeometry(0.063, 0.014, 10, 22);
    collarRingGeo.rotateX(Math.PI / 2 + 0.12);
    disposables.push(collarRingGeo);
    const collarRing = new THREE.Mesh(collarRingGeo, royalBlueShirtMat);
    collarRing.position.set(0, 0.408, 0.004);
    spinePivot.add(collarRing);

    const flapGeo = new THREE.BoxGeometry(0.042, 0.03, 0.013);
    disposables.push(flapGeo);
    const flapL = new THREE.Mesh(flapGeo, royalBlueShirtMat);
    flapL.position.set(0.028, 0.39, 0.072);
    flapL.rotation.set(0.28, -0.35, -0.36);
    const flapR = new THREE.Mesh(flapGeo, royalBlueShirtMat);
    flapR.position.set(-0.028, 0.39, 0.072);
    flapR.rotation.set(0.28, 0.35, 0.36);
    spinePivot.add(flapL, flapR);
  } else {
    // Girl: Pastel baby-blue fitted long-sleeve top tucked neatly into high-waisted off-white trousers
    const topGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, -0.01),
        new THREE.Vector2(0.104, 0.0),
        new THREE.Vector2(0.112, 0.09),
        new THREE.Vector2(0.128, 0.21),
        new THREE.Vector2(0.125, 0.295),
        new THREE.Vector2(0.108, 0.345),
        new THREE.Vector2(0.054, 0.368),
        new THREE.Vector2(0.001, 0.368),
      ],
      26,
    );
    topGeo.scale(1.1, 1, 0.78);
    topGeo.computeVertexNormals();
    disposables.push(topGeo);
    const topMesh = new THREE.Mesh(topGeo, babyBlueTopMat);
    topMesh.castShadow = !isSoftwareGl;
    spinePivot.add(topMesh);

    // Subtle high-waisted off-white trouser waistband seam
    const waistGeo = new THREE.TorusGeometry(0.106, 0.012, 10, 26);
    waistGeo.rotateX(Math.PI / 2);
    waistGeo.scale(1.1, 1, 0.78);
    disposables.push(waistGeo);
    const waist = new THREE.Mesh(waistGeo, offWhiteTrouserMat);
    waist.position.y = 0.02;
    spinePivot.add(waist);

    // Clean neckline rim
    const neckRimGeo = new THREE.TorusGeometry(0.058, 0.009, 10, 22);
    neckRimGeo.rotateX(Math.PI / 2);
    disposables.push(neckRimGeo);
    const neckRim = new THREE.Mesh(neckRimGeo, babyBlueTopMat);
    neckRim.position.set(0, 0.362, 0.006);
    spinePivot.add(neckRim);
  }

  // 4. Seamless Single-Piece Sleek Long-Sleeve Arms (NO sphere ball joints at shoulders or elbows!)
  const sleeveMat = isIqbal ? royalBlueShirtMat : babyBlueTopMat;
  const elbowR = isIqbal ? 0.036 : 0.031;
  const upperArmGeo = createSeamlessTaperedLimb(
    isIqbal ? 0.044 : 0.037,
    isIqbal ? 0.04 : 0.034,
    elbowR,
    upperArmLen,
    18,
  );
  const forearmGeo = createSeamlessTaperedLimb(
    elbowR,
    isIqbal ? 0.033 : 0.028,
    isIqbal ? 0.028 : 0.024,
    forearmLen,
    18,
  );
  const wristCuffGeo = new THREE.TorusGeometry(isIqbal ? 0.029 : 0.025, 0.007, 8, 18);
  disposables.push(upperArmGeo, forearmGeo, wristCuffGeo);

  const makeArm = (side: 'L' | 'R', xOffset: number) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(xOffset, torsoHeight - 0.06, 0);

    const upperArm = new THREE.Mesh(upperArmGeo, sleeveMat);
    upperArm.castShadow = !isSoftwareGl;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -upperArmLen, 0);
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
    forearm.castShadow = !isSoftwareGl;
    elbowPivot.add(forearm);

    const wristCuff = new THREE.Mesh(wristCuffGeo, sleeveMat);
    wristCuff.rotation.x = Math.PI / 2;
    wristCuff.position.y = -forearmLen + 0.012;
    elbowPivot.add(wristCuff);

    const wristPivot = new THREE.Group();
    wristPivot.position.set(0, -forearmLen, 0);
    elbowPivot.add(wristPivot);

    wristPivot.add(
      createSleekHandMesh(side, skinMat, scaleFactor, isSoftwareGl, disposables),
    );

    return { shoulderPivot, elbowPivot, wristPivot };
  };

  const rightArm = makeArm('R', isIqbal ? -0.172 : -0.132);
  const leftArm = makeArm('L', isIqbal ? 0.172 : 0.132);
  spinePivot.add(rightArm.shoulderPivot, leftArm.shoulderPivot);

  // 5. Natural Human Neck & Sleek Sculpted Head (~6.5-head proportions)
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, torsoHeight - 0.004, 0);
  spinePivot.add(neckPivot);

  const neckGeo = new THREE.CylinderGeometry(
    isIqbal ? 0.043 : 0.036,
    isIqbal ? 0.049 : 0.041,
    0.088,
    18,
  );
  disposables.push(neckGeo);
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.position.y = 0.036;
  neckPivot.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.072, 0.004);
  neckPivot.add(head);

  const headRadius = isIqbal ? 0.128 : 0.118;
  const headXScale = 0.96;
  const headYScale = 1.08;
  const headZScale = 0.98;
  const headCenterY = headRadius * headYScale * 0.96;

  const skullGeo = new THREE.SphereGeometry(headRadius, 36, 28);
  const skullPos = skullGeo.attributes.position;
  for (let i = 0; i < skullPos.count; i++) {
    let x = skullPos.getX(i);
    let y = skullPos.getY(i);
    let z = skullPos.getZ(i);
    if (y < 0) {
      const t = Math.min(1, -y / headRadius);
      x *= 1 - t * (isIqbal ? 0.22 : 0.26);
      z *= 1 - t * 0.12;
      y *= 1.05;
    }
    skullPos.setXYZ(i, x * headXScale, y * headYScale, z * headZScale);
  }
  skullGeo.computeVertexNormals();
  disposables.push(skullGeo);

  const skullMesh = new THREE.Mesh(skullGeo, faceMat);
  skullMesh.rotation.y = -Math.PI / 2;
  skullMesh.position.y = headCenterY;
  skullMesh.castShadow = !isSoftwareGl;
  head.add(skullMesh);

  // Subtle sculpted human nose
  const noseGeo = new THREE.ConeGeometry(isIqbal ? 0.011 : 0.0095, 0.032, 12);
  noseGeo.rotateX(Math.PI * 0.42);
  disposables.push(noseGeo);
  const noseMesh = new THREE.Mesh(noseGeo, skinMat);
  noseMesh.position.set(0, headCenterY - headRadius * 0.12, headRadius * headZScale * 0.99);
  head.add(noseMesh);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.022, 12, 10);
  earGeo.scale(0.45, 0.95, 0.65);
  disposables.push(earGeo);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(headRadius * headXScale * 0.97, headCenterY - headRadius * 0.04, -0.006);
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.position.set(-headRadius * headXScale * 0.97, headCenterY - headRadius * 0.04, -0.006);
  head.add(earL, earR);

  // Clean unobstructed curved human eyes on +Z face
  const eyeW = isIqbal ? 0.046 : 0.048;
  const eyeH = isIqbal ? 0.04 : 0.044;
  const eyePatchGeo = createCurvedEyeGeo(
    eyeW,
    eyeH,
    headRadius * headXScale,
    headRadius * headYScale,
    headRadius * headZScale,
    0.0028,
  );
  const closedPatchGeo = createCurvedEyeGeo(
    eyeW * 0.95,
    eyeH * 0.5,
    headRadius * headXScale,
    headRadius * headYScale,
    headRadius * headZScale,
    0.0032,
  );
  disposables.push(eyePatchGeo, closedPatchGeo);

  const eyePosX = headRadius * 0.34;
  const eyePosY = headCenterY - headRadius * 0.03;
  const eyePosZ = headRadius * headZScale * 0.945;

  const eyeL = new THREE.Mesh(eyePatchGeo, eyeMat);
  eyeL.position.set(eyePosX, eyePosY, eyePosZ);
  eyeL.rotation.y = 0.28;
  eyeL.renderOrder = 3;

  const eyeR = new THREE.Mesh(eyePatchGeo, eyeMat);
  eyeR.position.set(-eyePosX, eyePosY, eyePosZ);
  eyeR.rotation.y = -0.28;
  eyeR.renderOrder = 3;

  const eyeClosedL = new THREE.Mesh(closedPatchGeo, closedEyeMat);
  eyeClosedL.position.set(eyePosX, eyePosY - 0.003, eyePosZ);
  eyeClosedL.rotation.y = 0.28;
  eyeClosedL.renderOrder = 3;
  eyeClosedL.visible = false;

  const eyeClosedR = new THREE.Mesh(closedPatchGeo, closedEyeMat);
  eyeClosedR.position.set(-eyePosX, eyePosY - 0.003, eyePosZ);
  eyeClosedR.rotation.y = -0.28;
  eyeClosedR.renderOrder = 3;
  eyeClosedR.visible = false;

  head.add(eyeL, eyeR, eyeClosedL, eyeClosedR);

  const cheekBlushGeo = new THREE.SphereGeometry(0.026, 12, 8);
  const cheekBlushMat = new THREE.MeshBasicMaterial({
    color: '#f28da0',
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  disposables.push(cheekBlushGeo, cheekBlushMat);
  const cheekBlushL = new THREE.Mesh(cheekBlushGeo, cheekBlushMat);
  cheekBlushL.position.set(eyePosX * 1.42, eyePosY - 0.045, eyePosZ * 0.98);
  cheekBlushL.scale.set(1.45, 0.72, 0.34);
  cheekBlushL.visible = false;
  const cheekBlushR = cheekBlushL.clone();
  cheekBlushR.position.x = -cheekBlushL.position.x;
  head.add(cheekBlushL, cheekBlushR);

  // 6. Full Sculpted Hair (Covers crown, sides & back cleanly with ZERO bald spots and ZERO face overlap)
  let hairBackPivot: THREE.Group | undefined;
  let hairSideLPivot: THREE.Group | undefined;
  let hairSideRPivot: THREE.Group | undefined;

  // Back + Sides hair shell wrapping from right temple (0.12 PI) around -Z (1.5 PI) to left temple (0.88 PI)
  const backAndSidesGeo = new THREE.SphereGeometry(
    headRadius * 1.065,
    32,
    24,
    Math.PI * 0.88,
    Math.PI * 1.24,
    0,
    Math.PI * 0.72,
  );
  backAndSidesGeo.scale(headXScale, headYScale, headZScale);
  disposables.push(backAndSidesGeo);
  const backAndSides = new THREE.Mesh(backAndSidesGeo, hairMat);
  backAndSides.position.set(0, headCenterY + 0.002, -0.004);
  backAndSides.castShadow = !isSoftwareGl;
  head.add(backAndSides);

  // Upper Front Crown shell covering upper scalp & hairline strictly above eyebrows (theta <= 0.34 PI)
  const frontCrownGeo = new THREE.SphereGeometry(
    headRadius * 1.07,
    28,
    16,
    Math.PI * 0.06,
    Math.PI * 0.88,
    0,
    Math.PI * 0.34,
  );
  frontCrownGeo.scale(headXScale, headYScale, headZScale);
  disposables.push(frontCrownGeo);
  const frontCrown = new THREE.Mesh(frontCrownGeo, hairMat);
  frontCrown.position.set(0, headCenterY + 0.002, 0);
  frontCrown.castShadow = !isSoftwareGl;
  head.add(frontCrown);

  if (isIqbal) {
    // Boy: Full textured wavy top hair tufts, swept upper-forehead locks & neat sideburns
    const puffGeo = new THREE.SphereGeometry(1, 16, 12);
    disposables.push(puffGeo);
    const puffs = [
      { x: 0, y: headCenterY + headRadius * 0.9, z: -0.01, s: [0.116, 0.052, 0.118], rx: -0.14, rz: 0 },
      { x: -0.056, y: headCenterY + headRadius * 0.82, z: 0.012, s: [0.074, 0.046, 0.086], rx: -0.08, rz: 0.24 },
      { x: 0.056, y: headCenterY + headRadius * 0.82, z: 0.012, s: [0.074, 0.046, 0.086], rx: -0.08, rz: -0.24 },
      { x: 0, y: headCenterY + headRadius * 0.78, z: 0.055, s: [0.095, 0.036, 0.068], rx: 0.22, rz: 0 },
    ];
    for (const p of puffs) {
      const puff = new THREE.Mesh(puffGeo, hairMat);
      puff.position.set(p.x, p.y, p.z);
      puff.scale.set(p.s[0], p.s[1], p.s[2]);
      puff.rotation.set(p.rx, 0, p.rz);
      puff.castShadow = !isSoftwareGl;
      head.add(puff);
    }

    // Swept hairline tufts strictly above eyebrows (y > eyePosY + 0.05)
    const sweptBangGeo = createHairStrandGeo(0.024, 0.019, 0.008, 0.058, 0.006);
    disposables.push(sweptBangGeo);
    const bangs = [
      { x: -0.032, y: headCenterY + headRadius * 0.78, z: 0.078, rx: 0.12, rz: -0.96 },
      { x: 0.004, y: headCenterY + headRadius * 0.8, z: 0.082, rx: 0.12, rz: -0.88 },
      { x: 0.042, y: headCenterY + headRadius * 0.77, z: 0.074, rx: 0.1, rz: -0.76 },
      { x: 0.072, y: headCenterY + headRadius * 0.68, z: 0.054, rx: 0.06, rz: -0.52 },
    ];
    for (const b of bangs) {
      const lock = new THREE.Mesh(sweptBangGeo, hairMat);
      lock.position.set(b.x, b.y, b.z);
      lock.rotation.set(b.rx, 0, b.rz);
      head.add(lock);
    }

    // Neat sideburns in front of both ears (outside face/cheeks)
    const sideburnGeo = new THREE.CapsuleGeometry(0.011, 0.046, 4, 8);
    sideburnGeo.scale(0.55, 1, 1.15);
    disposables.push(sideburnGeo);
    const sbL = new THREE.Mesh(sideburnGeo, hairMat);
    sbL.position.set(headRadius * headXScale * 0.96, headCenterY + 0.006, 0.02);
    sbL.rotation.x = 0.08;
    const sbR = new THREE.Mesh(sideburnGeo, hairMat);
    sbR.position.set(-headRadius * headXScale * 0.96, headCenterY + 0.006, 0.02);
    sbR.rotation.x = 0.08;
    head.add(sbL, sbR);
  } else {
    // Girl: Full chestnut-brown hair (#3c2419) with neat parted forehead bangs & long flowing back hair
    const partBangGeo = createHairStrandGeo(0.024, 0.019, 0.008, 0.058, 0.006);
    disposables.push(partBangGeo);
    const gBangs = [
      { x: -0.014, y: headCenterY + headRadius * 0.8, z: 0.072, rx: 0.1, rz: -0.98 },
      { x: 0.014, y: headCenterY + headRadius * 0.8, z: 0.072, rx: 0.1, rz: 0.98 },
      { x: -0.056, y: headCenterY + headRadius * 0.72, z: 0.056, rx: 0.06, rz: -0.68 },
      { x: 0.056, y: headCenterY + headRadius * 0.72, z: 0.056, rx: 0.06, rz: 0.68 },
    ];
    for (const gb of gBangs) {
      const lock = new THREE.Mesh(partBangGeo, hairMat);
      lock.position.set(gb.x, gb.y, gb.z);
      lock.rotation.set(gb.rx, 0, gb.rz);
      head.add(lock);
    }

    // Smooth shoulder-framing side locks cleanly behind cheek line (z < 0)
    const sideLockGeo = createHairStrandGeo(0.026, 0.022, 0.011, 0.28, -0.018);
    disposables.push(sideLockGeo);
    hairSideLPivot = new THREE.Group();
    hairSideLPivot.position.set(headRadius * 0.98, headCenterY + headRadius * 0.22, -0.014);
    const sideL = new THREE.Mesh(sideLockGeo, hairMat);
    sideL.rotation.z = 0.08;
    sideL.castShadow = !isSoftwareGl;
    hairSideLPivot.add(sideL);

    hairSideRPivot = new THREE.Group();
    hairSideRPivot.position.set(-headRadius * 0.98, headCenterY + headRadius * 0.22, -0.014);
    const sideR = new THREE.Mesh(sideLockGeo, hairMat);
    sideR.rotation.z = -0.08;
    sideR.castShadow = !isSoftwareGl;
    hairSideRPivot.add(sideR);
    head.add(hairSideLPivot, hairSideRPivot);

    // Smooth long chestnut-brown hair cascading down her back past shoulders (Lathe phi centered at PI -> -Z)
    hairBackPivot = new THREE.Group();
    hairBackPivot.position.set(0, headCenterY + headRadius * 0.2, -headRadius * 0.36);

    const backSheetGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0.06),
        new THREE.Vector2(0.118, 0.0),
        new THREE.Vector2(0.138, -0.16),
        new THREE.Vector2(0.146, -0.34),
        new THREE.Vector2(0.132, -0.44),
        new THREE.Vector2(0.095, -0.49),
        new THREE.Vector2(0.001, -0.51),
      ],
      22,
      Math.PI * 0.56,
      Math.PI * 0.88,
    );
    backSheetGeo.scale(1.04, 1, 0.72);
    backSheetGeo.computeVertexNormals();
    disposables.push(backSheetGeo);

    const backSheet = new THREE.Mesh(backSheetGeo, backHairSheetMat);
    backSheet.castShadow = !isSoftwareGl;
    hairBackPivot.add(backSheet);

    const backStrandGeo = createHairStrandGeo(0.045, 0.042, 0.022, 0.48, -0.042);
    disposables.push(backStrandGeo);
    for (const bx of [-0.078, -0.026, 0.026, 0.078]) {
      const bLock = new THREE.Mesh(backStrandGeo, hairMat);
      bLock.position.set(bx, 0.01, -0.055 + Math.abs(bx) * 0.22);
      bLock.rotation.z = bx * 0.48;
      bLock.rotation.x = 0.08;
      bLock.castShadow = !isSoftwareGl;
      hairBackPivot.add(bLock);
    }

    head.add(hairBackPivot);
  }

  // 7. Proposal Red Velvet Ring Box & Glowing Diamond (Iqbal's right wrist)
  let ringBox: THREE.Group | undefined;
  let ringGlow: THREE.PointLight | undefined;
  if (isIqbal) {
    ringBox = new THREE.Group();
    const velvetBaseMat = new THREE.MeshStandardMaterial({
      color: 0x8b1538,
      roughness: 0.75,
      metalness: 0.04,
    });
    const velvetLidMat = new THREE.MeshStandardMaterial({
      color: 0x9f1d44,
      roughness: 0.72,
      metalness: 0.05,
    });
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0xfbf7f2, roughness: 0.85 });
    const goldBandMat = new THREE.MeshStandardMaterial({
      color: 0xeed28b,
      metalness: 0.95,
      roughness: 0.14,
    });
    const diamondMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff5d6,
      emissiveIntensity: 1.5,
      roughness: 0.05,
      metalness: 0.15,
    });
    const boxBaseGeo = new THREE.BoxGeometry(0.11, 0.055, 0.11);
    const boxLidGeo = new THREE.BoxGeometry(0.11, 0.018, 0.105);
    const cushionGeo = new THREE.BoxGeometry(0.088, 0.015, 0.088);
    const ringBandGeo = new THREE.TorusGeometry(0.021, 0.0045, 8, 18);
    const diamondGeo = new THREE.OctahedronGeometry(0.02, 0);
    disposables.push(
      velvetBaseMat,
      velvetLidMat,
      cushionMat,
      goldBandMat,
      diamondMat,
      boxBaseGeo,
      boxLidGeo,
      cushionGeo,
      ringBandGeo,
      diamondGeo,
    );

    const boxBase = new THREE.Mesh(boxBaseGeo, velvetBaseMat);
    const cushion = new THREE.Mesh(cushionGeo, cushionMat);
    cushion.position.y = 0.026;
    const boxLid = new THREE.Mesh(boxLidGeo, velvetLidMat);
    boxLid.position.set(0, 0.058, -0.048);
    boxLid.rotation.x = -1.05;

    const ringBand = new THREE.Mesh(ringBandGeo, goldBandMat);
    ringBand.position.set(0, 0.044, 0);

    const diamond = new THREE.Mesh(diamondGeo, diamondMat);
    diamond.position.set(0, 0.068, 0);

    ringGlow = new THREE.PointLight(0xffdfb0, 0, 3.4);
    ringGlow.position.set(0, 0.16, 0.06);

    ringBox.add(boxBase, cushion, boxLid, ringBand, diamond, ringGlow);
    ringBox.position.set(0, -0.02, 0.076);
    ringBox.visible = false;
    rightArm.wristPivot.add(ringBox);
  }

  // 8. Optional Handheld Bistro Props (visible strictly during Tea Time & Candlelight Dinner)
  const teaCup = new THREE.Group();
  const porcelainMat = new THREE.MeshStandardMaterial({
    color: 0xfbf8f3,
    roughness: 0.22,
    metalness: 0.04,
  });
  const teaLiquidMat = new THREE.MeshStandardMaterial({
    color: 0x9c5a2d,
    roughness: 0.14,
    metalness: 0.08,
  });
  const goldRimMat = new THREE.MeshStandardMaterial({
    color: 0xd9b566,
    roughness: 0.25,
    metalness: 0.88,
  });
  const cupBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.022, 0),
      new THREE.Vector2(0.034, 0.032),
      new THREE.Vector2(0.038, 0.058),
      new THREE.Vector2(0.034, 0.058),
      new THREE.Vector2(0.029, 0.026),
      new THREE.Vector2(0.001, 0.012),
    ],
    18,
  );
  const teaSurfaceGeo = new THREE.CircleGeometry(0.032, 16);
  const cupRimGeo = new THREE.TorusGeometry(0.036, 0.0028, 8, 18);
  const cupHandleGeo = new THREE.TorusGeometry(0.014, 0.0035, 8, 14, Math.PI * 1.25);
  disposables.push(
    porcelainMat,
    teaLiquidMat,
    goldRimMat,
    cupBodyGeo,
    teaSurfaceGeo,
    cupRimGeo,
    cupHandleGeo,
  );
  const cupBody = new THREE.Mesh(cupBodyGeo, porcelainMat);
  const teaSurface = new THREE.Mesh(teaSurfaceGeo, teaLiquidMat);
  teaSurface.rotation.x = -Math.PI / 2;
  teaSurface.position.y = 0.046;
  const cupRim = new THREE.Mesh(cupRimGeo, goldRimMat);
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.y = 0.057;
  const cupHandle = new THREE.Mesh(cupHandleGeo, porcelainMat);
  cupHandle.position.set(0.036, 0.032, 0);
  cupHandle.rotation.z = -Math.PI * 0.62;
  teaCup.add(cupBody, teaSurface, cupRim, cupHandle);
  teaCup.rotation.x = Math.PI / 2;
  teaCup.position.set(0.01 * scaleFactor, -0.044 * scaleFactor, 0.018 * scaleFactor);
  teaCup.visible = false;
  rightArm.wristPivot.add(teaCup);

  const dinnerGlass = new THREE.Group();
  const crystalGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.52,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const wineLiquidMat = new THREE.MeshStandardMaterial({
    color: 0x8e1f39,
    emissive: 0x3b0814,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.06,
  });
  const glassProfileGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.026, 0),
      new THREE.Vector2(0.026, 0.005),
      new THREE.Vector2(0.004, 0.012),
      new THREE.Vector2(0.004, 0.064),
      new THREE.Vector2(0.034, 0.095),
      new THREE.Vector2(0.038, 0.132),
      new THREE.Vector2(0.031, 0.156),
    ],
    18,
  );
  const wineGeo = new THREE.CylinderGeometry(0.031, 0.02, 0.034, 16);
  disposables.push(crystalGlassMat, wineLiquidMat, glassProfileGeo, wineGeo);
  const glassMesh = new THREE.Mesh(glassProfileGeo, crystalGlassMat);
  const wineMesh = new THREE.Mesh(wineGeo, wineLiquidMat);
  wineMesh.position.y = 0.106;
  dinnerGlass.add(wineMesh, glassMesh);
  dinnerGlass.rotation.x = Math.PI / 2;
  dinnerGlass.position.set(0.008 * scaleFactor, -0.048 * scaleFactor, -0.058 * scaleFactor);
  dinnerGlass.visible = false;
  rightArm.wristPivot.add(dinnerGlass);

  // Head label projection anchor attached to head so it tracks kneeling, carry & seated poses accurately
  const baseLabelY = isIqbal ? 1.94 : 1.8;
  const headLabelAnchor = new THREE.Object3D();
  headLabelAnchor.position.set(0, isIqbal ? 0.44 : 0.42, 0);
  head.add(headLabelAnchor);

  return {
    role,
    group,
    bodyPivot,
    pelvisPivot,
    spinePivot,
    neckPivot,
    head,
    eyeL,
    eyeR,
    eyeClosedL,
    eyeClosedR,
    cheekBlushL,
    cheekBlushR,
    hairBackPivot,
    hairSideLPivot,
    hairSideRPivot,
    leftShoulderPivot: leftArm.shoulderPivot,
    leftElbowPivot: leftArm.elbowPivot,
    leftWristPivot: leftArm.wristPivot,
    rightShoulderPivot: rightArm.shoulderPivot,
    rightElbowPivot: rightArm.elbowPivot,
    rightWristPivot: rightArm.wristPivot,
    leftHipPivot: leftLeg.hipPivot,
    leftKneePivot: leftLeg.kneePivot,
    leftAnklePivot: leftLeg.anklePivot,
    rightHipPivot: rightLeg.hipPivot,
    rightKneePivot: rightLeg.kneePivot,
    rightAnklePivot: rightLeg.anklePivot,
    ringBox,
    ringGlow,
    teaCup,
    dinnerGlass,
    contactShadowMat: shadowMat,
    headLabelAnchor,
    metrics: {
      hipH,
      thighLen,
      shinLen,
      ankleH,
      heelZ,
      toeZ,
      baseLabelY,
      spineBaseY,
    },
    state: {
      x: isIqbal ? -0.72 : 0.72,
      z: 9.75,
      yaw: isIqbal ? 0.2 : -0.2,
      isMoving: false,
      walkTogetherLean: 0,
      emote: 'idle',
      walkPhase: 0,
      kneelAmount: 0,
      hugAmount: 0,
      kissAmount: 0,
      slowDanceAmount: 0,
      foreheadKissAmount: 0,
      heartHandsAmount: 0,
      giveRoseAmount: 0,
      carryAmount: 0,
      sitAmount: 0,
      chatAmount: 0,
      teaAmount: 0,
      dinnerAmount: 0,
      blinkTimer: isIqbal ? 1.4 : 2.9,
      carryLocalX: 0,
      carryLocalY: 0,
      carryTiltZ: 0,
      carryYawOffset: 0,
    },
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}

export function createCoupleAvatars(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
): {
  iqbal: CoupleAvatarRig;
  afrin: CoupleAvatarRig;
  updateAvatarRig: (rig: CoupleAvatarRig, delta: number, elapsed: number) => void;
  updateToyLighting: () => void;
  dispose: () => void;
} {
  const iqbal = createHumanCharacter('iqbal', isSoftwareGl);
  const afrin = createHumanCharacter('afrin', isSoftwareGl);

  iqbal.group.position.set(iqbal.state.x, 0, iqbal.state.z);
  iqbal.group.rotation.y = iqbal.state.yaw;

  afrin.group.position.set(afrin.state.x, 0, afrin.state.z);
  afrin.group.rotation.y = afrin.state.yaw;

  // Soft front fill light preventing harsh shadows across faces
  const faceFillLight = new THREE.PointLight(0xfff4ea, 1.45, 5.8, 1.3);
  faceFillLight.position.set(0, 2.05, 10.7);

  scene.add(iqbal.group, afrin.group, faceFillLight);

  const updateToyLighting = () => {
    const mx = (iqbal.state.x + afrin.state.x) * 0.5;
    const mz = (iqbal.state.z + afrin.state.z) * 0.5;
    const fy = (iqbal.group.rotation.y + afrin.group.rotation.y) * 0.5;
    faceFillLight.position.set(
      mx + Math.sin(fy) * 1.1,
      2.05,
      mz + Math.cos(fy) * 1.1,
    );
  };

  const updateAvatarRig = (rig: CoupleAvatarRig, delta: number, elapsed: number) => {
    const isIqbal = rig.role === 'iqbal';

    rig.group.position.set(rig.state.x, 0, rig.state.z);

    let diff =
      rig.state.yaw +
      Math.sin(elapsed * 1.05 + (rig.role === 'iqbal' ? 0 : Math.PI)) *
        0.045 *
        rig.state.slowDanceAmount -
      rig.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    rig.group.rotation.y += diff * (1 - Math.exp(-11 * delta));

    const targetKneel = rig.state.emote === 'propose' ? 1 : 0;
    const targetHug = rig.state.emote === 'hug' || rig.state.emote === 'celebrate' ? 1 : 0;
    const targetKiss = rig.state.emote === 'kiss' ? 1 : 0;
    const targetSlowDance = rig.state.emote === 'slow_dance' ? 1 : 0;
    const targetForeheadKiss = rig.state.emote === 'forehead_kiss' ? 1 : 0;
    const targetHeartHands = rig.state.emote === 'heart_hands' ? 1 : 0;
    const targetGiveRose = rig.state.emote === 'give_rose' ? 1 : 0;
    const targetCarry = rig.state.emote === 'carry' ? 1 : 0;
    const targetChat = rig.state.emote === 'chat' ? 1 : 0;
    const targetTea = rig.state.emote === 'tea' ? 1 : 0;
    const targetDinner = rig.state.emote === 'dinner' ? 1 : 0;
    const targetSit =
      rig.state.emote === 'chat' || rig.state.emote === 'tea' || rig.state.emote === 'dinner'
        ? 1
        : 0;

    rig.state.kneelAmount = THREE.MathUtils.damp(rig.state.kneelAmount, targetKneel, 7.5, delta);
    rig.state.hugAmount = THREE.MathUtils.damp(rig.state.hugAmount, targetHug, 7.5, delta);
    rig.state.kissAmount = THREE.MathUtils.damp(rig.state.kissAmount, targetKiss, 7.5, delta);
    rig.state.slowDanceAmount = THREE.MathUtils.damp(rig.state.slowDanceAmount, targetSlowDance, 7.5, delta);
    rig.state.foreheadKissAmount = THREE.MathUtils.damp(rig.state.foreheadKissAmount, targetForeheadKiss, 7.5, delta);
    rig.state.heartHandsAmount = THREE.MathUtils.damp(rig.state.heartHandsAmount, targetHeartHands, 7.5, delta);
    rig.state.giveRoseAmount = THREE.MathUtils.damp(rig.state.giveRoseAmount, targetGiveRose, 7.5, delta);
    rig.state.carryAmount = THREE.MathUtils.damp(rig.state.carryAmount, targetCarry, 7.5, delta);
    rig.state.sitAmount = THREE.MathUtils.damp(rig.state.sitAmount, targetSit, 7.5, delta);
    rig.state.chatAmount = THREE.MathUtils.damp(rig.state.chatAmount, targetChat, 7.5, delta);
    rig.state.teaAmount = THREE.MathUtils.damp(rig.state.teaAmount, targetTea, 7.5, delta);
    rig.state.dinnerAmount = THREE.MathUtils.damp(rig.state.dinnerAmount, targetDinner, 7.5, delta);

    const k = rig.state.kneelAmount;
    const h = rig.state.hugAmount;
    const kiss = rig.state.kissAmount;
    const dance = rig.state.slowDanceAmount;
    const foreheadKiss = rig.state.foreheadKissAmount;
    const heartHands = rig.state.heartHandsAmount;
    const giveRose = rig.state.giveRoseAmount;
    const c = rig.state.carryAmount;
    const sit = rig.state.sitAmount;
    const chat = rig.state.chatAmount;
    const tea = rig.state.teaAmount;
    const dinner = rig.state.dinnerAmount;

    // Natural blinking & peaceful closed-eyes during hug/kiss embrace
    rig.state.blinkTimer -= delta;
    if (rig.state.blinkTimer <= -0.14) {
      rig.state.blinkTimer = 2.8 + Math.random() * 2.4;
    }
    const eyesClosedForEmbrace = h > 0.48 || kiss > 0.45 || (!isIqbal && foreheadKiss > 0.4);
    if (rig.cheekBlushL && rig.cheekBlushR) {
      const blushVisible = !isIqbal && foreheadKiss > 0.3;
      rig.cheekBlushL.visible = blushVisible;
      rig.cheekBlushR.visible = blushVisible;
      const blushOpacity = THREE.MathUtils.clamp(foreheadKiss * 0.72, 0, 0.68);
      (rig.cheekBlushL.material as THREE.MeshBasicMaterial).opacity = blushOpacity;
      (rig.cheekBlushR.material as THREE.MeshBasicMaterial).opacity = blushOpacity;
    }
    if (eyesClosedForEmbrace) {
      rig.eyeL.visible = false;
      rig.eyeR.visible = false;
      rig.eyeClosedL.visible = true;
      rig.eyeClosedR.visible = true;
    } else {
      rig.eyeL.visible = true;
      rig.eyeR.visible = true;
      rig.eyeClosedL.visible = false;
      rig.eyeClosedR.visible = false;
      const blinkScale =
        rig.state.blinkTimer < 0
          ? Math.max(0.08, Math.abs(rig.state.blinkTimer + 0.07) / 0.07)
          : 1.0;
      rig.eyeL.scale.y = blinkScale;
      rig.eyeR.scale.y = blinkScale;
    }

    // Smooth human walk stride
    const canLegWalk = rig.state.isMoving && (isIqbal || c < 0.25) && sit < 0.2;
    if (canLegWalk) {
      rig.state.walkPhase += delta * 8.6;
    } else {
      const targetPhase = Math.round(rig.state.walkPhase / Math.PI) * Math.PI;
      rig.state.walkPhase = THREE.MathUtils.damp(rig.state.walkPhase, targetPhase, 9, delta);
    }

    const walkAmp = canLegWalk ? 1 : 0;
    const phase = rig.state.walkPhase;
    const sinP = Math.sin(phase);
    const cosP = Math.cos(phase);

    const breathePhase = elapsed * 2.0 + (isIqbal ? 0 : 1.0);
    const breatheSin = Math.sin(breathePhase);

    const togetherLean =
      k < 0.1 && c < 0.1 && h < 0.1 && kiss < 0.1 && dance < 0.1 &&
      foreheadKiss < 0.1 && heartHands < 0.1 && giveRose < 0.1 && sit < 0.1
        ? rig.state.walkTogetherLean
        : 0;

    const walkHipL = -sinP * 0.44 * walkAmp;
    const walkHipR = sinP * 0.44 * walkAmp;
    const walkKneeL = Math.max(0, -cosP * 0.66 + 0.12) * walkAmp;
    const walkKneeR = Math.max(0, cosP * 0.66 + 0.12) * walkAmp;
    const walkAnkleL = Math.sin(phase + 0.65) * 0.22 * walkAmp;
    const walkAnkleR = -Math.sin(phase + 0.65) * 0.22 * walkAmp;

    const walkShoulderL = sinP * 0.38 * walkAmp;
    const walkShoulderR = -sinP * 0.38 * walkAmp;
    const walkElbowL = (-0.28 - Math.max(0, -sinP) * 0.2) * walkAmp - 0.1 * (1 - walkAmp);
    const walkElbowR = (-0.28 - Math.max(0, sinP) * 0.2) * walkAmp - 0.1 * (1 - walkAmp);

    let tBodyX = 0;
    let tBodyY = 0;
    let tBodyZ = 0;
    let tBodyRotZ = sinP * 0.022 * walkAmp;
    let tSpineX = breatheSin * 0.012;
    let tSpineY = -sinP * 0.055 * walkAmp;
    let tSpineZ = -sinP * 0.018 * walkAmp + togetherLean;
    let tHeadX = -breatheSin * 0.01;
    let tHeadY = 0;
    let tHeadZ = togetherLean * 0.65;

    let tHipLX = walkHipL;
    let tHipLZ = 0.012;
    let tKneeLX = walkKneeL;
    let tAnkleLX = walkAnkleL;

    let tHipRX = walkHipR;
    let tHipRZ = -0.012;
    let tKneeRX = walkKneeR;
    let tAnkleRX = walkAnkleR;

    let tShLX = walkShoulderL;
    let tShLY = 0;
    let tShLZ = 0.09;
    let tElLX = walkElbowL;
    let tWrLX = 0;
    let tWrLZ = 0;

    let tShRX = walkShoulderR;
    let tShRY = 0;
    let tShRZ = -0.09;
    let tElRX = walkElbowR;
    let tWrRX = 0;
    let tWrRZ = 0;

    // 1. One-Knee Ring Proposal Pose
    if (k > 0.01) {
      if (isIqbal) {
        tHipLX = THREE.MathUtils.lerp(tHipLX, -1.52, k);
        tKneeLX = THREE.MathUtils.lerp(tKneeLX, 1.54, k);
        tAnkleLX = THREE.MathUtils.lerp(tAnkleLX, -0.02, k);

        tHipRX = THREE.MathUtils.lerp(tHipRX, 0.12, k);
        tKneeRX = THREE.MathUtils.lerp(tKneeRX, 1.44, k);
        tAnkleRX = THREE.MathUtils.lerp(tAnkleRX, -0.55, k);

        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.12, k);
        tSpineZ = THREE.MathUtils.lerp(tSpineZ, 0, k);
        tHeadX = THREE.MathUtils.lerp(tHeadX, -0.22, k);
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, 0, k);

        tShRX = THREE.MathUtils.lerp(tShRX, -1.14, k);
        tShRZ = THREE.MathUtils.lerp(tShRZ, 0.14, k);
        tElRX = THREE.MathUtils.lerp(tElRX, -0.34, k);
        tWrRX = THREE.MathUtils.lerp(tWrRX, 0.25, k);

        tShLX = THREE.MathUtils.lerp(tShLX, -0.32, k);
        tShLZ = THREE.MathUtils.lerp(tShLZ, -0.14, k);
        tElLX = THREE.MathUtils.lerp(tElLX, -0.82, k);
      } else {
        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.05, k);
        tSpineZ = THREE.MathUtils.lerp(tSpineZ, 0, k);
        tHeadX = THREE.MathUtils.lerp(tHeadX, 0.15, k);
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, 0.09, k);

        tShRX = THREE.MathUtils.lerp(tShRX, -1.24, k);
        tShRZ = THREE.MathUtils.lerp(tShRZ, 0.22, k);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.28, k);
        tElRX = THREE.MathUtils.lerp(tElRX, -1.78, k);

        tShLX = THREE.MathUtils.lerp(tShLX, -0.55, k);
        tShLZ = THREE.MathUtils.lerp(tShLZ, -0.22, k);
        tShLY = THREE.MathUtils.lerp(tShLY, -0.24, k);
        tElLX = THREE.MathUtils.lerp(tElLX, -1.32, k);
      }
    }

    // 2. Natural Bridal Carry Pose (Girl at x=+0.06, y=1.08, z=+0.42 cleanly in front of Boy's chest;
    // hips flexed -1.25 rad / ~72°, knees bent +1.55 rad / ~89° downward in seated L-shape;
    // both Girl arms wrapped softly toward Boy's neck; Boy left forearm behind back, right forearm under thighs)
    if (c > 0.01) {
      if (isIqbal) {
        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.03, c);
        tSpineY = THREE.MathUtils.lerp(tSpineY, 0, c);
        tSpineZ = THREE.MathUtils.lerp(tSpineZ, 0, c);
        tHeadX = THREE.MathUtils.lerp(tHeadX, 0.12, c);
        tHeadY = THREE.MathUtils.lerp(tHeadY, 0.18, c);
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, -0.06, c);

        // Boy Left Arm (Back Support): reaches behind Girl's upper back (z ~ 0.28, strictly behind her torso z = 0.41)
        tShLX = THREE.MathUtils.lerp(tShLX, -0.82, c);
        tShLY = THREE.MathUtils.lerp(tShLY, -0.44, c);
        tShLZ = THREE.MathUtils.lerp(tShLZ, -0.18, c);
        tElLX = THREE.MathUtils.lerp(tElLX, -1.16, c);
        tWrLX = THREE.MathUtils.lerp(tWrLX, -0.14, c);

        // Boy Right Arm (Knee Support): forearm & hand sit cleanly underneath her bent thighs/knees (y ~ 0.99 < thigh bottom 1.03)
        tShRX = THREE.MathUtils.lerp(tShRX, -0.45, c);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.14, c);
        tShRZ = THREE.MathUtils.lerp(tShRZ, -0.08, c);
        tElRX = THREE.MathUtils.lerp(tElRX, -0.68, c);
        tWrRX = THREE.MathUtils.lerp(tWrRX, 0.16, c);
      } else {
        // Girl lifted to y = 1.09, seated sideways across Boy's front with torso reclined onto his left forearm
        tBodyY = THREE.MathUtils.lerp(0, 1.09 - rig.metrics.hipH, c);

        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.04, c);
        tSpineY = THREE.MathUtils.lerp(tSpineY, -0.32, c);
        tSpineZ = THREE.MathUtils.lerp(tSpineZ, 0.05, c);

        tHeadX = THREE.MathUtils.lerp(tHeadX, -0.12, c);
        tHeadY = THREE.MathUtils.lerp(tHeadY, 0.64, c);
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, -0.16, c);

        // Deep Seated L-Shape: hips flexed forward (-1.25 rad / ~72°) & knees bent sharply downward (+1.55 rad / ~89°)
        tHipLX = THREE.MathUtils.lerp(tHipLX, -1.25, c);
        tHipLZ = THREE.MathUtils.lerp(tHipLZ, 0.04, c);
        tKneeLX = THREE.MathUtils.lerp(tKneeLX, 1.55, c);
        tAnkleLX = THREE.MathUtils.lerp(tAnkleLX, 0.24, c);

        tHipRX = THREE.MathUtils.lerp(tHipRX, -1.23, c);
        tHipRZ = THREE.MathUtils.lerp(tHipRZ, -0.04, c);
        tKneeRX = THREE.MathUtils.lerp(tKneeRX, 1.55, c);
        tAnkleRX = THREE.MathUtils.lerp(tAnkleRX, 0.24, c);

        // Wrap both of Girl's arms inward toward Boy's neck/shoulders (total pitch <= 2.0 rad, NEVER sticking up in the air)
        tShLX = THREE.MathUtils.lerp(tShLX, -1.0, c);
        tShLY = THREE.MathUtils.lerp(tShLY, 0.22, c);
        tShLZ = THREE.MathUtils.lerp(tShLZ, -0.52, c);
        tElLX = THREE.MathUtils.lerp(tElLX, -0.95, c);

        tShRX = THREE.MathUtils.lerp(tShRX, -0.92, c);
        tShRY = THREE.MathUtils.lerp(tShRY, -0.34, c);
        tShRZ = THREE.MathUtils.lerp(tShRZ, -0.26, c);
        tElRX = THREE.MathUtils.lerp(tElRX, -1.05, c);
      }
    }

    // 3. Romantic Hug / Finale Embrace Pose
    if (h > 0.01) {
      const sway = Math.sin(elapsed * 2.1) * 0.02 * h;
      if (isIqbal) {
        tHipLX = THREE.MathUtils.lerp(tHipLX, -0.12, h);
        tKneeLX = THREE.MathUtils.lerp(tKneeLX, 0.22, h);
        tAnkleLX = THREE.MathUtils.lerp(tAnkleLX, -0.1, h);

        tHipRX = THREE.MathUtils.lerp(tHipRX, -0.12, h);
        tKneeRX = THREE.MathUtils.lerp(tKneeRX, 0.22, h);
        tAnkleRX = THREE.MathUtils.lerp(tAnkleRX, -0.1, h);

        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.13, h);
        tSpineZ = THREE.MathUtils.lerp(tSpineZ, sway, h);
        tHeadX = THREE.MathUtils.lerp(tHeadX, 0.18, h);
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, 0.11, h);

        tShLX = THREE.MathUtils.lerp(tShLX, -0.78, h);
        tShLZ = THREE.MathUtils.lerp(tShLZ, 0.22, h);
        tShLY = THREE.MathUtils.lerp(tShLY, -0.62, h);
        tElLX = THREE.MathUtils.lerp(tElLX, -1.24, h);
        tWrLX = THREE.MathUtils.lerp(tWrLX, -0.12, h);
        tWrLZ = THREE.MathUtils.lerp(tWrLZ, -0.18, h);

        tShRX = THREE.MathUtils.lerp(tShRX, -0.78, h);
        tShRZ = THREE.MathUtils.lerp(tShRZ, -0.22, h);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.62, h);
        tElRX = THREE.MathUtils.lerp(tElRX, -1.24, h);
        tWrRX = THREE.MathUtils.lerp(tWrRX, -0.12, h);
        tWrRZ = THREE.MathUtils.lerp(tWrRZ, 0.18, h);
      } else {
        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.15, h);
        tSpineZ = THREE.MathUtils.lerp(tSpineZ, -sway, h);
        tHeadX = THREE.MathUtils.lerp(tHeadX, -0.05, h);
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, 0.15, h);

        tShLX = THREE.MathUtils.lerp(tShLX, -0.66, h);
        tShLZ = THREE.MathUtils.lerp(tShLZ, -0.09, h);
        tShLY = THREE.MathUtils.lerp(tShLY, -0.34, h);
        tElLX = THREE.MathUtils.lerp(tElLX, -1.36, h);
        tWrLX = THREE.MathUtils.lerp(tWrLX, 0.34, h);

        tShRX = THREE.MathUtils.lerp(tShRX, -0.66, h);
        tShRZ = THREE.MathUtils.lerp(tShRZ, 0.09, h);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.34, h);
        tElRX = THREE.MathUtils.lerp(tElRX, -1.36, h);
        tWrRX = THREE.MathUtils.lerp(tWrRX, 0.34, h);
      }
    }

    // 4. Romantic Kiss Embrace Pose (Boy leans down slightly around waist; Girl tilts chin up with hands on his chest)
    if (kiss > 0.01) {
      if (isIqbal) {
        tHipLX = THREE.MathUtils.lerp(tHipLX, -0.18, kiss);
        tKneeLX = THREE.MathUtils.lerp(tKneeLX, 0.34, kiss);
        tAnkleLX = THREE.MathUtils.lerp(tAnkleLX, -0.16, kiss);

        tHipRX = THREE.MathUtils.lerp(tHipRX, -0.18, kiss);
        tKneeRX = THREE.MathUtils.lerp(tKneeRX, 0.34, kiss);
        tAnkleRX = THREE.MathUtils.lerp(tAnkleRX, -0.16, kiss);

        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.19, kiss);
        tSpineZ = THREE.MathUtils.lerp(tSpineZ, 0, kiss);
        tHeadX = THREE.MathUtils.lerp(tHeadX, 0.21, kiss);
        tHeadY = THREE.MathUtils.lerp(tHeadY, -0.09, kiss);
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, 0.14, kiss);

        tShLX = THREE.MathUtils.lerp(tShLX, -0.66, kiss);
        tShLZ = THREE.MathUtils.lerp(tShLZ, 0.18, kiss);
        tShLY = THREE.MathUtils.lerp(tShLY, -0.58, kiss);
        tElLX = THREE.MathUtils.lerp(tElLX, -1.18, kiss);
        tWrLX = THREE.MathUtils.lerp(tWrLX, -0.14, kiss);
        tWrLZ = THREE.MathUtils.lerp(tWrLZ, -0.16, kiss);

        tShRX = THREE.MathUtils.lerp(tShRX, -0.66, kiss);
        tShRZ = THREE.MathUtils.lerp(tShRZ, -0.18, kiss);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.58, kiss);
        tElRX = THREE.MathUtils.lerp(tElRX, -1.18, kiss);
        tWrRX = THREE.MathUtils.lerp(tWrRX, -0.14, kiss);
        tWrRZ = THREE.MathUtils.lerp(tWrRZ, 0.16, kiss);
      } else {
        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.08, kiss);
        tSpineZ = THREE.MathUtils.lerp(tSpineZ, 0, kiss);
        tHeadX = THREE.MathUtils.lerp(tHeadX, -0.26, kiss);
        tHeadY = THREE.MathUtils.lerp(tHeadY, 0.09, kiss);
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, -0.12, kiss);

        tShLX = THREE.MathUtils.lerp(tShLX, -0.68, kiss);
        tShLZ = THREE.MathUtils.lerp(tShLZ, -0.06, kiss);
        tShLY = THREE.MathUtils.lerp(tShLY, -0.32, kiss);
        tElLX = THREE.MathUtils.lerp(tElLX, -1.32, kiss);
        tWrLX = THREE.MathUtils.lerp(tWrLX, 0.28, kiss);

        tShRX = THREE.MathUtils.lerp(tShRX, -0.68, kiss);
        tShRZ = THREE.MathUtils.lerp(tShRZ, 0.06, kiss);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.32, kiss);
        tElRX = THREE.MathUtils.lerp(tElRX, -1.32, kiss);
        tWrRX = THREE.MathUtils.lerp(tWrRX, 0.28, kiss);
      }
    }

    if (dance > 0.01) {
      const sway = Math.sin(elapsed * 1.7 + (isIqbal ? 0 : Math.PI)) * 0.08 * dance;
      tSpineZ = THREE.MathUtils.lerp(tSpineZ, sway, dance);
      tSpineY = THREE.MathUtils.lerp(tSpineY, Math.sin(elapsed * 1.1) * 0.04, dance);
      tHeadZ = THREE.MathUtils.lerp(tHeadZ, -sway * 0.6, dance);
      if (isIqbal) {
        tShLX = THREE.MathUtils.lerp(tShLX, -0.76, dance);
        tShLZ = THREE.MathUtils.lerp(tShLZ, -0.18, dance);
        tShLY = THREE.MathUtils.lerp(tShLY, -0.28, dance);
        tElLX = THREE.MathUtils.lerp(tElLX, -0.86, dance);
        tShRX = THREE.MathUtils.lerp(tShRX, -0.48, dance);
        tShRZ = THREE.MathUtils.lerp(tShRZ, 0.22, dance);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.2, dance);
        tElRX = THREE.MathUtils.lerp(tElRX, -0.62, dance);
      } else {
        tShLX = THREE.MathUtils.lerp(tShLX, -0.52, dance);
        tShLZ = THREE.MathUtils.lerp(tShLZ, -0.2, dance);
        tShLY = THREE.MathUtils.lerp(tShLY, -0.16, dance);
        tElLX = THREE.MathUtils.lerp(tElLX, -0.58, dance);
        tShRX = THREE.MathUtils.lerp(tShRX, -0.72, dance);
        tShRZ = THREE.MathUtils.lerp(tShRZ, 0.14, dance);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.22, dance);
        tElRX = THREE.MathUtils.lerp(tElRX, -0.82, dance);
      }
    }

    if (foreheadKiss > 0.01) {
      if (isIqbal) {
        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.18, foreheadKiss);
        tHeadX = THREE.MathUtils.lerp(tHeadX, 0.3, foreheadKiss);
        tShLX = THREE.MathUtils.lerp(tShLX, -0.62, foreheadKiss);
        tShLZ = THREE.MathUtils.lerp(tShLZ, -0.34, foreheadKiss);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.32, foreheadKiss);
        tShRX = THREE.MathUtils.lerp(tShRX, -0.62, foreheadKiss);
        tShRZ = THREE.MathUtils.lerp(tShRZ, 0.34, foreheadKiss);
        tElLX = THREE.MathUtils.lerp(tElLX, -0.88, foreheadKiss);
        tElRX = THREE.MathUtils.lerp(tElRX, -0.88, foreheadKiss);
      } else {
        tHeadX = THREE.MathUtils.lerp(tHeadX, -0.22, foreheadKiss);
        tShLX = THREE.MathUtils.lerp(tShLX, -0.34, foreheadKiss);
        tShRX = THREE.MathUtils.lerp(tShRX, -0.34, foreheadKiss);
        tElLX = THREE.MathUtils.lerp(tElLX, -0.28, foreheadKiss);
        tElRX = THREE.MathUtils.lerp(tElRX, -0.28, foreheadKiss);
      }
    }

    if (heartHands > 0.01) {
      const innerArmIsRight = isIqbal;
      if (innerArmIsRight) {
        tShRX = THREE.MathUtils.lerp(tShRX, -1.05, heartHands);
        tShRZ = THREE.MathUtils.lerp(tShRZ, -0.48, heartHands);
        tElRX = THREE.MathUtils.lerp(tElRX, -0.82, heartHands);
        tWrRX = THREE.MathUtils.lerp(tWrRX, -0.24, heartHands);
      } else {
        tShLX = THREE.MathUtils.lerp(tShLX, -1.05, heartHands);
        tShLZ = THREE.MathUtils.lerp(tShLZ, 0.48, heartHands);
        tElLX = THREE.MathUtils.lerp(tElLX, -0.82, heartHands);
        tWrLX = THREE.MathUtils.lerp(tWrLX, -0.24, heartHands);
      }
    }

    if (giveRose > 0.01) {
      if (isIqbal) {
        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.05, giveRose);
        tShRX = THREE.MathUtils.lerp(tShRX, -0.92, giveRose);
        tShRZ = THREE.MathUtils.lerp(tShRZ, -0.12, giveRose);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.1, giveRose);
        tElRX = THREE.MathUtils.lerp(tElRX, -0.22, giveRose);
        tWrRX = THREE.MathUtils.lerp(tWrRX, 0.08, giveRose);
      } else {
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, 0.12, giveRose);
        tShLX = THREE.MathUtils.lerp(tShLX, -0.56, giveRose);
        tShLZ = THREE.MathUtils.lerp(tShLZ, 0.34, giveRose);
        tShLY = THREE.MathUtils.lerp(tShLY, 0.18, giveRose);
        tElLX = THREE.MathUtils.lerp(tElLX, -0.82, giveRose);
        tWrLX = THREE.MathUtils.lerp(tWrLX, -0.2, giveRose);
      }
    }

    // 5. Natural Seated Armchair Pose (Romantic Chat / Tea Time / Candlelight Dinner)
    // Hips bent ~85° & knees bent ~88° with shoes planted flat on floor (groundOffsetY keeps soles at y=0)
    if (sit > 0.01) {
      const hipSit = isIqbal ? -1.48 : -1.36;
      const kneeSit = isIqbal ? 1.536 : 1.415;
      const ankleSit = isIqbal ? -0.056 : -0.055;

      tHipLX = THREE.MathUtils.lerp(tHipLX, hipSit, sit);
      tHipLZ = THREE.MathUtils.lerp(tHipLZ, 0.06, sit);
      tKneeLX = THREE.MathUtils.lerp(tKneeLX, kneeSit, sit);
      tAnkleLX = THREE.MathUtils.lerp(tAnkleLX, ankleSit, sit);

      tHipRX = THREE.MathUtils.lerp(tHipRX, hipSit, sit);
      tHipRZ = THREE.MathUtils.lerp(tHipRZ, -0.06, sit);
      tKneeRX = THREE.MathUtils.lerp(tKneeRX, kneeSit, sit);
      tAnkleRX = THREE.MathUtils.lerp(tAnkleRX, ankleSit, sit);

      // Base comfortable seated posture against backrest cushion
      tSpineX = THREE.MathUtils.lerp(tSpineX, 0.04, sit);
      tHeadX = THREE.MathUtils.lerp(tHeadX, 0.02, sit);

      // Left arm rests naturally on lap / armrest
      tShLX = THREE.MathUtils.lerp(tShLX, -0.44, sit);
      tShLY = THREE.MathUtils.lerp(tShLY, -0.14, sit);
      tShLZ = THREE.MathUtils.lerp(tShLZ, 0.16, sit);
      tElLX = THREE.MathUtils.lerp(tElLX, -0.92, sit);
      tWrLX = THREE.MathUtils.lerp(tWrLX, 0.08, sit);

      // Right arm defaults to relaxed armrest/lap before mode-specific blend
      tShRX = THREE.MathUtils.lerp(tShRX, -0.44, sit);
      tShRY = THREE.MathUtils.lerp(tShRY, 0.14, sit);
      tShRZ = THREE.MathUtils.lerp(tShRZ, -0.16, sit);
      tElRX = THREE.MathUtils.lerp(tElRX, -0.92, sit);
      tWrRX = THREE.MathUtils.lerp(tWrRX, 0.08, sit);

      // 5a. Romantic Chat: Boy leans forward gesturing warmly while Girl smiles back
      if (chat > 0.01) {
        if (isIqbal) {
          const gesture = Math.sin(elapsed * 3.1);
          tSpineX = THREE.MathUtils.lerp(tSpineX, 0.16, chat);
          tHeadX = THREE.MathUtils.lerp(tHeadX, -0.06, chat);
          tHeadY = THREE.MathUtils.lerp(tHeadY, -0.14 + Math.sin(elapsed * 1.1) * 0.06, chat);
          tHeadZ = THREE.MathUtils.lerp(tHeadZ, 0.05, chat);

          tShRX = THREE.MathUtils.lerp(tShRX, -0.76 + gesture * 0.12, chat);
          tShRY = THREE.MathUtils.lerp(tShRY, 0.24, chat);
          tElRX = THREE.MathUtils.lerp(tElRX, -1.08 + Math.cos(elapsed * 3.1) * 0.18, chat);
          tWrRX = THREE.MathUtils.lerp(tWrRX, 0.18, chat);
        } else {
          tSpineX = THREE.MathUtils.lerp(tSpineX, 0.05, chat);
          tHeadX = THREE.MathUtils.lerp(tHeadX, -0.03, chat);
          tHeadY = THREE.MathUtils.lerp(tHeadY, 0.14 + Math.sin(elapsed * 0.9) * 0.05, chat);
          tHeadZ = THREE.MathUtils.lerp(tHeadZ, -0.08, chat);
        }
      }

      // 5b. Tea Time: Both hold porcelain teacups gently sipping & chatting
      if (tea > 0.01) {
        const sipWave = Math.max(0, Math.sin(elapsed * 1.35 + (isIqbal ? 0 : 1.8)));
        const sipLift = sipWave * 0.22;
        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.07, tea);
        tHeadX = THREE.MathUtils.lerp(tHeadX, 0.04 + sipWave * 0.05, tea);
        tHeadY = THREE.MathUtils.lerp(tHeadY, isIqbal ? -0.14 : 0.14, tea);
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, isIqbal ? 0.03 : -0.05, tea);

        tShRX = THREE.MathUtils.lerp(tShRX, -0.64 - sipLift * 0.45, tea);
        tShRY = THREE.MathUtils.lerp(tShRY, 0.24, tea);
        tShRZ = THREE.MathUtils.lerp(tShRZ, -0.08, tea);
        tElRX = THREE.MathUtils.lerp(tElRX, -1.24 - sipLift * 0.65, tea);
        tWrRX = THREE.MathUtils.lerp(tWrRX, 0.31 + sipLift * 1.1, tea);
      }

      // 5c. Candlelight Dinner: Both raise crystal goblets toward center in a warm toast
      if (dinner > 0.01) {
        const toastWave = (Math.sin(elapsed * 1.9) + 1) * 0.5;
        tSpineX = THREE.MathUtils.lerp(tSpineX, 0.12, dinner);
        tHeadX = THREE.MathUtils.lerp(tHeadX, -0.02, dinner);
        tHeadY = THREE.MathUtils.lerp(tHeadY, isIqbal ? -0.18 : 0.18, dinner);
        tHeadZ = THREE.MathUtils.lerp(tHeadZ, isIqbal ? 0.05 : -0.06, dinner);

        tShRX = THREE.MathUtils.lerp(tShRX, -0.82 - toastWave * 0.08, dinner);
        tShRY = THREE.MathUtils.lerp(tShRY, isIqbal ? -0.16 : 0.26, dinner);
        tShRZ = THREE.MathUtils.lerp(tShRZ, -0.06, dinner);
        tElRX = THREE.MathUtils.lerp(tElRX, -0.94 + toastWave * 0.08, dinner);
        tWrRX = THREE.MathUtils.lerp(tWrRX, 0.19, dinner);
      }
    }

    const jDamp = 14;
    rig.leftHipPivot.rotation.x = THREE.MathUtils.damp(rig.leftHipPivot.rotation.x, tHipLX, jDamp, delta);
    rig.leftHipPivot.rotation.z = THREE.MathUtils.damp(rig.leftHipPivot.rotation.z, tHipLZ, jDamp, delta);
    rig.leftKneePivot.rotation.x = THREE.MathUtils.damp(rig.leftKneePivot.rotation.x, tKneeLX, jDamp, delta);
    rig.leftAnklePivot.rotation.x = THREE.MathUtils.damp(rig.leftAnklePivot.rotation.x, tAnkleLX, jDamp, delta);

    rig.rightHipPivot.rotation.x = THREE.MathUtils.damp(rig.rightHipPivot.rotation.x, tHipRX, jDamp, delta);
    rig.rightHipPivot.rotation.z = THREE.MathUtils.damp(rig.rightHipPivot.rotation.z, tHipRZ, jDamp, delta);
    rig.rightKneePivot.rotation.x = THREE.MathUtils.damp(rig.rightKneePivot.rotation.x, tKneeRX, jDamp, delta);
    rig.rightAnklePivot.rotation.x = THREE.MathUtils.damp(rig.rightAnklePivot.rotation.x, tAnkleRX, jDamp, delta);

    rig.spinePivot.rotation.x = THREE.MathUtils.damp(rig.spinePivot.rotation.x, tSpineX, jDamp, delta);
    rig.spinePivot.rotation.y = THREE.MathUtils.damp(rig.spinePivot.rotation.y, tSpineY, jDamp, delta);
    rig.spinePivot.rotation.z = THREE.MathUtils.damp(rig.spinePivot.rotation.z, tSpineZ, jDamp, delta);

    const walkBob = Math.abs(sinP) * 0.018 * walkAmp;
    rig.spinePivot.position.y =
      (rig.metrics.spineBaseY - rig.metrics.hipH) + breatheSin * 0.006 + walkBob;

    rig.neckPivot.rotation.x = THREE.MathUtils.damp(rig.neckPivot.rotation.x, tHeadX, jDamp, delta);
    rig.neckPivot.rotation.y = THREE.MathUtils.damp(rig.neckPivot.rotation.y, tHeadY, jDamp, delta);
    rig.neckPivot.rotation.z = THREE.MathUtils.damp(rig.neckPivot.rotation.z, tHeadZ, jDamp, delta);

    rig.leftShoulderPivot.rotation.x = THREE.MathUtils.damp(rig.leftShoulderPivot.rotation.x, tShLX, jDamp, delta);
    rig.leftShoulderPivot.rotation.y = THREE.MathUtils.damp(rig.leftShoulderPivot.rotation.y, tShLY, jDamp, delta);
    rig.leftShoulderPivot.rotation.z = THREE.MathUtils.damp(rig.leftShoulderPivot.rotation.z, tShLZ, jDamp, delta);
    rig.leftElbowPivot.rotation.x = THREE.MathUtils.damp(rig.leftElbowPivot.rotation.x, tElLX, jDamp, delta);
    rig.leftWristPivot.rotation.x = THREE.MathUtils.damp(rig.leftWristPivot.rotation.x, tWrLX, jDamp, delta);
    rig.leftWristPivot.rotation.z = THREE.MathUtils.damp(rig.leftWristPivot.rotation.z, tWrLZ, jDamp, delta);

    rig.rightShoulderPivot.rotation.x = THREE.MathUtils.damp(rig.rightShoulderPivot.rotation.x, tShRX, jDamp, delta);
    rig.rightShoulderPivot.rotation.y = THREE.MathUtils.damp(rig.rightShoulderPivot.rotation.y, tShRY, jDamp, delta);
    rig.rightShoulderPivot.rotation.z = THREE.MathUtils.damp(rig.rightShoulderPivot.rotation.z, tShRZ, jDamp, delta);
    rig.rightElbowPivot.rotation.x = THREE.MathUtils.damp(rig.rightElbowPivot.rotation.x, tElRX, jDamp, delta);
    rig.rightWristPivot.rotation.x = THREE.MathUtils.damp(rig.rightWristPivot.rotation.x, tWrRX, jDamp, delta);
    rig.rightWristPivot.rotation.z = THREE.MathUtils.damp(rig.rightWristPivot.rotation.z, tWrRZ, jDamp, delta);

    // Exact floor grounding accounting for thigh/knee/ankle pitch
    const { hipH, thighLen, shinLen, ankleH, heelZ, toeZ } = rig.metrics;
    const lHipR = rig.leftHipPivot.rotation.x;
    const lKneeR = rig.leftKneePivot.rotation.x;
    const lAnkR = rig.leftAnklePivot.rotation.x;
    const rHipR = rig.rightHipPivot.rotation.x;
    const rKneeR = rig.rightKneePivot.rotation.x;
    const rAnkR = rig.rightAnklePivot.rotation.x;

    const lAnkleY = hipH - thighLen * Math.cos(lHipR) - shinLen * Math.cos(lHipR + lKneeR);
    const lFootPitch = lHipR + lKneeR + lAnkR;
    const lCosF = Math.cos(lFootPitch);
    const lSinF = Math.sin(lFootPitch);
    const lLowestY =
      lAnkleY + Math.min(-ankleH * lCosF - heelZ * lSinF, -ankleH * lCosF - toeZ * lSinF);

    const rAnkleY = hipH - thighLen * Math.cos(rHipR) - shinLen * Math.cos(rHipR + rKneeR);
    const rFootPitch = rHipR + rKneeR + rAnkR;
    const rCosF = Math.cos(rFootPitch);
    const rSinF = Math.sin(rFootPitch);
    const rLowestY =
      rAnkleY + Math.min(-ankleH * rCosF - heelZ * rSinF, -ankleH * rCosF - toeZ * rSinF);

    const lowestSoleY = Math.min(lLowestY, rLowestY);
    const groundOffsetY = -lowestSoleY;

    if (!isIqbal && c > 0.01) {
      rig.bodyPivot.position.x = THREE.MathUtils.damp(rig.bodyPivot.position.x, tBodyX, jDamp, delta);
      rig.bodyPivot.position.y = THREE.MathUtils.damp(
        rig.bodyPivot.position.y,
        THREE.MathUtils.lerp(groundOffsetY, tBodyY, c),
        jDamp,
        delta,
      );
      rig.bodyPivot.position.z = THREE.MathUtils.damp(rig.bodyPivot.position.z, 0, jDamp, delta);
      rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, jDamp, delta);
      rig.bodyPivot.rotation.y = THREE.MathUtils.damp(rig.bodyPivot.rotation.y, 0, jDamp, delta);

      rig.pelvisPivot.rotation.y = THREE.MathUtils.damp(rig.pelvisPivot.rotation.y, -Math.PI * 0.42 * c, jDamp, delta);
      rig.pelvisPivot.rotation.x = THREE.MathUtils.damp(rig.pelvisPivot.rotation.x, -0.34 * c, jDamp, delta);
      rig.pelvisPivot.rotation.z = THREE.MathUtils.damp(rig.pelvisPivot.rotation.z, 0, jDamp, delta);
      rig.contactShadowMat.opacity = 0.2 * (1 - c);
    } else {
      rig.bodyPivot.position.x = THREE.MathUtils.damp(rig.bodyPivot.position.x, 0, jDamp, delta);
      rig.bodyPivot.position.y = groundOffsetY;
      rig.bodyPivot.position.z = THREE.MathUtils.damp(rig.bodyPivot.position.z, 0, jDamp, delta);
      rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, tBodyRotZ * (1 - h - kiss * (1 - h)), jDamp, delta);
      rig.bodyPivot.rotation.y = THREE.MathUtils.damp(rig.bodyPivot.rotation.y, 0, jDamp, delta);

      rig.pelvisPivot.rotation.x = THREE.MathUtils.damp(rig.pelvisPivot.rotation.x, 0, jDamp, delta);
      rig.pelvisPivot.rotation.y = THREE.MathUtils.damp(rig.pelvisPivot.rotation.y, 0, jDamp, delta);
      rig.pelvisPivot.rotation.z = THREE.MathUtils.damp(rig.pelvisPivot.rotation.z, 0, jDamp, delta);
      rig.contactShadowMat.opacity = 0.2;
    }

    // Smooth chestnut hair sway on Girl
    if (rig.hairBackPivot) {
      const targetHairRx =
        0.04 + breatheSin * 0.016 + Math.abs(sinP) * 0.08 * walkAmp + c * 0.16 + h * 0.08;
      const targetHairRz = Math.sin(elapsed * 1.8) * 0.018 - c * 0.18;
      rig.hairBackPivot.rotation.x = THREE.MathUtils.damp(rig.hairBackPivot.rotation.x, targetHairRx, 9, delta);
      rig.hairBackPivot.rotation.z = THREE.MathUtils.damp(rig.hairBackPivot.rotation.z, targetHairRz, 9, delta);
    }
    if (rig.hairSideLPivot && rig.hairSideRPivot) {
      const sideSway = breatheSin * 0.014 + sinP * 0.036 * walkAmp;
      rig.hairSideLPivot.rotation.x = sideSway;
      rig.hairSideRPivot.rotation.x = -sideSway;
    }

    // Ring box, Tea Cup & Dinner Goblet visibility
    if (rig.ringBox && rig.ringGlow) {
      rig.ringBox.visible = k > 0.25;
      rig.ringGlow.intensity = k > 0.25 ? (2.4 + Math.sin(elapsed * 5) * 0.65) * k : 0;
    }
    if (rig.teaCup) {
      rig.teaCup.visible = tea > 0.35;
    }
    if (rig.dinnerGlass) {
      rig.dinnerGlass.visible = dinner > 0.35;
    }
  };

  const dispose = () => {
    scene.remove(iqbal.group, afrin.group, faceFillLight);
    iqbal.dispose();
    afrin.dispose();
  };

  return { iqbal, afrin, updateAvatarRig, updateToyLighting, dispose };
}

function createConfettiSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(0.25);
  const grad = ctx.createLinearGradient(-16, -24, 16, 24);
  grad.addColorStop(0, '#ffd1dc');
  grad.addColorStop(0.5, '#f472b6');
  grad.addColorStop(1, '#f3d082');
  ctx.fillStyle = grad;
  ctx.fillRect(-14, -22, 28, 44);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface FloatingParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  kind: 'heart' | 'petal' | 'confetti';
  rot: number;
  vRot: number;
}

export class RomanticParticleSystem {
  private group = new THREE.Group();
  private heartTex: THREE.CanvasTexture;
  private petalTex: THREE.CanvasTexture;
  private confettiTex: THREE.CanvasTexture;
  private heartMat: THREE.SpriteMaterial;
  private petalMat: THREE.SpriteMaterial;
  private confettiMat: THREE.SpriteMaterial;
  private sprites: THREE.Sprite[] = [];
  private pool: FloatingParticle[] = [];
  private showerActive = false;
  private showerTimer = 0;
  private showerCenterX = 0;
  private showerCenterZ = -19.5;

  constructor(scene: THREE.Scene) {
    this.heartTex = createHeartSpriteTexture();
    this.petalTex = createPetalSpriteTexture();
    this.confettiTex = createConfettiSpriteTexture();
    this.heartMat = new THREE.SpriteMaterial({
      map: this.heartTex,
      transparent: true,
      depthWrite: false,
    });
    this.petalMat = new THREE.SpriteMaterial({
      map: this.petalTex,
      transparent: true,
      depthWrite: false,
    });
    this.confettiMat = new THREE.SpriteMaterial({
      map: this.confettiTex,
      transparent: true,
      depthWrite: false,
    });

    const maxParticles = 180;
    for (let i = 0; i < maxParticles; i++) {
      const sprite = new THREE.Sprite(i % 2 === 0 ? this.heartMat : this.petalMat);
      sprite.visible = false;
      this.group.add(sprite);
      this.sprites.push(sprite);
      this.pool.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 2,
        kind: 'heart',
        rot: 0,
        vRot: 0,
      });
    }
    scene.add(this.group);
  }

  emitHeartBurst(x: number, y: number, z: number, count = 12): void {
    let spawned = 0;
    for (let i = 0; i < this.pool.length && spawned < count; i++) {
      const p = this.pool[i];
      if (!p.active) {
        p.active = true;
        p.kind = spawned % 3 === 0 ? 'petal' : 'heart';
        p.x = x + (Math.random() - 0.5) * 0.9;
        p.y = y + Math.random() * 0.5;
        p.z = z + (Math.random() - 0.5) * 0.9;
        p.vx = (Math.random() - 0.5) * 0.45;
        p.vy = 0.72 + Math.random() * 0.65;
        p.vz = (Math.random() - 0.5) * 0.45;
        p.life = 0;
        p.maxLife = 1.6 + Math.random() * 0.8;
        p.rot = Math.random() * Math.PI * 2;
        p.vRot = p.kind === 'petal' ? (Math.random() - 0.5) * 3.0 : 0;
        this.sprites[i].material = p.kind === 'petal' ? this.petalMat : this.heartMat;
        this.sprites[i].scale.setScalar(0.24 + Math.random() * 0.14);
        this.sprites[i].visible = true;
        spawned++;
      }
    }
  }

  emitDanceBurst(x: number, y: number, z: number, count = 8): void {
    let spawned = 0;
    for (let i = 0; i < this.pool.length && spawned < count; i++) {
      const particle = this.pool[i];
      if (particle.active) continue;

      const isPetal = spawned % 2 === 0;
      particle.active = true;
      particle.kind = isPetal ? 'petal' : 'confetti';
      particle.x = x + (Math.random() - 0.5) * 1.2;
      particle.y = y + Math.random() * 0.65;
      particle.z = z + (Math.random() - 0.5) * 1.2;
      particle.vx = (Math.random() - 0.5) * 0.32;
      particle.vy = isPetal ? -(0.2 + Math.random() * 0.25) : 0.45 + Math.random() * 0.4;
      particle.vz = (Math.random() - 0.5) * 0.32;
      particle.life = 0;
      particle.maxLife = 2.1 + Math.random() * 0.8;
      particle.rot = Math.random() * Math.PI * 2;
      particle.vRot = (Math.random() - 0.5) * 3.2;
      this.sprites[i].material = isPetal ? this.petalMat : this.confettiMat;
      this.sprites[i].scale.setScalar(isPetal ? 0.2 : 0.14);
      this.sprites[i].visible = true;
      spawned++;
    }
  }

  startMuseumShower(centerX = 0, centerZ = -19.5): void {
    this.showerActive = true;
    this.showerCenterX = centerX;
    this.showerCenterZ = centerZ;
  }

  private spawnShowerParticle(): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) {
        const roll = Math.random();
        const kind: 'heart' | 'petal' | 'confetti' =
          roll < 0.34 ? 'heart' : roll < 0.68 ? 'petal' : 'confetti';
        const nearCouple = Math.random() < 0.65;
        p.active = true;
        p.kind = kind;
        p.x = nearCouple
          ? this.showerCenterX + (Math.random() - 0.5) * 3.6
          : (Math.random() - 0.5) * 12.0;
        p.y = nearCouple ? 2.4 + Math.random() * 1.8 : 5.2 + Math.random() * 0.9;
        p.z = nearCouple
          ? this.showerCenterZ + (Math.random() - 0.5) * 3.6
          : 8 - Math.random() * 32;
        p.vx = (Math.random() - 0.5) * 0.48;
        p.vy = kind === 'heart' && nearCouple ? 0.55 + Math.random() * 0.5 : -(0.75 + Math.random() * 0.6);
        p.vz = (Math.random() - 0.5) * 0.48;
        p.life = 0;
        p.maxLife = 4.2 + Math.random() * 1.8;
        p.rot = Math.random() * Math.PI * 2;
        p.vRot = (Math.random() - 0.5) * 3.4;
        this.sprites[i].material =
          kind === 'heart'
            ? this.heartMat
            : kind === 'confetti'
              ? this.confettiMat
              : this.petalMat;
        this.sprites[i].scale.setScalar(kind === 'heart' ? 0.26 : kind === 'confetti' ? 0.18 : 0.23);
        this.sprites[i].visible = true;
        return;
      }
    }
  }

  update(delta: number, elapsed: number): void {
    if (this.showerActive) {
      this.showerTimer += delta;
      while (this.showerTimer > 0.036) {
        this.showerTimer -= 0.036;
        this.spawnShowerParticle();
      }
    }

    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      const sp = this.sprites[i];
      if (!p.active) continue;

      p.life += delta;
      if (p.life >= p.maxLife || p.y < 0.02) {
        p.active = false;
        sp.visible = false;
        continue;
      }

      const sway = p.kind !== 'heart' || p.vy < 0 ? Math.sin(elapsed * 2.4 + i) * 0.42 * delta : 0;
      p.x += p.vx * delta + sway;
      p.y += p.vy * delta;
      p.z += p.vz * delta;
      p.rot += p.vRot * delta;

      sp.position.set(p.x, p.y, p.z);
      const fade = 1 - Math.pow(p.life / p.maxLife, 2);
      sp.material.opacity = fade;
      if (p.kind !== 'heart') {
        sp.material.rotation = p.rot;
      }
    }
  }

  dispose(): void {
    this.heartTex.dispose();
    this.petalTex.dispose();
    this.confettiTex.dispose();
    this.heartMat.dispose();
    this.petalMat.dispose();
    this.confettiMat.dispose();
    this.group.parent?.remove(this.group);
  }
}
