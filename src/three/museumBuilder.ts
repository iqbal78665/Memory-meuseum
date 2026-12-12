import * as THREE from 'three';
import type { ArtworkItem, MuseumTheme, PlaqueStyleConfig } from '../types/museum';
import {
  DEFAULT_PLAQUE_STYLE,
  ProposalScreenCanvas,
  createCarraraMarbleTextures,
  createDedicationPlaqueTexture,
  createFrameDropShadowTexture,
  createNeroMarquinaTexture,
  createPetalSpriteTexture,
  createPlacardTexture,
  createProceduralArtworkTexture,
  createSmoothGradientArtworkTexture,
  createWallPlasterTexture,
  createWallSpotWashTexture,
} from './textures';

export interface ArtworkFrameHandle {
  artworkId: string;
  group: THREE.Group;
  artMesh: THREE.Mesh;
  placardMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  viewPoint: THREE.Vector3;
  lookTarget: THREE.Vector3;
}

export type LoungeMode = 'default' | 'chat' | 'tea' | 'dinner';

export const BISTRO_SEATS = {
  center: { x: 0, z: 7.72 },
  boy: { x: -1.02, z: 7.45, yaw: Math.PI * 0.38 },
  girl: { x: 1.02, z: 7.45, yaw: -Math.PI * 0.38 },
} as const;

export interface MuseumHandles {
  root: THREE.Group;
  artworkHandles: Map<string, ArtworkFrameHandle>;
  clickableMeshes: THREE.Object3D[];
  proposalScreenHitMesh: THREE.Mesh;
  proposalScreenCanvas: ProposalScreenCanvas;
  dustPoints: THREE.Points;
  updateArtworkTexture: (artwork: ArtworkItem, plaqueStyle?: PlaqueStyleConfig) => void;
  updateDedicationPlaque: (
    herName: string,
    myName: string,
    message: string,
    museumName: string,
    plaqueStyle?: PlaqueStyleConfig,
  ) => void;
  updateAllPlacards: (artworks: ArtworkItem[], plaqueStyle: PlaqueStyleConfig) => void;
  applyTheme: (theme: MuseumTheme) => void;
  setLoungeMode: (mode: LoungeMode) => void;
  updateDust: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

export const MUSEUM_BOUNDS = {
  minX: -6.9,
  maxX: 6.9,
  minZ: -21.8,
  maxZ: 12.8,
};

// Central black feature wall + marble pedestal + flanking white wing walls + corner planters + central bistro lounge + corridor benches
const OBSTACLES = [
  { minX: -2.25, maxX: 2.25, minZ: 2.95, maxZ: 4.35 }, // Central matte-black feature wall + marble pedestal
  { minX: -7.8, maxX: -4.1, minZ: 3.1, maxZ: 3.72 }, // Left flanking gallery wing wall
  { minX: 4.1, maxX: 7.8, minZ: 3.1, maxZ: 3.72 }, // Right flanking gallery wing wall
  { minX: -7.52, maxX: -6.58, minZ: 3.72, maxZ: 4.55 }, // Left front corner ceramic planter
  { minX: 6.58, maxX: 7.52, minZ: 3.72, maxZ: 4.55 }, // Right front corner ceramic planter
  { minX: -1.42, maxX: 1.42, minZ: 7.0, maxZ: 8.44 }, // Central romantic bistro table & armchairs
  { minX: -1.35, maxX: 1.35, minZ: -9.75, maxZ: -8.25 }, // Center gallery bench
  { minX: -1.35, maxX: 1.35, minZ: -17.75, maxZ: -16.25 }, // Finale viewing bench
];

export function clampMuseumPosition(x: number, z: number, radius = 0.42): { x: number; z: number } {
  let nx = THREE.MathUtils.clamp(x, MUSEUM_BOUNDS.minX + radius, MUSEUM_BOUNDS.maxX - radius);
  let nz = THREE.MathUtils.clamp(z, MUSEUM_BOUNDS.minZ + radius, MUSEUM_BOUNDS.maxZ - radius);

  for (const box of OBSTACLES) {
    const bMinX = box.minX - radius;
    const bMaxX = box.maxX + radius;
    const bMinZ = box.minZ - radius;
    const bMaxZ = box.maxZ + radius;
    if (nx > bMinX && nx < bMaxX && nz > bMinZ && nz < bMaxZ) {
      const dLeft = Math.abs(nx - bMinX);
      const dRight = Math.abs(bMaxX - nx);
      const dFront = Math.abs(bMaxZ - nz);
      const dBack = Math.abs(nz - bMinZ);
      const minD = Math.min(dLeft, dRight, dFront, dBack);
      if (minD === dLeft) nx = bMinX;
      else if (minD === dRight) nx = bMaxX;
      else if (minD === dFront) nz = bMaxZ;
      else nz = bMinZ;
    }
  }

  return { x: nx, z: nz };
}

function createBench(
  oakMat: THREE.Material,
  seatMat: THREE.Material,
  brassMat: THREE.Material,
  width = 2.1,
  depth = 0.68,
): THREE.Group {
  const bench = new THREE.Group();

  // Top seat slab (Carrara marble for front bench, bouclé for corridor benches)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(width, 0.11, depth), seatMat);
  seat.position.y = 0.44;
  seat.castShadow = true;
  seat.receiveShadow = true;
  bench.add(seat);

  // Light-oak architectural plinth frame beneath seat
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.08, depth + 0.04), oakMat);
  frame.position.y = 0.35;
  frame.castShadow = true;
  bench.add(frame);

  // Four tapered oak & brushed-brass legs
  const legGeo = new THREE.CylinderGeometry(0.034, 0.024, 0.32, 12);
  const footGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.04, 12);
  const lxOff = width * 0.41;
  const lzOff = depth * 0.35;
  const offsets: Array<[number, number]> = [
    [-lxOff, -lzOff],
    [lxOff, -lzOff],
    [-lxOff, lzOff],
    [lxOff, lzOff],
  ];
  for (const [lx, lz] of offsets) {
    const leg = new THREE.Mesh(legGeo, oakMat);
    leg.position.set(lx, 0.17, lz);
    leg.castShadow = true;
    bench.add(leg);

    const foot = new THREE.Mesh(footGeo, brassMat);
    foot.position.set(lx, 0.02, lz);
    bench.add(foot);
  }

  return bench;
}

function createBotanicalPlanter(
  ceramicMat: THREE.Material,
  soilMat: THREE.Material,
  stemMat: THREE.Material,
  leafMat: THREE.Material,
  accentMat: THREE.Material,
  style: 'olive_fiddle' | 'camellia' = 'camellia',
): THREE.Group {
  const group = new THREE.Group();

  // Minimalist ceramic architectural vessel (clean flared cylinder for front corners, fluted for dais)
  const potPoints =
    style === 'olive_fiddle'
      ? [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.24, 0.0),
          new THREE.Vector2(0.28, 0.32),
          new THREE.Vector2(0.29, 0.56),
          new THREE.Vector2(0.27, 0.58),
          new THREE.Vector2(0.24, 0.52),
          new THREE.Vector2(0.0, 0.52),
        ]
      : [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.24, 0.0),
          new THREE.Vector2(0.32, 0.28),
          new THREE.Vector2(0.3, 0.62),
          new THREE.Vector2(0.26, 0.64),
          new THREE.Vector2(0.24, 0.56),
          new THREE.Vector2(0.0, 0.56),
        ];
  const potGeo = new THREE.LatheGeometry(potPoints, 26);
  const pot = new THREE.Mesh(potGeo, ceramicMat);
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  const soilY = style === 'olive_fiddle' ? 0.52 : 0.56;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.05, 18), soilMat);
  soil.position.y = soilY;
  group.add(soil);

  if (style === 'olive_fiddle') {
    // Lush architectural indoor olive / fiddle-leaf plant with layered broad leaves
    const branchSpecs = [
      { rx: 0.14, rz: -0.1, h: 1.24, y: soilY },
      { rx: -0.16, rz: 0.14, h: 1.06, y: soilY },
      { rx: 0.06, rz: 0.18, h: 1.36, y: soilY },
      { rx: -0.08, rz: -0.17, h: 0.94, y: soilY },
    ];
    const broadLeafGeo = new THREE.SphereGeometry(0.115, 10, 8);
    broadLeafGeo.scale(1.38, 0.24, 0.88);

    branchSpecs.forEach((b, bi) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, b.h, 8), stemMat);
      stem.position.set(Math.sin(b.rz) * 0.12, b.y + b.h * 0.45, Math.sin(b.rx) * 0.12);
      stem.rotation.set(b.rx, 0, b.rz);
      stem.castShadow = true;
      group.add(stem);

      for (let i = 0; i < 10; i++) {
        const t = 0.36 + (i / 10) * 0.66;
        const angle = i * 1.95 + bi * 1.1;
        const radius = 0.16 + (1 - t * 0.4) * 0.08;
        const leaf = new THREE.Mesh(broadLeafGeo, i % 2 === 0 ? leafMat : accentMat);
        leaf.position.set(
          stem.position.x + Math.cos(angle) * radius,
          b.y + b.h * t,
          stem.position.z + Math.sin(angle) * radius,
        );
        leaf.rotation.set(0.32, angle, 0.22);
        leaf.scale.setScalar(0.82 + (i % 3) * 0.15);
        leaf.castShadow = true;
        group.add(leaf);
      }
    });
  } else {
    // Branching camellia stems for finale dais
    const branchSpecs = [
      { rx: 0.18, rz: -0.12, h: 1.05, y: soilY },
      { rx: -0.2, rz: 0.15, h: 0.92, y: soilY },
      { rx: 0.06, rz: 0.2, h: 1.18, y: soilY },
    ];

    const leafGeo = new THREE.SphereGeometry(0.08, 10, 8);
    leafGeo.scale(1.5, 0.35, 0.85);
    const blossomGeo = new THREE.SphereGeometry(0.042, 10, 8);

    branchSpecs.forEach((b, bi) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.024, b.h, 8), stemMat);
      stem.position.set(Math.sin(b.rz) * 0.12, b.y + b.h * 0.45, Math.sin(b.rx) * 0.12);
      stem.rotation.set(b.rx, 0, b.rz);
      stem.castShadow = true;
      group.add(stem);

      for (let i = 0; i < 8; i++) {
        const t = 0.45 + (i / 8) * 0.6;
        const angle = i * 2.1 + bi;
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.set(
          stem.position.x + Math.cos(angle) * 0.18,
          b.y + b.h * t,
          stem.position.z + Math.sin(angle) * 0.18,
        );
        leaf.rotation.set(0.3, angle, 0.2);
        group.add(leaf);

        if (i % 3 === 0) {
          const flower = new THREE.Mesh(blossomGeo, accentMat);
          flower.position.set(
            leaf.position.x + Math.cos(angle + 0.5) * 0.06,
            leaf.position.y + 0.04,
            leaf.position.z + Math.sin(angle + 0.5) * 0.06,
          );
          group.add(flower);
        }
      }
    });
  }

  return group;
}

function createCeilingTrackSpot(brassMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
  const spot = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.18, 10), brassMat);
  stem.position.y = 0.09;
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.16, 14), darkMat);
  housing.rotation.x = 0.52;
  housing.position.set(0, -0.02, -0.02);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 8, 16), brassMat);
  rim.rotation.x = Math.PI / 2 + 0.52;
  rim.position.set(0, -0.06, -0.06);
  spot.add(stem, housing, rim);
  return spot;
}

function createCandlePillarCluster(
  brassMat: THREE.Material,
  waxMat: THREE.Material,
  flameMat: THREE.Material,
  haloMat: THREE.Material,
): { group: THREE.Group; flames: THREE.Object3D[] } {
  const cluster = new THREE.Group();
  const flames: THREE.Object3D[] = [];

  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.035, 18), brassMat);
  tray.position.y = 0.0175;
  cluster.add(tray);

  const pillars = [
    { x: -0.055, z: 0.03, r: 0.046, h: 0.44 },
    { x: 0.06, z: -0.025, r: 0.042, h: 0.31 },
  ];

  for (const p of pillars) {
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r * 1.04, p.h, 14), waxMat);
    wax.position.set(p.x, 0.035 + p.h * 0.5, p.z);
    cluster.add(wax);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.052, 8), flameMat);
    flame.position.set(p.x, 0.035 + p.h + 0.032, p.z);
    cluster.add(flame);
    flames.push(flame);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), haloMat);
    halo.position.copy(flame.position);
    cluster.add(halo);
    flames.push(halo);
  }

  return { group: cluster, flames };
}

export function buildMuseumHall(
  scene: THREE.Scene,
  artworks: ArtworkItem[],
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  initialConfig?: {
    museumName: string;
    herName: string;
    myName: string;
    dedicationMessage: string;
    proposalQuestion: string;
    theme?: MuseumTheme;
    plaqueStyle?: PlaqueStyleConfig;
  },
): MuseumHandles {
  const maxAnisotropy = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
  let activePlaqueStyle: PlaqueStyleConfig = initialConfig?.plaqueStyle ?? DEFAULT_PLAQUE_STYLE;
  let activeBranding = {
    herName: initialConfig?.herName ?? 'You',
    myName: initialConfig?.myName ?? 'Me',
    dedicationMessage:
      initialConfig?.dedicationMessage ?? 'Every memory with you is my favorite masterpiece.',
    museumName: initialConfig?.museumName ?? 'Our Museum',
  };
  let latestArtworks = artworks;
  let isDisposed = false;
  const root = new THREE.Group();
  scene.add(root);

  const disposables: Array<{ dispose: () => void }> = [];
  const clickableMeshes: THREE.Object3D[] = [];
  const artworkHandles = new Map<string, ArtworkFrameHandle>();

  // Sky & warm horizon fog
  const horizonColor = new THREE.Color('#efeae2');
  scene.background = horizonColor;
  scene.fog = new THREE.FogExp2(horizonColor.getHex(), 0.012);

  // Lighting rig (Warm sunlit skylight key + cool hemisphere fill + lightweight gallery accents)
  const hemiLight = new THREE.HemisphereLight(0xf6f8ff, 0xe8dfd3, 1.05);
  hemiLight.position.set(0, 12, 0);
  root.add(hemiLight);

  const sunKey = new THREE.DirectionalLight(0xfff1dc, 1.75);
  sunKey.position.set(6, 16, 8);
  sunKey.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    sunKey.shadow.mapSize.set(2048, 2048);
    sunKey.shadow.camera.near = 1;
    sunKey.shadow.camera.far = 45;
    sunKey.shadow.camera.left = -16;
    sunKey.shadow.camera.right = 16;
    sunKey.shadow.camera.top = 24;
    sunKey.shadow.camera.bottom = -24;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.02;
  }
  root.add(sunKey);

  // Subtle rim light from finale pavilion end
  const rimLight = new THREE.DirectionalLight(0xffe6ee, 0.55);
  rimLight.position.set(-4, 7, -26);
  root.add(rimLight);

  // Soft spotlight on Hero Photo (Frame 1) — kept focused above the plaque so plaque stays glare-free
  const heroLight = new THREE.SpotLight(0xfff1d8, 6.2, 10, Math.PI / 5.4, 0.72, 1.4);
  heroLight.position.set(0, 5.45, 6.1);
  heroLight.target.position.set(0, 3.55, 3.6);
  root.add(heroLight);
  root.add(heroLight.target);

  // Gentle dedication plaque spotlight (low intensity to avoid glare washout on dark marble)
  const plaqueLight = new THREE.SpotLight(0xfff3df, 3.4, 10, Math.PI / 4.4, 0.8, 1.6);
  plaqueLight.position.set(0, 4.2, 6.0);
  plaqueLight.target.position.set(0, 1.44, 3.6);
  root.add(plaqueLight);
  root.add(plaqueLight.target);

  // Left & Right flanking white gallery wall warm cone spotlights (non-shadow for 60 FPS)
  const leftWingLight = new THREE.SpotLight(0xffedd4, 7.2, 12, Math.PI / 3.4, 0.85, 1.4);
  leftWingLight.position.set(-5.82, 5.3, 6.2);
  leftWingLight.target.position.set(-5.82, 2.35, 3.6);
  root.add(leftWingLight);
  root.add(leftWingLight.target);

  const rightWingLight = new THREE.SpotLight(0xffedd4, 7.2, 12, Math.PI / 3.4, 0.85, 1.4);
  rightWingLight.position.set(5.82, 5.3, 6.2);
  rightWingLight.target.position.set(5.82, 2.35, 3.6);
  root.add(rightWingLight);
  root.add(rightWingLight.target);

  // Finale pavilion warm golden-rose glow
  const finaleLight = new THREE.SpotLight(0xffe9dc, 26, 15, Math.PI / 3.4, 0.55, 1.5);
  finaleLight.position.set(0, 5.6, -19.2);
  finaleLight.target.position.set(0, 2.1, -24.5);
  root.add(finaleLight);
  root.add(finaleLight.target);

  // Corridor golden accent lights (brightened in Midnight Gold & Sunset Rose)
  const corridorLight1 = new THREE.PointLight(0xffbe55, 0, 16, 1.4);
  corridorLight1.position.set(0, 4.6, -4.5);
  const corridorLight2 = new THREE.PointLight(0xffbe55, 0, 16, 1.4);
  corridorLight2.position.set(0, 4.6, -13.5);
  const candleLightFront = new THREE.PointLight(0xffae42, 0, 7.5, 1.6);
  candleLightFront.position.set(0, 0.9, 4.25);
  const candleLightCorridor = new THREE.PointLight(0xffae42, 0, 8.5, 1.6);
  candleLightCorridor.position.set(0, 0.9, -11.5);
  root.add(corridorLight1, corridorLight2, candleLightFront, candleLightCorridor);

  // Materials
  const marbleTex = createCarraraMarbleTextures(maxAnisotropy);
  disposables.push(marbleTex.map, marbleTex.roughnessMap);

  const floorMat = new THREE.MeshPhysicalMaterial({
    map: marbleTex.map,
    roughnessMap: marbleTex.roughnessMap,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.85,
  });

  const marbleSlabMat = new THREE.MeshStandardMaterial({
    map: marbleTex.map,
    roughness: 0.28,
    metalness: 0.04,
    envMapIntensity: 0.75,
  });

  const plasterTex = createWallPlasterTexture(maxAnisotropy);
  disposables.push(plasterTex);
  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterTex,
    color: 0xf9f6f0,
    roughness: 0.86,
    metalness: 0.02,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd4,
    roughness: 0.6,
    metalness: 0.05,
  });

  const neroTex = createNeroMarquinaTexture(maxAnisotropy);
  disposables.push(neroTex);
  const matteCharcoalMat = new THREE.MeshStandardMaterial({
    color: 0x16161a,
    roughness: 0.8,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd1b06b,
    metalness: 0.92,
    roughness: 0.22,
    anisotropy: 0.7,
    envMapIntensity: 1.2,
  });

  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x2c2825,
    metalness: 0.72,
    roughness: 0.35,
  });

  const oakMat = new THREE.MeshStandardMaterial({
    color: 0xc9a679, // Warm light-oak wood
    roughness: 0.62,
    metalness: 0.02,
  });

  const boucleMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe7,
    roughness: 0.92,
    metalness: 0.0,
  });

  const ceramicWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5f0,
    roughness: 0.38,
    metalness: 0.02,
  });

  const skylightGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfffcf7,
    emissive: 0xfff7e8,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.0,
    transparent: true,
    opacity: 0.85,
  });

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe7e1d6, roughness: 0.78 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x42352c, roughness: 0.95 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c4a3a, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4b6b42, roughness: 0.58 });
  const oliveLeafMat = new THREE.MeshStandardMaterial({ color: 0x678758, roughness: 0.62 });
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xf2b7c6, roughness: 0.5 });

  const wallWashTex = createWallSpotWashTexture('255, 255, 255');
  const frameShadowTex = createFrameDropShadowTexture();
  disposables.push(wallWashTex, frameShadowTex);

  const wallWashMat = new THREE.MeshBasicMaterial({
    map: wallWashTex,
    color: 0xffe8c6,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const frameShadowMat = new THREE.MeshBasicMaterial({
    map: frameShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const pictureBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e2,
    emissive: 0xffd594,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });

  const candleWaxMat = new THREE.MeshStandardMaterial({
    color: 0xf7efe0,
    roughness: 0.75,
    metalness: 0.02,
  });
  const candleFlameMat = new THREE.MeshBasicMaterial({
    color: 0xffdf88,
  });
  const candleHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffae42,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });

  disposables.push(
    floorMat,
    marbleSlabMat,
    wallMat,
    trimMat,
    matteCharcoalMat,
    brassMat,
    darkBronzeMat,
    oakMat,
    boucleMat,
    ceramicWhiteMat,
    skylightGlassMat,
    stoneMat,
    soilMat,
    stemMat,
    leafMat,
    oliveLeafMat,
    blossomMat,
    wallWashMat,
    frameShadowMat,
    pictureBulbMat,
    candleWaxMat,
    candleFlameMat,
    candleHaloMat,
  );

  // 1. Polished Marble Floor (16m x 42m, centered at z = -6)
  const floorGeo = new THREE.PlaneGeometry(16, 42);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -6);
  floor.receiveShadow = true;
  root.add(floor);
  disposables.push(floorGeo);

  // Subtle brass floor runner inlay leading toward the proposal pavilion
  const runnerGeo = new THREE.PlaneGeometry(0.06, 36);
  const runnerL = new THREE.Mesh(runnerGeo, brassMat);
  runnerL.rotation.x = -Math.PI / 2;
  runnerL.position.set(-1.7, 0.004, -6);
  const runnerR = new THREE.Mesh(runnerGeo, brassMat);
  runnerR.rotation.x = -Math.PI / 2;
  runnerR.position.set(1.7, 0.004, -6);
  root.add(runnerL, runnerR);
  disposables.push(runnerGeo);

  // 2. Perimeter Architectural Walls
  const wallH = 6.2;
  const sideWallGeo = new THREE.BoxGeometry(0.4, wallH, 42);
  const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
  leftWall.position.set(-7.8, wallH / 2, -6);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
  rightWall.position.set(7.8, wallH / 2, -6);
  rightWall.receiveShadow = true;
  root.add(leftWall, rightWall);
  disposables.push(sideWallGeo);

  // Baseboards along side walls
  const baseboardGeo = new THREE.BoxGeometry(0.08, 0.24, 42);
  const baseL = new THREE.Mesh(baseboardGeo, trimMat);
  baseL.position.set(-7.58, 0.12, -6);
  const baseR = new THREE.Mesh(baseboardGeo, trimMat);
  baseR.position.set(7.58, 0.12, -6);
  root.add(baseL, baseR);
  disposables.push(baseboardGeo);

  // Entry back wall (z = 14.8) & Finale back wall (z = -26.8)
  const endWallGeo = new THREE.BoxGeometry(16, wallH, 0.4);
  const entryWall = new THREE.Mesh(endWallGeo, wallMat);
  entryWall.position.set(0, wallH / 2, 14.8);
  const finaleWall = new THREE.Mesh(endWallGeo, wallMat);
  finaleWall.position.set(0, wallH / 2, -26.8);
  finaleWall.receiveShadow = true;
  root.add(entryWall, finaleWall);
  disposables.push(endWallGeo);

  // Architectural pilasters along both walls
  const pilasterGeo = new THREE.BoxGeometry(0.28, wallH, 0.46);
  disposables.push(pilasterGeo);
  for (let z = 13; z >= -24; z -= 6.8) {
    const pL = new THREE.Mesh(pilasterGeo, trimMat);
    pL.position.set(-7.52, wallH / 2, z);
    pL.receiveShadow = true;
    const pR = new THREE.Mesh(pilasterGeo, trimMat);
    pR.position.set(7.52, wallH / 2, z);
    pR.receiveShadow = true;
    root.add(pL, pR);
  }

  // 3. Sunlit Coffered Skylight Ceiling
  const sideSoffitGeo = new THREE.BoxGeometry(3.2, 0.35, 42);
  const soffitL = new THREE.Mesh(sideSoffitGeo, trimMat);
  soffitL.position.set(-6.0, wallH, -6);
  const soffitR = new THREE.Mesh(sideSoffitGeo, trimMat);
  soffitR.position.set(6.0, wallH, -6);
  root.add(soffitL, soffitR);
  disposables.push(sideSoffitGeo);

  const skylightGlass = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 41), skylightGlassMat);
  skylightGlass.rotation.x = Math.PI / 2;
  skylightGlass.position.set(0, wallH + 0.16, -6);
  root.add(skylightGlass);

  const beamGeo = new THREE.BoxGeometry(9.2, 0.28, 0.34);
  disposables.push(beamGeo);
  for (let z = 13; z >= -24; z -= 3.4) {
    const beam = new THREE.Mesh(beamGeo, trimMat);
    beam.position.set(0, wallH - 0.02, z);
    beam.castShadow = !isSoftwareGl;
    root.add(beam);
  }

  // 4. Front Architectural Gallery Wall (Central Matte-Black Feature Wall + Flanking White Wings + Portals)
  const accentWallGroup = new THREE.Group();
  accentWallGroup.position.set(0, 0, 3.4);

  // 4a. Central Matte Charcoal-Black Accent Wall (#16161a), 4.4m wide x 5.05m tall
  const accentSlab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.05, 0.42), matteCharcoalMat);
  accentSlab.position.y = 2.525;
  accentSlab.castShadow = !isSoftwareGl;
  accentSlab.receiveShadow = true;
  accentWallGroup.add(accentSlab);

  // Brass architectural crown cap & honed base plinth around the black feature wall
  const accentCap = new THREE.Mesh(new THREE.BoxGeometry(4.48, 0.08, 0.48), brassMat);
  accentCap.position.y = 5.09;
  accentWallGroup.add(accentCap);

  const accentPlinth = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.14, 0.56), darkBronzeMat);
  accentPlinth.position.y = 0.07;
  accentPlinth.receiveShadow = true;
  accentWallGroup.add(accentPlinth);

  // 4b. Carrara Marble Dedication Pedestal directly in front of the black feature wall
  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.12, 0.66), trimMat);
  pedBase.position.set(0, 0.06, 0.52);
  pedBase.receiveShadow = true;
  const pedBody = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.34, 0.56), marbleSlabMat);
  pedBody.position.set(0, 0.29, 0.52);
  pedBody.castShadow = !isSoftwareGl;
  pedBody.receiveShadow = true;
  const pedBrassReveal = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.035, 0.58), brassMat);
  pedBrassReveal.position.set(0, 0.44, 0.52);
  const pedTop = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.07, 0.62), marbleSlabMat);
  pedTop.position.set(0, 0.495, 0.52);
  pedTop.castShadow = !isSoftwareGl;
  pedTop.receiveShadow = true;
  accentWallGroup.add(pedBase, pedBody, pedBrassReveal, pedTop);

  // 4c. Flanking Left & Right White Gallery Wing Walls + Overhead Transom (leaving 1.9m grand portals at x = ±2.2..±4.1)
  const wingGeo = new THREE.BoxGeometry(3.5, wallH, 0.38);
  const wingBaseGeo = new THREE.BoxGeometry(3.52, 0.24, 0.44);
  disposables.push(wingGeo, wingBaseGeo);

  const wingLeft = new THREE.Mesh(wingGeo, wallMat);
  wingLeft.position.set(-5.85, wallH / 2, 0);
  wingLeft.castShadow = !isSoftwareGl;
  wingLeft.receiveShadow = true;
  const wingLeftBase = new THREE.Mesh(wingBaseGeo, trimMat);
  wingLeftBase.position.set(-5.85, 0.12, 0);

  const wingRight = new THREE.Mesh(wingGeo, wallMat);
  wingRight.position.set(5.85, wallH / 2, 0);
  wingRight.castShadow = !isSoftwareGl;
  wingRight.receiveShadow = true;
  const wingRightBase = new THREE.Mesh(wingBaseGeo, trimMat);
  wingRightBase.position.set(5.85, 0.12, 0);

  // Architectural header transom spanning across the full wall above 5.05m
  const transom = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.15, 0.38), wallMat);
  transom.position.set(0, 5.625, 0);
  transom.receiveShadow = true;
  const portalTrimGeo = new THREE.BoxGeometry(1.94, 0.06, 0.42);
  disposables.push(portalTrimGeo);
  const portalTrimL = new THREE.Mesh(portalTrimGeo, brassMat);
  portalTrimL.position.set(-3.15, 5.05, 0);
  const portalTrimR = new THREE.Mesh(portalTrimGeo, brassMat);
  portalTrimR.position.set(3.15, 5.05, 0);

  accentWallGroup.add(wingLeft, wingLeftBase, wingRight, wingRightBase, transom, portalTrimL, portalTrimR);

  // 4d. High-Contrast Matte Dedication Plaque mounted below Hero Frame 1 (+Z) and on back (-Z)
  const plaqueTex = createDedicationPlaqueTexture(
    maxAnisotropy,
    activeBranding.herName,
    activeBranding.myName,
    activeBranding.dedicationMessage,
    activeBranding.museumName,
    activePlaqueStyle,
  );
  disposables.push(plaqueTex);
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissiveMap: plaqueTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.1,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.1,
  });
  disposables.push(plaqueMat);

  const plaqueBezelGeo = new THREE.BoxGeometry(2.58, 1.36, 0.06);
  const plaqueFaceGeo = new THREE.PlaneGeometry(2.44, 1.22);
  disposables.push(plaqueBezelGeo, plaqueFaceGeo);

  // Front face (directly below Hero Frame 1)
  const plaqueBezelFront = new THREE.Mesh(plaqueBezelGeo, brassMat);
  plaqueBezelFront.position.set(0, 1.44, 0.225);
  const plaqueFaceFront = new THREE.Mesh(plaqueFaceGeo, plaqueMat);
  plaqueFaceFront.position.set(0, 1.44, 0.26);
  accentWallGroup.add(plaqueBezelFront, plaqueFaceFront);

  // Back face (readable when walking back from finale)
  const plaqueBezelBack = new THREE.Mesh(plaqueBezelGeo, brassMat);
  plaqueBezelBack.position.set(0, 1.92, -0.225);
  const plaqueFaceBack = new THREE.Mesh(plaqueFaceGeo, plaqueMat);
  plaqueFaceBack.position.set(0, 1.92, -0.26);
  plaqueFaceBack.rotation.y = Math.PI;
  accentWallGroup.add(plaqueBezelBack, plaqueFaceBack);

  // 4e. Architectural Track Rail, Track Spotlights & Soft Warm Wall-Wash Cones above Front Frames
  const trackRail = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.05, 0.06), darkBronzeMat);
  trackRail.position.set(0, 5.28, 0.92);
  accentWallGroup.add(trackRail);

  const spotWashGeo = new THREE.PlaneGeometry(1.65, 3.3);
  const heroWashGeo = new THREE.PlaneGeometry(2.9, 3.1);
  disposables.push(spotWashGeo, heroWashGeo);

  for (const sx of [-6.66, -4.98, 0, 4.98, 6.66]) {
    const spotCan = createCeilingTrackSpot(brassMat, darkBronzeMat);
    spotCan.position.set(sx, 5.18, 0.92);
    accentWallGroup.add(spotCan);

    const wash = new THREE.Mesh(sx === 0 ? heroWashGeo : spotWashGeo, wallWashMat);
    wash.position.set(sx, sx === 0 ? 3.65 : 2.95, sx === 0 ? 0.214 : 0.194);
    accentWallGroup.add(wash);
  }

  root.add(accentWallGroup);

  // 4f. 2 Minimalist White Ceramic Corner Planters with Lush Green Olive/Fiddle-Leaf Plants (y = 0)
  const planterL = createBotanicalPlanter(
    ceramicWhiteMat,
    soilMat,
    stemMat,
    leafMat,
    oliveLeafMat,
    'olive_fiddle',
  );
  planterL.position.set(-7.05, 0, 4.12);
  const planterR = createBotanicalPlanter(
    ceramicWhiteMat,
    soilMat,
    stemMat,
    leafMat,
    oliveLeafMat,
    'olive_fiddle',
  );
  planterR.position.set(7.05, 0, 4.12);
  root.add(planterL, planterR);

  // 4g. Central Romantic Bistro Lounge (Round Pedestal Table, 2 Cushioned Armchairs, String Lights & Dynamic Props)
  const bistroGroup = new THREE.Group();
  bistroGroup.position.set(BISTRO_SEATS.center.x, 0, BISTRO_SEATS.center.z);

  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x6f462d,
    roughness: 0.44,
    metalness: 0.04,
  });
  const linenRunnerMat = new THREE.MeshStandardMaterial({
    color: 0xfbf8f2,
    roughness: 0.9,
    metalness: 0.0,
  });
  const loungeRugMat = new THREE.MeshStandardMaterial({
    color: 0xeae3d8,
    roughness: 0.95,
    metalness: 0.0,
  });
  const pillowRoseMat = new THREE.MeshStandardMaterial({
    color: 0xe6bcc6,
    roughness: 0.88,
    metalness: 0.0,
  });
  const porcelainTableMat = new THREE.MeshStandardMaterial({
    color: 0xfbf9f5,
    roughness: 0.2,
    metalness: 0.04,
  });
  const rosePetalMat = new THREE.MeshStandardMaterial({
    color: 0xc2314e,
    roughness: 0.55,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const blushRoseMat = new THREE.MeshStandardMaterial({
    color: 0xf2a7b8,
    roughness: 0.52,
    metalness: 0.02,
  });
  const glassVaseMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.04,
    transparent: true,
    opacity: 0.45,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const fairyBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dd,
    emissive: 0xffd27d,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const fairyHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd27d,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  disposables.push(
    walnutMat,
    linenRunnerMat,
    loungeRugMat,
    pillowRoseMat,
    porcelainTableMat,
    rosePetalMat,
    blushRoseMat,
    glassVaseMat,
    fairyBulbMat,
    fairyHaloMat,
  );

  // Subtle woven circular lounge rug anchoring the bistro set
  const rugGeo = new THREE.CylinderGeometry(1.68, 1.7, 0.012, 42);
  const rugBorderGeo = new THREE.TorusGeometry(1.66, 0.014, 8, 48);
  disposables.push(rugGeo, rugBorderGeo);
  const rug = new THREE.Mesh(rugGeo, loungeRugMat);
  rug.position.set(0, 0.006, -0.08);
  rug.receiveShadow = true;
  const rugBorder = new THREE.Mesh(rugBorderGeo, brassMat);
  rugBorder.rotation.x = Math.PI / 2;
  rugBorder.position.set(0, 0.013, -0.08);
  bistroGroup.add(rug, rugBorder);

  // Round Pedestal Bistro Table (radius 0.68m, height 0.72m) + Draped White Linen Runner
  const bistroTable = new THREE.Group();
  const footPlinthGeo = new THREE.BoxGeometry(0.68, 0.045, 0.14);
  const footCenterGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.06, 20);
  const pedColumnGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.14, 0.0),
      new THREE.Vector2(0.085, 0.12),
      new THREE.Vector2(0.056, 0.26),
      new THREE.Vector2(0.092, 0.36),
      new THREE.Vector2(0.058, 0.46),
      new THREE.Vector2(0.072, 0.62),
      new THREE.Vector2(0.19, 0.66),
      new THREE.Vector2(0.19, 0.685),
    ],
    24,
  );
  const tableTopGeo = new THREE.CylinderGeometry(0.68, 0.66, 0.042, 40);
  const tableEdgeRimGeo = new THREE.TorusGeometry(0.678, 0.012, 8, 48);
  const runnerTopGeo = new THREE.BoxGeometry(0.38, 0.008, 1.34);
  const runnerDropGeo = new THREE.BoxGeometry(0.38, 0.26, 0.012);
  disposables.push(
    footPlinthGeo,
    footCenterGeo,
    pedColumnGeo,
    tableTopGeo,
    tableEdgeRimGeo,
    runnerTopGeo,
    runnerDropGeo,
  );

  const footA = new THREE.Mesh(footPlinthGeo, walnutMat);
  footA.position.y = 0.0225;
  footA.castShadow = !isSoftwareGl;
  const footB = new THREE.Mesh(footPlinthGeo, walnutMat);
  footB.position.y = 0.0225;
  footB.rotation.y = Math.PI / 2;
  footB.castShadow = !isSoftwareGl;
  const footCenter = new THREE.Mesh(footCenterGeo, walnutMat);
  footCenter.position.y = 0.04;
  const pedColumn = new THREE.Mesh(pedColumnGeo, walnutMat);
  pedColumn.position.y = 0.02;
  pedColumn.castShadow = !isSoftwareGl;
  const tableTop = new THREE.Mesh(tableTopGeo, walnutMat);
  tableTop.position.y = 0.7;
  tableTop.castShadow = !isSoftwareGl;
  tableTop.receiveShadow = true;
  const tableEdgeRim = new THREE.Mesh(tableEdgeRimGeo, brassMat);
  tableEdgeRim.rotation.x = Math.PI / 2;
  tableEdgeRim.position.y = 0.702;

  const runnerTop = new THREE.Mesh(runnerTopGeo, linenRunnerMat);
  runnerTop.position.y = 0.724;
  runnerTop.receiveShadow = true;
  const runnerDropF = new THREE.Mesh(runnerDropGeo, linenRunnerMat);
  runnerDropF.position.set(0, 0.59, 0.676);
  runnerDropF.rotation.x = -0.04;
  const runnerDropB = new THREE.Mesh(runnerDropGeo, linenRunnerMat);
  runnerDropB.position.set(0, 0.59, -0.676);
  runnerDropB.rotation.x = 0.04;

  bistroTable.add(
    footA,
    footB,
    footCenter,
    pedColumn,
    tableTop,
    tableEdgeRim,
    runnerTop,
    runnerDropF,
    runnerDropB,
  );
  bistroGroup.add(bistroTable);

  // Two Cushioned Wooden Armchairs facing each other across the table
  const createArmchair = (pillowRightTilt: number): THREE.Group => {
    const chair = new THREE.Group();
    const legGeo = new THREE.CylinderGeometry(0.026, 0.018, 0.36, 10);
    const ferruleGeo = new THREE.CylinderGeometry(0.02, 0.019, 0.04, 10);
    const frameGeo = new THREE.BoxGeometry(0.56, 0.06, 0.52);
    const seatCushionGeo = new THREE.BoxGeometry(0.51, 0.085, 0.48);
    const backPostGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.48, 10);
    const backTopRailGeo = new THREE.BoxGeometry(0.56, 0.065, 0.045);
    const backCushionGeo = new THREE.BoxGeometry(0.49, 0.38, 0.08);
    const armRestGeo = new THREE.BoxGeometry(0.055, 0.045, 0.46);
    const armSupportGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.22, 10);
    const pillowGeo = new THREE.BoxGeometry(0.28, 0.22, 0.075);
    disposables.push(
      legGeo,
      ferruleGeo,
      frameGeo,
      seatCushionGeo,
      backPostGeo,
      backTopRailGeo,
      backCushionGeo,
      armRestGeo,
      armSupportGeo,
      pillowGeo,
    );

    const legCoords: Array<[number, number]> = [
      [-0.24, -0.21],
      [0.24, -0.21],
      [-0.24, 0.21],
      [0.24, 0.21],
    ];
    for (const [lx, lz] of legCoords) {
      const leg = new THREE.Mesh(legGeo, walnutMat);
      leg.position.set(lx, 0.18, lz);
      leg.castShadow = !isSoftwareGl;
      const ferrule = new THREE.Mesh(ferruleGeo, brassMat);
      ferrule.position.set(lx, 0.02, lz);
      chair.add(leg, ferrule);
    }

    const baseFrame = new THREE.Mesh(frameGeo, walnutMat);
    baseFrame.position.y = 0.36;
    baseFrame.castShadow = !isSoftwareGl;
    const seatCushion = new THREE.Mesh(seatCushionGeo, boucleMat);
    seatCushion.position.set(0, 0.415, 0.01); // Top sits cleanly at y = 0.4575
    seatCushion.castShadow = !isSoftwareGl;
    seatCushion.receiveShadow = true;

    const backPostL = new THREE.Mesh(backPostGeo, walnutMat);
    backPostL.position.set(-0.24, 0.62, -0.24);
    backPostL.rotation.x = -0.14;
    const backPostR = new THREE.Mesh(backPostGeo, walnutMat);
    backPostR.position.set(0.24, 0.62, -0.24);
    backPostR.rotation.x = -0.14;
    const backTopRail = new THREE.Mesh(backTopRailGeo, walnutMat);
    backTopRail.position.set(0, 0.85, -0.27);
    const backCushion = new THREE.Mesh(backCushionGeo, boucleMat);
    backCushion.position.set(0, 0.64, -0.21);
    backCushion.rotation.x = -0.12;
    backCushion.castShadow = !isSoftwareGl;

    const pillow = new THREE.Mesh(pillowGeo, pillowRoseMat);
    pillow.position.set(0, 0.58, -0.145);
    pillow.rotation.set(-0.22, 0, pillowRightTilt);

    for (const ax of [-0.265, 0.265]) {
      const armRest = new THREE.Mesh(armRestGeo, walnutMat);
      armRest.position.set(ax, 0.61, -0.01);
      armRest.castShadow = !isSoftwareGl;
      const armFrontSup = new THREE.Mesh(armSupportGeo, walnutMat);
      armFrontSup.position.set(ax, 0.49, 0.19);
      chair.add(armRest, armFrontSup);
    }

    chair.add(baseFrame, seatCushion, backPostL, backPostR, backTopRail, backCushion, pillow);
    return chair;
  };

  const boyChair = createArmchair(0.08);
  boyChair.position.set(
    BISTRO_SEATS.boy.x - BISTRO_SEATS.center.x,
    0,
    BISTRO_SEATS.boy.z - BISTRO_SEATS.center.z,
  );
  boyChair.rotation.y = BISTRO_SEATS.boy.yaw;

  const girlChair = createArmchair(-0.08);
  girlChair.position.set(
    BISTRO_SEATS.girl.x - BISTRO_SEATS.center.x,
    0,
    BISTRO_SEATS.girl.z - BISTRO_SEATS.center.z,
  );
  girlChair.rotation.y = BISTRO_SEATS.girl.yaw;
  bistroGroup.add(boyChair, girlChair);

  // Shared Rose Vase & Scattered Petals on Bistro Table
  const vaseGroup = new THREE.Group();
  vaseGroup.position.set(0, 0.726, -0.04);
  const vaseGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.044, 0),
      new THREE.Vector2(0.056, 0.055),
      new THREE.Vector2(0.036, 0.125),
      new THREE.Vector2(0.044, 0.165),
    ],
    20,
  );
  const roseHeadGeo = new THREE.SphereGeometry(0.03, 12, 10);
  const roseLeafGeo = new THREE.SphereGeometry(0.026, 8, 6);
  roseLeafGeo.scale(1.4, 0.25, 0.8);
  const roseStemGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.18, 6);
  disposables.push(vaseGeo, roseHeadGeo, roseLeafGeo, roseStemGeo);

  const vaseMesh = new THREE.Mesh(vaseGeo, glassVaseMat);
  vaseGroup.add(vaseMesh);
  const roseSpecs: Array<[number, number, number, boolean]> = [
    [0, 0.225, 0, true],
    [-0.036, 0.205, 0.024, false],
    [0.038, 0.21, -0.02, true],
    [-0.018, 0.195, -0.034, false],
  ];
  for (const [rx, ry, rz, isCrimson] of roseSpecs) {
    const rStem = new THREE.Mesh(roseStemGeo, leafMat);
    rStem.position.set(rx * 0.5, 0.12, rz * 0.5);
    rStem.rotation.set(rz * 2.2, 0, -rx * 2.2);
    const rHead = new THREE.Mesh(roseHeadGeo, isCrimson ? rosePetalMat : blushRoseMat);
    rHead.position.set(rx, ry, rz);
    const rLeaf = new THREE.Mesh(roseLeafGeo, leafMat);
    rLeaf.position.set(rx * 1.35, ry - 0.035, rz * 1.35);
    rLeaf.rotation.z = rx * 3;
    vaseGroup.add(rStem, rHead, rLeaf);
  }
  bistroGroup.add(vaseGroup);

  // Scattered rose petals across the linen runner
  const scatteredPetalGeo = new THREE.CircleGeometry(0.018, 8);
  scatteredPetalGeo.scale(1.3, 0.85, 1);
  disposables.push(scatteredPetalGeo);
  const petalCoords: Array<[number, number, number]> = [
    [-0.14, 0.22, 0.4],
    [0.16, 0.18, 1.1],
    [-0.1, -0.26, 2.2],
    [0.12, -0.22, 0.8],
    [-0.24, 0.05, 1.7],
    [0.26, -0.06, 2.6],
    [0.04, 0.34, 0.2],
    [-0.06, -0.36, 1.9],
  ];
  for (const [px, pz, prot] of petalCoords) {
    const petal = new THREE.Mesh(scatteredPetalGeo, px > 0 ? rosePetalMat : blushRoseMat);
    petal.rotation.set(-Math.PI / 2, 0, prot);
    petal.position.set(px, 0.729, pz);
    bistroGroup.add(petal);
  }

  // Dynamic Mode Group A: Tea Time (Porcelain Teapot, Saucers, Two-Tier Pastry Stand, Rising Steam)
  const teaGroup = new THREE.Group();
  const teapot = new THREE.Group();
  teapot.position.set(0.08, 0.728, 0.18);
  const teapotBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.052, 0),
      new THREE.Vector2(0.082, 0.055),
      new THREE.Vector2(0.072, 0.11),
      new THREE.Vector2(0.044, 0.13),
      new THREE.Vector2(0.048, 0.145),
      new THREE.Vector2(0.001, 0.155),
    ],
    22,
  );
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.068, 0.05, 0),
    new THREE.Vector3(0.11, 0.08, 0),
    new THREE.Vector3(0.125, 0.125, 0),
  ]);
  const spoutGeo = new THREE.TubeGeometry(spoutCurve, 12, 0.012, 10, false);
  const tpHandleGeo = new THREE.TorusGeometry(0.036, 0.009, 8, 16, Math.PI * 1.25);
  const tpKnobGeo = new THREE.SphereGeometry(0.013, 10, 8);
  disposables.push(teapotBodyGeo, spoutGeo, tpHandleGeo, tpKnobGeo);

  const tpBody = new THREE.Mesh(teapotBodyGeo, porcelainTableMat);
  const tpSpout = new THREE.Mesh(spoutGeo, porcelainTableMat);
  const tpHandle = new THREE.Mesh(tpHandleGeo, porcelainTableMat);
  tpHandle.position.set(-0.072, 0.082, 0);
  tpHandle.rotation.z = Math.PI * 0.42;
  const tpKnob = new THREE.Mesh(tpKnobGeo, goldRimMatFallback(brassMat));
  tpKnob.position.y = 0.16;
  teapot.add(tpBody, tpSpout, tpHandle, tpKnob);
  teaGroup.add(teapot);

  function goldRimMatFallback(mat: THREE.Material): THREE.Material {
    return mat;
  }

  // Two porcelain saucers on table in front of both chairs
  const saucerGeo = new THREE.CylinderGeometry(0.072, 0.048, 0.012, 20);
  disposables.push(saucerGeo);
  for (const sx of [-0.36, 0.36]) {
    const saucer = new THREE.Mesh(saucerGeo, porcelainTableMat);
    saucer.position.set(sx, 0.732, 0.04);
    teaGroup.add(saucer);
  }

  // Two-tier pastry/dessert stand with tiny macarons
  const pastryStand = new THREE.Group();
  pastryStand.position.set(-0.18, 0.728, -0.14);
  const tierPoleGeo = new THREE.CylinderGeometry(0.009, 0.014, 0.24, 12);
  const tierBotGeo = new THREE.CylinderGeometry(0.125, 0.115, 0.014, 24);
  const tierTopGeo = new THREE.CylinderGeometry(0.09, 0.082, 0.014, 24);
  const pastryGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.022, 12);
  disposables.push(tierPoleGeo, tierBotGeo, tierTopGeo, pastryGeo);
  const tPole = new THREE.Mesh(tierPoleGeo, brassMat);
  tPole.position.y = 0.12;
  const tBot = new THREE.Mesh(tierBotGeo, porcelainTableMat);
  tBot.position.y = 0.055;
  const tTop = new THREE.Mesh(tierTopGeo, porcelainTableMat);
  tTop.position.y = 0.165;
  pastryStand.add(tPole, tBot, tTop);
  const pastryColors = [blushRoseMat, pillowRoseMat, candleWaxMat, rosePetalMat];
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.3;
    const mac = new THREE.Mesh(pastryGeo, pastryColors[i % pastryColors.length]);
    mac.position.set(Math.cos(ang) * 0.07, 0.072, Math.sin(ang) * 0.07);
    pastryStand.add(mac);
  }
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const mac = new THREE.Mesh(pastryGeo, pastryColors[(i + 1) % pastryColors.length]);
    mac.position.set(Math.cos(ang) * 0.045, 0.182, Math.sin(ang) * 0.045);
    pastryStand.add(mac);
  }
  teaGroup.add(pastryStand);

  // Rising steam particles for Tea Time
  const steamCount = 28;
  const steamPositions = new Float32Array(steamCount * 3);
  const steamSeeds = new Float32Array(steamCount);
  const steamTex = createPetalSpriteTexture();
  for (let i = 0; i < steamCount; i++) {
    const originX = i < 12 ? 0.2 : i < 20 ? -0.52 : 0.52;
    const originZ = i < 12 ? 0.18 : 0.0;
    steamPositions[i * 3] = originX + (Math.random() - 0.5) * 0.06;
    steamPositions[i * 3 + 1] = 0.88 + Math.random() * 0.42;
    steamPositions[i * 3 + 2] = originZ + (Math.random() - 0.5) * 0.06;
    steamSeeds[i] = Math.random() * Math.PI * 2;
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
  const steamMat = new THREE.PointsMaterial({
    map: steamTex,
    color: 0xffffff,
    size: 0.09,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const teaSteamPoints = new THREE.Points(steamGeo, steamMat);
  teaSteamPoints.frustumCulled = false;
  teaGroup.add(teaSteamPoints);
  teaGroup.visible = false;
  disposables.push(steamGeo, steamTex, steamMat);
  bistroGroup.add(teaGroup);

  // Dynamic Mode Group B: Candlelight Dinner (Glass Pillar Candles, Plates, Silverware, Corner Floor Candles, Sparkles)
  const dinnerGroup = new THREE.Group();
  const dinnerFlames: THREE.Object3D[] = [];
  const hurricaneGlassGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.16, 16, 1, true);
  const tableCandleWaxGeo = new THREE.CylinderGeometry(0.032, 0.034, 0.11, 14);
  const tableFlameGeo = new THREE.ConeGeometry(0.013, 0.04, 8);
  const tableHaloGeo = new THREE.SphereGeometry(0.048, 10, 8);
  const plateGeo = new THREE.CylinderGeometry(0.135, 0.105, 0.014, 24);
  const plateRimGeo = new THREE.TorusGeometry(0.128, 0.004, 6, 24);
  const napkinGeo = new THREE.BoxGeometry(0.07, 0.014, 0.11);
  const cutleryGeo = new THREE.BoxGeometry(0.01, 0.005, 0.14);
  disposables.push(
    hurricaneGlassGeo,
    tableCandleWaxGeo,
    tableFlameGeo,
    tableHaloGeo,
    plateGeo,
    plateRimGeo,
    napkinGeo,
    cutleryGeo,
  );

  for (const [cx, cz] of [
    [-0.17, -0.14],
    [0.17, -0.14],
    [0.0, 0.2],
  ] as Array<[number, number]>) {
    const wax = new THREE.Mesh(tableCandleWaxGeo, candleWaxMat);
    wax.position.set(cx, 0.785, cz);
    const glassShade = new THREE.Mesh(hurricaneGlassGeo, glassVaseMat);
    glassShade.position.set(cx, 0.808, cz);
    const flame = new THREE.Mesh(tableFlameGeo, candleFlameMat);
    flame.position.set(cx, 0.86, cz);
    const halo = new THREE.Mesh(tableHaloGeo, candleHaloMat);
    halo.position.copy(flame.position);
    dinnerGroup.add(wax, glassShade, flame, halo);
    dinnerFlames.push(flame, halo);
  }

  for (const px of [-0.38, 0.38]) {
    const plate = new THREE.Mesh(plateGeo, porcelainTableMat);
    plate.position.set(px, 0.734, 0.02);
    const pRim = new THREE.Mesh(plateRimGeo, brassMat);
    pRim.rotation.x = Math.PI / 2;
    pRim.position.set(px, 0.742, 0.02);
    const napkin = new THREE.Mesh(napkinGeo, linenRunnerMat);
    napkin.position.set(px, 0.746, 0.02);
    const knife = new THREE.Mesh(cutleryGeo, brassMat);
    knife.position.set(px + (px < 0 ? 0.04 : -0.04), 0.73, 0.19);
    knife.rotation.y = px < 0 ? -0.35 : 0.35;
    dinnerGroup.add(plate, pRim, napkin, knife);
  }

  // Floor candle pillar clusters framing the lounge corners during Candlelight Dinner
  for (const [fx, fz] of [
    [-1.62, 0.65],
    [1.62, 0.65],
    [-1.55, -0.78],
    [1.55, -0.78],
  ] as Array<[number, number]>) {
    const cluster = createCandlePillarCluster(brassMat, candleWaxMat, candleFlameMat, candleHaloMat);
    cluster.group.position.set(fx, 0, fz);
    dinnerGroup.add(cluster.group);
    dinnerFlames.push(...cluster.flames);
  }

  // Warm golden floating sparkles around the candlelit table
  const sparkleCount = 44;
  const sparklePositions = new Float32Array(sparkleCount * 3);
  const sparkleSeeds = new Float32Array(sparkleCount);
  for (let i = 0; i < sparkleCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.25 + Math.random() * 1.45;
    sparklePositions[i * 3] = Math.cos(ang) * rad;
    sparklePositions[i * 3 + 1] = 0.55 + Math.random() * 1.45;
    sparklePositions[i * 3 + 2] = Math.sin(ang) * rad;
    sparkleSeeds[i] = Math.random() * Math.PI * 2;
  }
  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
  const sparkleMat = new THREE.PointsMaterial({
    color: 0xffd27d,
    size: 0.085,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const loungeSparklePoints = new THREE.Points(sparkleGeo, sparkleMat);
  loungeSparklePoints.frustumCulled = false;
  dinnerGroup.add(loungeSparklePoints);
  disposables.push(sparkleGeo, sparkleMat);

  const bistroCandleLight = new THREE.PointLight(0xffbe55, 0, 9.5, 1.5);
  bistroCandleLight.position.set(0, 1.18, 0);
  dinnerGroup.add(bistroCandleLight);

  dinnerGroup.visible = false;
  bistroGroup.add(dinnerGroup);

  root.add(bistroGroup);

  // Overhead Graceful Catenary Warm Fairy / Café String Lights across the upper gallery wall behind them
  const stringLightsGroup = new THREE.Group();
  const stringBulbGeo = new THREE.SphereGeometry(0.036, 10, 8);
  const stringCapGeo = new THREE.CylinderGeometry(0.014, 0.018, 0.032, 8);
  const stringHaloGeo = new THREE.SphereGeometry(0.085, 8, 6);
  disposables.push(stringBulbGeo, stringCapGeo, stringHaloGeo);

  const swagSpans: Array<{ x0: number; x1: number; yEnd: number; dip: number; z: number; bulbs: number }> = [
    { x0: -6.9, x1: -2.25, yEnd: 5.02, dip: 0.48, z: 3.84, bulbs: 9 },
    { x0: -2.18, x1: 2.18, yEnd: 5.02, dip: 0.42, z: 3.84, bulbs: 10 },
    { x0: 2.25, x1: 6.9, yEnd: 5.02, dip: 0.48, z: 3.84, bulbs: 9 },
  ];
  for (const span of swagSpans) {
    const pts: THREE.Vector3[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = THREE.MathUtils.lerp(span.x0, span.x1, t);
      const y = span.yEnd - Math.sin(t * Math.PI) * span.dip;
      pts.push(new THREE.Vector3(x, y, span.z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const wireGeo = new THREE.TubeGeometry(curve, 24, 0.008, 6, false);
    disposables.push(wireGeo);
    const wire = new THREE.Mesh(wireGeo, darkBronzeMat);
    stringLightsGroup.add(wire);

    for (let b = 1; b <= span.bulbs; b++) {
      const bt = b / (span.bulbs + 1);
      const pos = curve.getPointAt(bt);
      const cap = new THREE.Mesh(stringCapGeo, darkBronzeMat);
      cap.position.set(pos.x, pos.y - 0.016, pos.z);
      const bulb = new THREE.Mesh(stringBulbGeo, fairyBulbMat);
      bulb.position.set(pos.x, pos.y - 0.052, pos.z);
      const halo = new THREE.Mesh(stringHaloGeo, fairyHaloMat);
      halo.position.copy(bulb.position);
      stringLightsGroup.add(cap, bulb, halo);
    }
  }
  root.add(stringLightsGroup);

  // Inner corridor museum benches along the central axis
  const bench1 = createBench(oakMat, boucleMat, brassMat);
  bench1.position.set(0, 0, -9.0);
  const bench2 = createBench(oakMat, boucleMat, brassMat);
  bench2.position.set(0, 0, -17.0);
  root.add(bench1, bench2);

  // 4h. Glowing Floor Candle Pillars (active during Midnight Gold theme, placed flush against pedestal & benches)
  const candleGroup = new THREE.Group();
  const candleFlames: THREE.Object3D[] = [];
  const candlePositions: Array<[number, number, number]> = [
    [-1.72, 0, 4.02],
    [1.72, 0, 4.02],
    [-6.25, 0, 3.88],
    [6.25, 0, 3.88],
    [-1.25, 0, -9.0],
    [1.25, 0, -9.0],
    [-1.25, 0, -17.0],
    [1.25, 0, -17.0],
  ];
  for (const [cx, cy, cz] of candlePositions) {
    const cluster = createCandlePillarCluster(brassMat, candleWaxMat, candleFlameMat, candleHaloMat);
    cluster.group.position.set(cx, cy, cz);
    candleGroup.add(cluster.group);
    candleFlames.push(...cluster.flames);
  }
  candleGroup.visible = false;
  root.add(candleGroup);

  // 5. 10 Framed Artworks (Hero on Matte-Black Wall, 4 Flanking on Front White Wings, 5 along Corridor Walls)
  const textureLoader = new THREE.TextureLoader();

  const applyFallbackGradient = (artwork: ArtworkItem, targetMat: THREE.MeshStandardMaterial) => {
    const gradTex = createSmoothGradientArtworkTexture(
      artwork.title,
      artwork.subtitle,
      artwork.fallbackColors || ['#f6e7e4', '#d8a69d'],
      artwork.aspect,
      maxAnisotropy,
    );
    disposables.push(gradTex);
    const old = targetMat.map;
    targetMat.map = gradTex;
    targetMat.needsUpdate = true;
    if (old && old !== gradTex) old.dispose();
  };

  const loadTextureForArtwork = (
    artwork: ArtworkItem,
    targetMat: THREE.MeshStandardMaterial,
    artMesh?: THREE.Mesh,
  ) => {
    const primaryUrl = artwork.imageUrl || artwork.demoUrl;
    if (artMesh && primaryUrl && artMesh.userData.loadedUrl === primaryUrl) {
      return;
    }
    if (!targetMat.map) {
      applyFallbackGradient(artwork, targetMat);
    }
    if (primaryUrl) {
      if (artMesh) artMesh.userData.loadedUrl = primaryUrl;
      textureLoader.load(
        primaryUrl,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAnisotropy;
          const old = targetMat.map;
          targetMat.map = tex;
          targetMat.needsUpdate = true;
          if (old && old !== tex) old.dispose();
        },
        undefined,
        () => {
          if (artwork.demoUrl && artwork.demoUrl !== primaryUrl) {
            textureLoader.load(
              artwork.demoUrl,
              (tex) => {
                tex.colorSpace = THREE.SRGBColorSpace;
                tex.anisotropy = maxAnisotropy;
                const old = targetMat.map;
                targetMat.map = tex;
                targetMat.needsUpdate = true;
                if (old && old !== tex) old.dispose();
              },
              undefined,
              () => applyFallbackGradient(artwork, targetMat),
            );
          } else {
            applyFallbackGradient(artwork, targetMat);
          }
        },
      );
    } else if (artwork.proceduralKind) {
      const procTex = createProceduralArtworkTexture(artwork.proceduralKind, maxAnisotropy);
      disposables.push(procTex);
      targetMat.map = procTex;
      targetMat.needsUpdate = true;
    }
  };

  for (const item of artworks) {
    const isLeft = item.wallSide === 'left';
    const isPortrait = item.aspect === 'portrait';
    const placement = item.placement || 'corridor';

    const artW =
      placement === 'front_hero'
        ? isPortrait
          ? 1.44
          : 2.28
        : placement === 'front_wing'
          ? isPortrait
            ? 0.94
            : 1.14
          : isPortrait
            ? 1.55
            : 2.15;
    const artH =
      placement === 'front_hero'
        ? isPortrait
          ? 1.8
          : 1.54
        : placement === 'front_wing'
          ? isPortrait
            ? 1.24
            : 0.86
          : isPortrait
            ? 2.05
            : 1.62;

    const frameGroup = new THREE.Group();
    if (placement === 'front_hero') {
      frameGroup.position.set(item.xPos ?? 0, item.yPos ?? 3.46, item.zPos ?? 3.63);
      frameGroup.rotation.y = 0;
    } else if (placement === 'front_wing') {
      frameGroup.position.set(item.xPos ?? (isLeft ? -5.8 : 5.8), item.yPos ?? 2.52, item.zPos ?? 3.6);
      frameGroup.rotation.y = 0;
    } else {
      frameGroup.position.set(isLeft ? -7.56 : 7.56, 2.22, item.zPos);
      frameGroup.rotation.y = isLeft ? Math.PI / 2 : -Math.PI / 2;
    }

    // Soft wall drop-shadow quad right behind the frame
    const dropShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(artW + 0.62, artH + 0.62),
      frameShadowMat,
    );
    dropShadow.position.set(0.03, -0.04, -0.004);
    frameGroup.add(dropShadow);

    // Backing shadow board
    const borderPad = placement === 'front_wing' ? 0.24 : 0.34;
    const backBoard = new THREE.Mesh(
      new THREE.BoxGeometry(artW + borderPad, artH + borderPad, 0.06),
      darkBronzeMat,
    );
    backBoard.position.z = 0.02;
    backBoard.castShadow = !isSoftwareGl;
    frameGroup.add(backBoard);

    // 4-piece brushed brass/gold molding frame
    const frameThick = placement === 'front_wing' ? 0.06 : 0.075;
    const frameDepth = 0.095;
    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(artW + borderPad, frameThick, frameDepth),
      brassMat,
    );
    topBar.position.set(0, (artH + borderPad - frameThick) / 2, 0.045);

    const botBar = new THREE.Mesh(
      new THREE.BoxGeometry(artW + borderPad, frameThick, frameDepth),
      brassMat,
    );
    botBar.position.set(0, -(artH + borderPad - frameThick) / 2, 0.045);

    const leftBar = new THREE.Mesh(
      new THREE.BoxGeometry(frameThick, artH + borderPad, frameDepth),
      brassMat,
    );
    leftBar.position.set(-(artW + borderPad - frameThick) / 2, 0, 0.045);

    const rightBar = new THREE.Mesh(
      new THREE.BoxGeometry(frameThick, artH + borderPad, frameDepth),
      brassMat,
    );
    rightBar.position.set((artW + borderPad - frameThick) / 2, 0, 0.045);
    frameGroup.add(topBar, botBar, leftBar, rightBar);

    // Linen mat board
    const matPad = placement === 'front_wing' ? 0.12 : 0.18;
    const matBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(artW + matPad, artH + matPad),
      boucleMat,
    );
    matBoard.position.z = 0.056;
    frameGroup.add(matBoard);

    // Artwork Canvas
    const artMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.02,
    });
    disposables.push(artMat);
    const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), artMat);
    artMesh.position.z = 0.064;
    loadTextureForArtwork(item, artMat, artMesh);
    frameGroup.add(artMesh);

    // Brass Picture Light Fixture + warm spotlight wash & glowing bulb strip above frame
    const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.34), brassMat);
    lampArm.position.set(0, artH / 2 + borderPad * 0.85, 0.17);
    const hoodLen = placement === 'front_wing' ? 0.56 : 0.76;
    const lampHood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, hoodLen, 12),
      brassMat,
    );
    lampHood.rotation.z = Math.PI / 2;
    lampHood.position.set(0, artH / 2 + borderPad * 0.8, 0.34);
    const lampBulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, hoodLen * 0.86, 8),
      pictureBulbMat,
    );
    lampBulb.rotation.z = Math.PI / 2;
    lampBulb.position.set(0, artH / 2 + borderPad * 0.77, 0.33);
    frameGroup.add(lampArm, lampHood, lampBulb);

    if (placement === 'corridor') {
      const corridorWash = new THREE.Mesh(
        new THREE.PlaneGeometry(artW + 0.9, artH + 1.35),
        wallWashMat,
      );
      corridorWash.position.set(0, 0.32, 0.002);
      frameGroup.add(corridorWash);
    }

    // Floating high-DPI readable caption plaque directly underneath each photo
    // (For front_hero, keep the Dedication Plaque below it uncluttered; show caption placard on front_wing & corridor!)
    const styleKey = `${activePlaqueStyle.fontStyle}__${activePlaqueStyle.textColor}__${activePlaqueStyle.bgMode}`;
    const placardTex = createPlacardTexture(
      item.title,
      item.caption,
      maxAnisotropy,
      activePlaqueStyle,
    );
    disposables.push(placardTex);
    const placardMat = new THREE.MeshStandardMaterial({
      map: placardTex,
      emissiveMap: placardTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.1,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.1,
    });
    disposables.push(placardMat);
    const placardW = placement === 'front_wing' ? 1.08 : 1.44;
    const placardH = placement === 'front_wing' ? 0.5 : 0.66;
    const placardMesh = new THREE.Mesh(new THREE.PlaneGeometry(placardW, placardH), placardMat);
    placardMesh.position.set(
      0,
      placement === 'front_hero'
        ? -artH / 2 - 0.32
        : -artH / 2 - (placement === 'front_wing' ? 0.44 : 0.57),
      0.045,
    );
    placardMesh.visible = placement !== 'front_hero';
    placardMesh.userData.placardKey = `${item.title}__${item.caption}__${styleKey}`;
    frameGroup.add(placardMesh);

    // Raycast Hit Mesh
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(artW + 0.4, artH + 0.4, 0.25), hitMat);
    hitMesh.position.z = 0.06;
    hitMesh.userData = { kind: 'artwork', artworkId: item.id };
    frameGroup.add(hitMesh);
    clickableMeshes.push(hitMesh);
    disposables.push(hitMat);

    const viewPoint =
      placement === 'front_hero'
        ? new THREE.Vector3(0, 2.55, 7.35)
        : placement === 'front_wing'
          ? new THREE.Vector3(frameGroup.position.x, 2.05, 6.25)
          : new THREE.Vector3(isLeft ? -4.3 : 4.3, 1.75, item.zPos);
    const lookTarget =
      placement === 'front_hero' || placement === 'front_wing'
        ? new THREE.Vector3(frameGroup.position.x, frameGroup.position.y - 0.08, frameGroup.position.z)
        : new THREE.Vector3(isLeft ? -7.5 : 7.5, 2.15, item.zPos);

    artworkHandles.set(item.id, {
      artworkId: item.id,
      group: frameGroup,
      artMesh,
      placardMesh,
      hitMesh,
      viewPoint,
      lookTarget,
    });

    root.add(frameGroup);
  }

  // 6. Grand Finale Pavilion & Proposal Presentation Screen (z = -24.5)
  const finaleGroup = new THREE.Group();
  finaleGroup.position.set(0, 0, -24.4);

  // Raised travertine dais
  const daisStep1 = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.14, 4.4), stoneMat);
  daisStep1.position.y = 0.07;
  daisStep1.receiveShadow = true;
  const daisStep2 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 3.6), stoneMat);
  daisStep2.position.y = 0.21;
  daisStep2.receiveShadow = true;
  finaleGroup.add(daisStep1, daisStep2);

  // Flanking floral planters on the dais
  const fPlanterL = createBotanicalPlanter(stoneMat, soilMat, stemMat, leafMat, blossomMat);
  fPlanterL.position.set(-3.1, 0.28, 0.4);
  const fPlanterR = createBotanicalPlanter(stoneMat, soilMat, stemMat, leafMat, blossomMat);
  fPlanterR.position.set(3.1, 0.28, 0.4);
  finaleGroup.add(fPlanterL, fPlanterR);

  // Architectural screen surround (4.6m x 2.9m)
  const screenW = 4.48;
  const screenH = 2.8;
  const screenBackdrop = new THREE.Mesh(
    new THREE.BoxGeometry(screenW + 0.44, screenH + 0.44, 0.22),
    darkBronzeMat,
  );
  screenBackdrop.position.set(0, 2.25, -0.35);
  screenBackdrop.castShadow = !isSoftwareGl;
  finaleGroup.add(screenBackdrop);

  // Brass outer frame
  const sFrameTop = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.48, 0.09, 0.26), brassMat);
  sFrameTop.position.set(0, 2.25 + screenH / 2 + 0.2, -0.33);
  const sFrameBot = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.48, 0.09, 0.26), brassMat);
  sFrameBot.position.set(0, 2.25 - screenH / 2 - 0.2, -0.33);
  finaleGroup.add(sFrameTop, sFrameBot);

  const proposalScreenCanvas = new ProposalScreenCanvas(maxAnisotropy);
  if (initialConfig) {
    proposalScreenCanvas.setCustomContent(
      initialConfig.proposalQuestion,
      initialConfig.herName,
      initialConfig.myName,
    );
  }
  disposables.push(proposalScreenCanvas);
  const screenMat = new THREE.MeshStandardMaterial({
    map: proposalScreenCanvas.texture,
    emissiveMap: proposalScreenCanvas.texture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.24,
    roughness: 0.25,
    metalness: 0.05,
  });
  disposables.push(screenMat);

  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
  screenMesh.position.set(0, 2.25, -0.22);
  finaleGroup.add(screenMesh);

  const proposalHitMat = new THREE.MeshBasicMaterial({ visible: false });
  const proposalScreenHitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(screenW + 0.5, screenH + 0.5, 0.4),
    proposalHitMat,
  );
  proposalScreenHitMesh.position.set(0, 2.25, -0.2);
  proposalScreenHitMesh.userData = { kind: 'proposal_screen' };
  finaleGroup.add(proposalScreenHitMesh);
  clickableMeshes.push(proposalScreenHitMesh);
  disposables.push(proposalHitMat);

  root.add(finaleGroup);

  // 7. Ambient Floating Particles (Sunlit Gold Dust / Midnight Fireflies) + Sunset Rose Petals
  const dustCount = 170;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 13.5;
    dustPositions[i * 3 + 1] = 0.4 + Math.random() * 5.0;
    dustPositions[i * 3 + 2] = 12 - Math.random() * 36;
    dustSeeds[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xffe8c2,
    size: 0.06,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  root.add(dustPoints);
  disposables.push(dustGeo, dustMat);

  // Drifting soft pink rose-petal particles (active during Sunset Rose theme)
  const petalCount = 110;
  const petalPositions = new Float32Array(petalCount * 3);
  const petalSeeds = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i++) {
    petalPositions[i * 3] = (Math.random() - 0.5) * 13.2;
    petalPositions[i * 3 + 1] = 0.5 + Math.random() * 5.2;
    petalPositions[i * 3 + 2] = 12 - Math.random() * 36;
    petalSeeds[i] = Math.random() * Math.PI * 2;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPositions, 3));
  const petalTex = createPetalSpriteTexture();
  const petalDustMat = new THREE.PointsMaterial({
    map: petalTex,
    color: 0xffb6c8,
    size: 0.22,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const rosePetalPoints = new THREE.Points(petalGeo, petalDustMat);
  rosePetalPoints.frustumCulled = false;
  rosePetalPoints.visible = false;
  root.add(rosePetalPoints);
  disposables.push(petalGeo, petalTex, petalDustMat);

  let activeTheme: MuseumTheme = 'sunlit';
  let activeLoungeMode: LoungeMode = 'default';
  const themeLightingBase = {
    hemi: 1.05,
    sun: 1.75,
    rim: 0.55,
    skylightEmissive: 0.45,
    hero: 6.2,
    wing: 7.2,
    candleFront: 0,
    candleCorridor: 0,
  };

  const syncLoungeAtmosphere = () => {
    const isDinner = activeLoungeMode === 'dinner';
    const isTea = activeLoungeMode === 'tea';

    teaGroup.visible = isTea;
    dinnerGroup.visible = isDinner;

    const dimScale = isDinner ? (activeTheme === 'midnight' ? 0.72 : 0.46) : 1.0;
    hemiLight.intensity = themeLightingBase.hemi * dimScale;
    sunKey.intensity = themeLightingBase.sun * (isDinner ? 0.36 : 1.0);
    rimLight.intensity = themeLightingBase.rim * dimScale;
    skylightGlassMat.emissiveIntensity = themeLightingBase.skylightEmissive * dimScale;
    heroLight.intensity = themeLightingBase.hero * (isDinner ? 0.85 : 1.0);
    leftWingLight.intensity = themeLightingBase.wing * (isDinner ? 0.75 : 1.0);
    rightWingLight.intensity = themeLightingBase.wing * (isDinner ? 0.75 : 1.0);

    bistroCandleLight.intensity = isDinner ? 3.8 : 0;
    candleLightFront.intensity = isDinner
      ? Math.max(themeLightingBase.candleFront, 2.2)
      : themeLightingBase.candleFront;
    candleLightCorridor.intensity = themeLightingBase.candleCorridor;

    fairyBulbMat.emissiveIntensity = isDinner || activeTheme === 'midnight' ? 2.25 : 1.35;
    fairyHaloMat.opacity = isDinner || activeTheme === 'midnight' ? 0.36 : 0.22;
  };

  const setLoungeMode = (mode: LoungeMode) => {
    activeLoungeMode = mode;
    syncLoungeAtmosphere();
  };

  const applyTheme = (theme: MuseumTheme) => {
    activeTheme = theme;
    if (theme === 'midnight') {
      horizonColor.set('#0c0e16');
      scene.background = horizonColor;
      scene.fog = new THREE.FogExp2(horizonColor.getHex(), 0.015);

      hemiLight.color.setHex(0x2b3860);
      hemiLight.groundColor.setHex(0x121118);
      themeLightingBase.hemi = 0.62;

      sunKey.color.setHex(0x9ab4eb);
      themeLightingBase.sun = 0.52;
      rimLight.color.setHex(0xffbe55);
      themeLightingBase.rim = 0.48;

      heroLight.color.setHex(0xffbe55);
      themeLightingBase.hero = 11.5;
      plaqueLight.color.setHex(0xffd488);
      plaqueLight.intensity = 4.6;
      leftWingLight.color.setHex(0xffbe55);
      rightWingLight.color.setHex(0xffbe55);
      themeLightingBase.wing = 13.5;
      finaleLight.color.setHex(0xffbe55);
      finaleLight.intensity = 30;

      corridorLight1.color.setHex(0xffbe55);
      corridorLight1.intensity = 5.4;
      corridorLight2.color.setHex(0xffbe55);
      corridorLight2.intensity = 5.4;
      themeLightingBase.candleFront = 3.2;
      themeLightingBase.candleCorridor = 2.6;

      wallMat.color.setHex(0x12141d);
      trimMat.color.setHex(0x1d2233);
      matteCharcoalMat.color.setHex(0x0b0d14);

      floorMat.color.setHex(0x262b3a);
      floorMat.roughness = 0.14;
      floorMat.clearcoat = 0.94;
      floorMat.envMapIntensity = 1.15;
      marbleSlabMat.color.setHex(0x2e3240);

      brassMat.color.setHex(0xebc466);
      brassMat.metalness = 0.95;
      brassMat.roughness = 0.18;

      skylightGlassMat.color.setHex(0x0e1324);
      skylightGlassMat.emissive.setHex(0x1b2442);
      themeLightingBase.skylightEmissive = 0.35;

      wallWashMat.color.setHex(0xffbe55);
      wallWashMat.opacity = 0.92;
      pictureBulbMat.emissive.setHex(0xffbe55);
      pictureBulbMat.emissiveIntensity = 1.65;
      plaqueMat.emissiveIntensity = 0.28;

      candleGroup.visible = true;
      dustMat.color.setHex(0xffcf5a);
      dustMat.size = 0.105;
      dustMat.opacity = 0.92;
      rosePetalPoints.visible = false;
    } else if (theme === 'sunset') {
      horizonColor.set('#f3d9d2');
      scene.background = horizonColor;
      scene.fog = new THREE.FogExp2(horizonColor.getHex(), 0.011);

      hemiLight.color.setHex(0xffe2d4);
      hemiLight.groundColor.setHex(0xe8c6bc);
      themeLightingBase.hemi = 1.02;

      sunKey.color.setHex(0xffb884);
      themeLightingBase.sun = 1.85;
      rimLight.color.setHex(0xff9eb5);
      themeLightingBase.rim = 0.85;

      heroLight.color.setHex(0xffd1a9);
      themeLightingBase.hero = 7.4;
      plaqueLight.color.setHex(0xffe3cc);
      plaqueLight.intensity = 3.6;
      leftWingLight.color.setHex(0xffcfa8);
      rightWingLight.color.setHex(0xffcfa8);
      themeLightingBase.wing = 8.4;
      finaleLight.color.setHex(0xffc2b8);
      finaleLight.intensity = 28;

      corridorLight1.color.setHex(0xffbe94);
      corridorLight1.intensity = 2.2;
      corridorLight2.color.setHex(0xffbe94);
      corridorLight2.intensity = 2.2;
      themeLightingBase.candleFront = 0;
      themeLightingBase.candleCorridor = 0;

      wallMat.color.setHex(0xf7e6e1);
      trimMat.color.setHex(0xebd1c9);
      matteCharcoalMat.color.setHex(0x24191e);

      floorMat.color.setHex(0xfdf0ec);
      floorMat.roughness = 0.2;
      floorMat.clearcoat = 0.72;
      floorMat.envMapIntensity = 0.9;
      marbleSlabMat.color.setHex(0xfaf0ec);

      brassMat.color.setHex(0xe0a99a);
      brassMat.metalness = 0.88;
      brassMat.roughness = 0.22;

      skylightGlassMat.color.setHex(0xffe5d9);
      skylightGlassMat.emissive.setHex(0xffc1a8);
      themeLightingBase.skylightEmissive = 0.58;

      wallWashMat.color.setHex(0xffd2b4);
      wallWashMat.opacity = 0.82;
      pictureBulbMat.emissive.setHex(0xffc8a0);
      pictureBulbMat.emissiveIntensity = 0.95;
      plaqueMat.emissiveIntensity = 0.1;

      candleGroup.visible = false;
      dustMat.color.setHex(0xffd4b8);
      dustMat.size = 0.055;
      dustMat.opacity = 0.45;
      rosePetalPoints.visible = true;
    } else {
      // Sunlit Marble (Default)
      horizonColor.set('#efeae2');
      scene.background = horizonColor;
      scene.fog = new THREE.FogExp2(horizonColor.getHex(), 0.012);

      hemiLight.color.setHex(0xf6f8ff);
      hemiLight.groundColor.setHex(0xe8dfd3);
      themeLightingBase.hemi = 1.05;

      sunKey.color.setHex(0xfff1dc);
      themeLightingBase.sun = 1.75;
      rimLight.color.setHex(0xffe6ee);
      themeLightingBase.rim = 0.55;

      heroLight.color.setHex(0xfff1d8);
      themeLightingBase.hero = 6.2;
      plaqueLight.color.setHex(0xfff3df);
      plaqueLight.intensity = 3.4;
      leftWingLight.color.setHex(0xffedd4);
      rightWingLight.color.setHex(0xffedd4);
      themeLightingBase.wing = 7.2;
      finaleLight.color.setHex(0xffe9dc);
      finaleLight.intensity = 26;

      corridorLight1.intensity = 0;
      corridorLight2.intensity = 0;
      themeLightingBase.candleFront = 0;
      themeLightingBase.candleCorridor = 0;

      wallMat.color.setHex(0xf9f6f0);
      trimMat.color.setHex(0xe6dfd4);
      matteCharcoalMat.color.setHex(0x16161a);

      floorMat.color.setHex(0xffffff);
      floorMat.roughness = 0.22;
      floorMat.clearcoat = 0.65;
      floorMat.envMapIntensity = 0.85;
      marbleSlabMat.color.setHex(0xffffff);

      brassMat.color.setHex(0xd1b06b);
      brassMat.metalness = 0.92;
      brassMat.roughness = 0.22;

      skylightGlassMat.color.setHex(0xfffcf7);
      skylightGlassMat.emissive.setHex(0xfff7e8);
      themeLightingBase.skylightEmissive = 0.45;

      wallWashMat.color.setHex(0xffe8c6);
      wallWashMat.opacity = 0.72;
      pictureBulbMat.emissive.setHex(0xffd594);
      pictureBulbMat.emissiveIntensity = 0.55;
      plaqueMat.emissiveIntensity = 0.08;

      candleGroup.visible = false;
      dustMat.color.setHex(0xffe8c2);
      dustMat.size = 0.06;
      dustMat.opacity = 0.55;
      rosePetalPoints.visible = false;
    }

    syncLoungeAtmosphere();
  };

  if (initialConfig?.theme) {
    applyTheme(initialConfig.theme);
  }

  const applyPlacardTexture = (
    handle: ArtworkFrameHandle,
    title: string,
    caption: string,
    style: PlaqueStyleConfig,
    force = false,
  ) => {
    const styleKey = `${style.fontStyle}__${style.textColor}__${style.bgMode}`;
    const nextKey = `${title}__${caption}__${styleKey}`;
    if (!force && handle.placardMesh.userData.placardKey === nextKey) {
      return;
    }
    handle.placardMesh.userData.placardKey = nextKey;
    const pMat = handle.placardMesh.material as THREE.MeshStandardMaterial;
    const oldP = pMat.map;
    const newP = createPlacardTexture(title, caption, maxAnisotropy, style);
    disposables.push(newP);
    pMat.map = newP;
    pMat.emissiveMap = newP;
    pMat.needsUpdate = true;
    if (oldP && oldP !== newP) oldP.dispose();
  };

  const updateArtworkTexture = (artwork: ArtworkItem, plaqueStyle?: PlaqueStyleConfig) => {
    latestArtworks = latestArtworks.map((a) => (a.id === artwork.id ? artwork : a));
    if (plaqueStyle) activePlaqueStyle = plaqueStyle;
    const handle = artworkHandles.get(artwork.id);
    if (!handle) return;
    const mat = handle.artMesh.material as THREE.MeshStandardMaterial;
    loadTextureForArtwork(artwork, mat, handle.artMesh);
    applyPlacardTexture(handle, artwork.title, artwork.caption, activePlaqueStyle);
  };

  const updateDedicationPlaque = (
    herName: string,
    myName: string,
    message: string,
    museumName: string,
    plaqueStyle?: PlaqueStyleConfig,
  ) => {
    activeBranding = { herName, myName, dedicationMessage: message, museumName };
    if (plaqueStyle) activePlaqueStyle = plaqueStyle;
    const oldTex = plaqueMat.map;
    const nextTex = createDedicationPlaqueTexture(
      maxAnisotropy,
      herName,
      myName,
      message,
      museumName,
      activePlaqueStyle,
    );
    disposables.push(nextTex);
    plaqueMat.map = nextTex;
    plaqueMat.emissiveMap = nextTex;
    plaqueMat.needsUpdate = true;
    if (oldTex && oldTex !== nextTex) oldTex.dispose();
  };

  const updateAllPlacards = (nextArtworks: ArtworkItem[], plaqueStyle: PlaqueStyleConfig) => {
    latestArtworks = nextArtworks;
    activePlaqueStyle = plaqueStyle;
    for (const art of nextArtworks) {
      const handle = artworkHandles.get(art.id);
      if (handle) {
        applyPlacardTexture(handle, art.title, art.caption, plaqueStyle);
      }
    }
  };

  // Re-render all plaque textures once Google Fonts finish loading so custom typography is guaranteed crisp
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      if (isDisposed) return;
      updateDedicationPlaque(
        activeBranding.herName,
        activeBranding.myName,
        activeBranding.dedicationMessage,
        activeBranding.museumName,
        activePlaqueStyle,
      );
      for (const art of latestArtworks) {
        const handle = artworkHandles.get(art.id);
        if (handle) {
          applyPlacardTexture(handle, art.title, art.caption, activePlaqueStyle, true);
        }
      }
    });
  }

  const updateDust = (elapsed: number, delta: number) => {
    const attr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const isFirefly = activeTheme === 'midnight';
    for (let i = 0; i < dustCount; i++) {
      const seed = dustSeeds[i];
      if (isFirefly) {
        arr[i * 3] += Math.sin(elapsed * 0.9 + seed) * delta * 0.14;
        arr[i * 3 + 1] += Math.cos(elapsed * 1.1 + seed * 1.7) * delta * 0.08 + delta * 0.025;
      } else {
        arr[i * 3] += Math.sin(elapsed * 0.4 + seed) * delta * 0.04;
        arr[i * 3 + 1] += delta * 0.055;
      }
      if (arr[i * 3 + 1] > 5.7) arr[i * 3 + 1] = 0.4;
      if (arr[i * 3 + 1] < 0.35) arr[i * 3 + 1] = 5.4;
    }
    attr.needsUpdate = true;

    if (isFirefly) {
      candleLightFront.intensity = 3.0 + Math.sin(elapsed * 6.5) * 0.32;
      candleLightCorridor.intensity = 2.4 + Math.cos(elapsed * 5.8) * 0.25;
      for (let i = 0; i < candleFlames.length; i++) {
        const s = 0.94 + Math.sin(elapsed * 8.2 + i * 1.7) * 0.09;
        candleFlames[i].scale.set(s, 0.92 + Math.cos(elapsed * 9.4 + i) * 0.12, s);
      }
    }

    if (teaGroup.visible) {
      const sAttr = steamGeo.getAttribute('position') as THREE.BufferAttribute;
      const sArr = sAttr.array as Float32Array;
      for (let i = 0; i < steamCount; i++) {
        const seed = steamSeeds[i];
        sArr[i * 3] += Math.sin(elapsed * 2.2 + seed) * delta * 0.05;
        sArr[i * 3 + 1] += delta * 0.24;
        if (sArr[i * 3 + 1] > 1.38) {
          const originX = i < 12 ? 0.2 : i < 20 ? -0.52 : 0.52;
          const originZ = i < 12 ? 0.18 : 0.0;
          sArr[i * 3] = originX + (Math.random() - 0.5) * 0.05;
          sArr[i * 3 + 1] = 0.86;
          sArr[i * 3 + 2] = originZ + (Math.random() - 0.5) * 0.05;
        }
      }
      sAttr.needsUpdate = true;
    }

    if (dinnerGroup.visible) {
      bistroCandleLight.intensity = 3.6 + Math.sin(elapsed * 7.4) * 0.35;
      for (let i = 0; i < dinnerFlames.length; i++) {
        const s = 0.93 + Math.sin(elapsed * 8.6 + i * 1.5) * 0.1;
        dinnerFlames[i].scale.set(s, 0.9 + Math.cos(elapsed * 9.8 + i) * 0.14, s);
      }
      const spAttr = sparkleGeo.getAttribute('position') as THREE.BufferAttribute;
      const spArr = spAttr.array as Float32Array;
      for (let i = 0; i < sparkleCount; i++) {
        const seed = sparkleSeeds[i];
        spArr[i * 3] += Math.sin(elapsed * 1.1 + seed) * delta * 0.09;
        spArr[i * 3 + 1] += delta * 0.14;
        if (spArr[i * 3 + 1] > 2.15) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 0.25 + Math.random() * 1.4;
          spArr[i * 3] = Math.cos(ang) * rad;
          spArr[i * 3 + 1] = 0.52;
          spArr[i * 3 + 2] = Math.sin(ang) * rad;
        }
      }
      spAttr.needsUpdate = true;
    }

    if (rosePetalPoints.visible) {
      const pAttr = petalGeo.getAttribute('position') as THREE.BufferAttribute;
      const pArr = pAttr.array as Float32Array;
      for (let i = 0; i < petalCount; i++) {
        const seed = petalSeeds[i];
        pArr[i * 3] += Math.sin(elapsed * 1.2 + seed) * delta * 0.24;
        pArr[i * 3 + 1] -= delta * (0.28 + (i % 4) * 0.04);
        pArr[i * 3 + 2] += Math.cos(elapsed * 0.9 + seed) * delta * 0.14;
        if (pArr[i * 3 + 1] < 0.08) {
          pArr[i * 3 + 1] = 5.5 + (i % 3) * 0.2;
          pArr[i * 3] = (Math.random() - 0.5) * 13.2;
        }
      }
      pAttr.needsUpdate = true;
    }
  };

  const dispose = () => {
    isDisposed = true;
    for (const d of disposables) {
      d.dispose();
    }
    scene.remove(root);
  };

  return {
    root,
    artworkHandles,
    clickableMeshes,
    proposalScreenHitMesh,
    proposalScreenCanvas,
    dustPoints,
    updateArtworkTexture,
    updateDedicationPlaque,
    updateAllPlacards,
    applyTheme,
    setLoungeMode,
    updateDust,
    dispose,
  };
}
