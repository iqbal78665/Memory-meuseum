import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  ArtworkItem,
  CharacterRole,
  EmoteType,
  MuseumTheme,
  PlaqueStyleConfig,
  SpeechBubble,
} from '../types/museum';
import {
  BISTRO_SEATS,
  buildMuseumHall,
  clampMuseumPosition,
  type LoungeMode,
  type MuseumHandles,
} from '../three/museumBuilder';
import {
  RomanticParticleSystem,
  createCoupleAvatars,
  type CoupleAvatarRig,
} from '../three/avatars';

export interface MuseumSceneBridge {
  triggerEmote: (emote: EmoteType) => void;
  setWalkTogether: (enabled: boolean) => void;
  teleportToSection: (target: 'entrance' | 'plaque' | 'finale') => void;
  focusArtwork: (artworkId: string) => void;
  clearFocus: () => void;
  startProposalCelebration: () => void;
  updateRemoteAvatar: (snap: {
    role: CharacterRole;
    x: number;
    z: number;
    yaw: number;
    isMoving: boolean;
    emote: EmoteType;
  }) => void;
  emitHeartsAtCouple: () => void;
  refreshBranding: (branding: {
    museumName: string;
    herName: string;
    myName: string;
    dedicationMessage: string;
    proposalQuestion: string;
    plaqueStyle?: PlaqueStyleConfig;
  }) => void;
}

interface MuseumCanvasProps {
  artworks: ArtworkItem[];
  museumName: string;
  herName: string;
  myName: string;
  dedicationMessage: string;
  proposalQuestion: string;
  theme: MuseumTheme;
  plaqueStyle: PlaqueStyleConfig;
  activeRole: CharacterRole;
  walkTogether: boolean;
  guidedTourActive: boolean;
  isLiveConnected: boolean;
  proposalAccepted: boolean;
  joystickVecRef: React.MutableRefObject<{ x: number; y: number }>;
  bubbles: SpeechBubble[];
  bridgeRef: React.MutableRefObject<MuseumSceneBridge | null>;
  onArtworkSelect: (artworkId: string) => void;
  onProposalScreenClick: () => void;
  onGuidedTourEnd: () => void;
  onLocalStateEmit: (
    x: number,
    z: number,
    yaw: number,
    isMoving: boolean,
    emote: EmoteType,
  ) => void;
  onNearProposalScreen: (near: boolean) => void;
  onMovingIntoPlaceChange?: (moving: boolean) => void;
  onLoungeModeChange?: (mode: LoungeMode) => void;
}

// Reusable math temporaries outside animation loop (zero GC)
const _projVec = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function MuseumCanvas({
  artworks,
  museumName,
  herName,
  myName,
  dedicationMessage,
  proposalQuestion,
  theme,
  plaqueStyle,
  activeRole,
  walkTogether,
  guidedTourActive,
  isLiveConnected,
  proposalAccepted,
  joystickVecRef,
  bubbles,
  bridgeRef,
  onArtworkSelect,
  onProposalScreenClick,
  onGuidedTourEnd,
  onLocalStateEmit,
  onNearProposalScreen,
  onMovingIntoPlaceChange,
  onLoungeModeChange,
}: MuseumCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const iqbalTagRef = useRef<HTMLDivElement>(null);
  const afrinTagRef = useRef<HTMLDivElement>(null);

  const propsRef = useRef({
    museumName,
    herName,
    myName,
    dedicationMessage,
    proposalQuestion,
    theme,
    plaqueStyle,
    activeRole,
    walkTogether,
    guidedTourActive,
    isLiveConnected,
    proposalAccepted,
    onArtworkSelect,
    onProposalScreenClick,
    onGuidedTourEnd,
    onLocalStateEmit,
    onNearProposalScreen,
    onMovingIntoPlaceChange,
    onLoungeModeChange,
  });
  propsRef.current = {
    museumName,
    herName,
    myName,
    dedicationMessage,
    proposalQuestion,
    theme,
    plaqueStyle,
    activeRole,
    walkTogether,
    guidedTourActive,
    isLiveConnected,
    proposalAccepted,
    onArtworkSelect,
    onProposalScreenClick,
    onGuidedTourEnd,
    onLocalStateEmit,
    onNearProposalScreen,
    onMovingIntoPlaceChange,
    onLoungeModeChange,
  };

  const museumRef = useRef<MuseumHandles | null>(null);
  const artworksRef = useRef(artworks);
  artworksRef.current = artworks;

  // Sync updated custom uploaded photos into existing 3D frames without rebuilding scene
  useEffect(() => {
    const museum = museumRef.current;
    if (!museum) return;
    for (const art of artworks) {
      museum.updateArtworkTexture(art, plaqueStyle);
    }
  }, [artworks, plaqueStyle]);

  // Sync customized dedication plaque, frame placards & proposal question text live
  useEffect(() => {
    const museum = museumRef.current;
    if (!museum) return;
    museum.updateDedicationPlaque(
      herName,
      myName,
      dedicationMessage,
      museumName,
      plaqueStyle,
    );
    museum.updateAllPlacards(artworksRef.current, plaqueStyle);
    museum.proposalScreenCanvas.setCustomContent(proposalQuestion, herName, myName);
  }, [museumName, herName, myName, dedicationMessage, proposalQuestion, plaqueStyle]);

  // Update 3D proposal presentation screen when accepted
  useEffect(() => {
    museumRef.current?.proposalScreenCanvas.setAccepted(proposalAccepted);
  }, [proposalAccepted]);

  // Apply lighting & gallery atmosphere theme instantaneously in Three.js
  useEffect(() => {
    museumRef.current?.applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Mandatory studio environment map for marble clearcoat & brushed brass
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 110);
    camera.position.set(0, 2.35, 13.4);

    const museum = buildMuseumHall(scene, artworksRef.current, renderer, isSoftwareGl, {
      museumName: propsRef.current.museumName,
      herName: propsRef.current.herName,
      myName: propsRef.current.myName,
      dedicationMessage: propsRef.current.dedicationMessage,
      proposalQuestion: propsRef.current.proposalQuestion,
      theme: propsRef.current.theme,
      plaqueStyle: propsRef.current.plaqueStyle,
    });
    museumRef.current = museum;

    const { iqbal, afrin, updateAvatarRig, updateToyLighting, dispose: disposeAvatars } =
      createCoupleAvatars(scene, isSoftwareGl);
    const particles = new RomanticParticleSystem(scene);
    const sharedHeartShape = new THREE.Shape();
    sharedHeartShape.moveTo(0, 0.1);
    sharedHeartShape.bezierCurveTo(-0.02, 0.22, -0.2, 0.2, -0.2, 0.07);
    sharedHeartShape.bezierCurveTo(-0.2, -0.04, -0.08, -0.13, 0, -0.2);
    sharedHeartShape.bezierCurveTo(0.08, -0.13, 0.2, -0.04, 0.2, 0.07);
    sharedHeartShape.bezierCurveTo(0.2, 0.2, 0.02, 0.22, 0, 0.1);
    const sharedHeartGeometry = new THREE.ExtrudeGeometry(sharedHeartShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.018,
      bevelThickness: 0.018,
      curveSegments: 12,
    });
    const sharedHeartMaterial = new THREE.MeshStandardMaterial({
      color: '#ff7594',
      emissive: '#ff315f',
      emissiveIntensity: 1.8,
      roughness: 0.28,
      metalness: 0.12,
    });
    const sharedHeart = new THREE.Mesh(sharedHeartGeometry, sharedHeartMaterial);
    sharedHeart.visible = false;
    scene.add(sharedHeart);

    const roseBouquet = new THREE.Group();
    const bouquetStemMaterial = new THREE.MeshStandardMaterial({ color: '#477849', roughness: 0.72 });
    const bouquetRoseMaterial = new THREE.MeshStandardMaterial({
      color: '#c51f48',
      emissive: '#5d071a',
      emissiveIntensity: 0.35,
      roughness: 0.48,
    });
    const bouquetWrapMaterial = new THREE.MeshStandardMaterial({
      color: '#f3d9c9',
      roughness: 0.68,
      side: THREE.DoubleSide,
    });
    const bouquetWrap = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.28, 8, 1, true),
      bouquetWrapMaterial,
    );
    bouquetWrap.position.y = 0.13;
    bouquetWrap.rotation.x = Math.PI;
    roseBouquet.add(bouquetWrap);
    const stemGeometry = new THREE.CylinderGeometry(0.009, 0.012, 0.34, 6);
    const bloomGeometry = new THREE.SphereGeometry(0.075, 12, 10);
    for (const [x, y, z] of [[-0.09, 0.3, 0], [0, 0.36, 0.02], [0.09, 0.3, 0]] as const) {
      const stem = new THREE.Mesh(stemGeometry, bouquetStemMaterial);
      stem.position.set(x * 0.5, 0.25, z);
      stem.rotation.z = -x * 1.8;
      roseBouquet.add(stem);
      const bloom = new THREE.Mesh(bloomGeometry, bouquetRoseMaterial);
      bloom.position.set(x, y, z);
      bloom.scale.set(1, 0.82, 0.7);
      roseBouquet.add(bloom);
    }
    roseBouquet.visible = false;
    scene.add(roseBouquet);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Camera orbit & inspection state
    let camYaw = 0; // 0 looks down -Z
    let camPitch = 0.2;
    let camDist = 4.3;
    let focusMode:
      | { kind: 'none' }
      | { kind: 'artwork'; pos: THREE.Vector3; look: THREE.Vector3 }
      | { kind: 'finale'; pos: THREE.Vector3; look: THREE.Vector3 } = { kind: 'none' };

    const camCurrentLook = new THREE.Vector3(0, 1.3, 9.5);
    let wasNearFinale = false;

    // Guided Tour Waypoints (route cleanly around central bistro lounge -> front hero wall -> wings -> grand portal -> corridor -> finale)
    const tourStops: Array<{ x: number; z: number; yaw: number; pause: number; isFinale?: boolean }> = [
      { x: -2.45, z: 8.65, yaw: 0.25, pause: 0.05 }, // Clear left side of central bistro lounge
      { x: -0.5, z: 5.55, yaw: 0, pause: 2.4 }, // Central Hero Frame 1 & Dedication Plaque
      { x: -6.2, z: 5.8, yaw: 0, pause: 2.0 }, // Front Left Wing - Art 2
      { x: -4.9, z: 5.8, yaw: 0, pause: 2.0 }, // Front Left Wing - Art 3
      { x: 2.9, z: 5.2, yaw: -0.2, pause: 0.1 }, // Clear vestibule cleanly
      { x: 4.95, z: 5.05, yaw: 0, pause: 2.0 }, // Front Right Wing - Art 4
      { x: 6.3, z: 5.2, yaw: 0, pause: 2.0 }, // Front Right Wing - Art 5
      { x: 3.15, z: 5.1, yaw: 0, pause: 0.1 }, // Align with right grand archway
      { x: 3.15, z: 1.5, yaw: 0, pause: 0.1 }, // Pass through right archway into corridor
      { x: -3.5, z: -3.8, yaw: 1.15, pause: 2.0 }, // Corridor - Art 6 (left)
      { x: 3.5, z: -3.8, yaw: -1.15, pause: 2.0 }, // Corridor - Art 7 (right)
      { x: -3.5, z: -11.4, yaw: 1.15, pause: 2.0 }, // Corridor - Art 8 (left)
      { x: 3.5, z: -11.4, yaw: -1.15, pause: 2.0 }, // Corridor - Art 9 (right)
      { x: -3.5, z: -18.5, yaw: 1.15, pause: 2.0 }, // Corridor - Art 10 (left)
      { x: -0.5, z: -19.2, yaw: 0, pause: 1.5, isFinale: true }, // Proposal Screen
    ];
    let tourIdx = 0;
    let tourPauseTimer = 0;
    let wasTourActive = false;

    // Input state (single-finger orbit + two-finger pinch-zoom)
    const keys: Record<string, boolean> = {};
    const activePointers = new Map<number, { x: number; y: number }>();
    let tapCandidate = false;
    let dragMovedDist = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let prevPinchDist = 0;
    let activeEmoteTimer = 0;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const getPinchDist = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      keys[e.code] = true;
      if (focusMode.kind !== 'none' && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        focusMode = { kind: 'none' };
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        tapCandidate = true;
        dragMovedDist = 0;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
      } else {
        tapCandidate = false;
        prevPinchDist = getPinchDist();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        dragMovedDist += Math.hypot(dx, dy);
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;

        camYaw -= dx * 0.0052;
        camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.004, -0.18, 0.72);
      } else if (activePointers.size >= 2) {
        const dist = getPinchDist();
        if (prevPinchDist > 0 && dist > 0) {
          const deltaPinch = dist - prevPinchDist;
          camDist = THREE.MathUtils.clamp(camDist - deltaPinch * 0.014, 2.2, 7.0);
        }
        prevPinchDist = dist;
      }
    };

    const handleCanvasClick = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(museum.clickableMeshes, false);
      if (hits.length === 0) return;

      const data = hits[0].object.userData as { kind?: string; artworkId?: string };
      if (data.kind === 'artwork' && data.artworkId) {
        const handle = museum.artworkHandles.get(data.artworkId);
        if (handle) {
          focusMode = {
            kind: 'artwork',
            pos: handle.viewPoint,
            look: handle.lookTarget,
          };
        }
        propsRef.current.onArtworkSelect(data.artworkId);
      } else if (data.kind === 'proposal_screen') {
        focusMode = {
          kind: 'finale',
          pos: new THREE.Vector3(0, 2.0, -19.2),
          look: new THREE.Vector3(0, 2.25, -24.5),
        };
        propsRef.current.onProposalScreenClick();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);

      if (activePointers.size === 0) {
        const wasTap = tapCandidate && dragMovedDist < 8;
        tapCandidate = false;
        prevPinchDist = 0;
        if (wasTap) {
          handleCanvasClick(e.clientX, e.clientY);
        }
      } else if (activePointers.size === 1) {
        const remaining = Array.from(activePointers.values())[0];
        lastPointerX = remaining.x;
        lastPointerY = remaining.y;
        prevPinchDist = 0;
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) prevPinchDist = 0;
      if (activePointers.size === 1) {
        const remaining = Array.from(activePointers.values())[0];
        lastPointerX = remaining.x;
        lastPointerY = remaining.y;
      }
      if (activePointers.size === 0) {
        tapCandidate = false;
      }
    };

    const onWheel = (e: WheelEvent) => {
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.003, 2.2, 7.0);
    };

    const onResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const getCouple = (): { self: CoupleAvatarRig; partner: CoupleAvatarRig } => {
      return propsRef.current.activeRole === 'iqbal'
        ? { self: iqbal, partner: afrin }
        : { self: afrin, partner: iqbal };
    };

    const isSeatedEmote = (em: EmoteType): em is 'chat' | 'tea' | 'dinner' =>
      em === 'chat' || em === 'tea' || em === 'dinner';

    const loungeModeForEmote = (em: EmoteType): LoungeMode =>
      isSeatedEmote(em) ? em : 'default';

    type CouplePoseKind =
      | 'hug'
      | 'kiss'
      | 'propose'
      | 'carry'
      | 'celebrate'
      | 'slow_dance'
      | 'forehead_kiss'
      | 'heart_hands'
      | 'give_rose';
    let coupleTransition: {
      kind: CouplePoseKind;
      targetSpacing: number;
    } | null = null;
    let danceParticleTimer = 0;
    let seatingTransition: 'chat' | 'tea' | 'dinner' | null = null;

    let currentReportedLoungeMode: LoungeMode = 'default';
    const syncLoungeMode = (mode: LoungeMode) => {
      museum.setLoungeMode(mode);
      if (currentReportedLoungeMode !== mode) {
        currentReportedLoungeMode = mode;
        propsRef.current.onLoungeModeChange?.(mode);
      }
    };

    const standUpFromLounge = (stepOut = true) => {
      const wasSeated =
        isSeatedEmote(iqbal.state.emote) ||
        isSeatedEmote(afrin.state.emote) ||
        seatingTransition !== null;
      seatingTransition = null;
      syncLoungeMode('default');
      if (wasSeated && stepOut) {
        if (isSeatedEmote(iqbal.state.emote)) {
          iqbal.state.x = -1.25;
          iqbal.state.z = 8.75;
          iqbal.state.yaw = Math.PI;
          iqbal.state.emote = 'idle';
        }
        if (isSeatedEmote(afrin.state.emote)) {
          afrin.state.x = 1.25;
          afrin.state.z = 8.75;
          afrin.state.yaw = Math.PI;
          afrin.state.emote = 'idle';
        }
      }
    };

    const seatAvatarsInLounge = (mode: 'chat' | 'tea' | 'dinner') => {
      seatingTransition = null;
      coupleTransition = null;
      focusMode = { kind: 'none' };
      iqbal.state.x = BISTRO_SEATS.boy.x;
      iqbal.state.z = BISTRO_SEATS.boy.z;
      iqbal.state.yaw = BISTRO_SEATS.boy.yaw;
      iqbal.state.isMoving = false;
      iqbal.state.emote = mode;

      afrin.state.x = BISTRO_SEATS.girl.x;
      afrin.state.z = BISTRO_SEATS.girl.z;
      afrin.state.yaw = BISTRO_SEATS.girl.yaw;
      afrin.state.isMoving = false;
      afrin.state.emote = mode;

      activeEmoteTimer = 0;
      camYaw = 0;
      camPitch = 0.16;
      camDist = Math.min(camDist, 4.15);
      syncLoungeMode(mode);
      particles.emitHeartBurst(
        BISTRO_SEATS.center.x,
        1.45,
        BISTRO_SEATS.center.z,
        mode === 'dinner' ? 18 : 10,
      );
      propsRef.current.onMovingIntoPlaceChange?.(false);
    };

    const finalizeCouplePose = (kind: CouplePoseKind) => {
      const { self, partner } = getCouple();
      if (kind === 'carry') {
        iqbal.state.emote = 'carry';
        afrin.state.emote = 'carry';
        afrin.state.isMoving = false;
        activeEmoteTimer = 18.0;
        particles.emitHeartBurst(iqbal.state.x, 1.85, iqbal.state.z, 10);
      } else if (kind === 'propose') {
        iqbal.state.emote = 'propose';
        afrin.state.emote = 'propose';
        iqbal.state.yaw = Math.atan2(afrin.state.x - iqbal.state.x, afrin.state.z - iqbal.state.z);
        afrin.state.yaw = Math.atan2(iqbal.state.x - afrin.state.x, iqbal.state.z - afrin.state.z);
        activeEmoteTimer = 9.0;
        particles.emitHeartBurst(iqbal.state.x, 1.45, iqbal.state.z, 12);
      } else if (kind === 'heart_hands') {
        const centerX = (iqbal.state.x + afrin.state.x) / 2;
        const centerZ = (iqbal.state.z + afrin.state.z) / 2;
        iqbal.state.x = clampMuseumPosition(centerX - 0.34, centerZ).x;
        iqbal.state.z = clampMuseumPosition(centerX - 0.34, centerZ).z;
        afrin.state.x = clampMuseumPosition(centerX + 0.34, centerZ).x;
        afrin.state.z = clampMuseumPosition(centerX + 0.34, centerZ).z;
        iqbal.state.yaw = 0;
        afrin.state.yaw = 0;
        iqbal.state.emote = 'heart_hands';
        afrin.state.emote = 'heart_hands';
        iqbal.state.isMoving = false;
        afrin.state.isMoving = false;
        camYaw = 0;
        camPitch = 0.12;
        camDist = Math.min(camDist, 3.4);
        activeEmoteTimer = 12.0;
        particles.emitHeartBurst(centerX, 2.15, centerZ, 12);
      } else {
        self.state.emote = kind;
        partner.state.emote = kind;
        self.state.yaw = Math.atan2(partner.state.x - self.state.x, partner.state.z - self.state.z);
        partner.state.yaw = Math.atan2(self.state.x - partner.state.x, self.state.z - partner.state.z);
        activeEmoteTimer =
          kind === 'slow_dance' ? 18.0 :
          kind === 'give_rose' ? 12.0 :
          kind === 'forehead_kiss' || kind === 'kiss' ? 8.0 :
          kind === 'celebrate' ? 14.0 : 7.5;
        particles.emitHeartBurst(
          (iqbal.state.x + afrin.state.x) / 2,
          1.75,
          (iqbal.state.z + afrin.state.z) / 2,
          kind === 'celebrate' ? 26 : kind === 'kiss' || kind === 'forehead_kiss' ? 22 : 16,
        );
      }
      propsRef.current.onMovingIntoPlaceChange?.(false);
    };

    const startCouplePoseTransition = (kind: CouplePoseKind, targetSpacing: number) => {
      const { self, partner } = getCouple();
      if (propsRef.current.isLiveConnected) {
        self.state.emote = kind;
        activeEmoteTimer = kind === 'carry' ? 18.0 : kind === 'slow_dance' ? 18.0 : 8.0;
        return;
      }

      const dist = Math.hypot(partner.state.x - self.state.x, partner.state.z - self.state.z);
      if (dist > targetSpacing + 0.18) {
        self.state.emote = 'idle';
        partner.state.emote = 'idle';
        coupleTransition = { kind, targetSpacing };
        propsRef.current.onMovingIntoPlaceChange?.(true);
      } else {
        // Already close — align spacing cleanly and enter pose smoothly
        const angle = self.state.yaw;
        const goal = clampMuseumPosition(
          self.state.x + Math.sin(angle) * targetSpacing,
          self.state.z + Math.cos(angle) * targetSpacing,
        );
        if (kind === 'carry') {
          const iqAngle = iqbal.state.yaw;
          const carrySpot = clampMuseumPosition(
            iqbal.state.x + Math.cos(iqAngle) * 0.06 + Math.sin(iqAngle) * 0.42,
            iqbal.state.z - Math.sin(iqAngle) * 0.06 + Math.cos(iqAngle) * 0.42,
          );
          afrin.state.x = carrySpot.x;
          afrin.state.z = carrySpot.z;
        } else {
          partner.state.x = goal.x;
          partner.state.z = goal.z;
        }
        finalizeCouplePose(kind);
      }
    };

    // Expose imperative bridge for HUD buttons & PeerJS events
    bridgeRef.current = {
      triggerEmote: (emote: EmoteType) => {
        const { self, partner } = getCouple();
        coupleTransition = null;
        propsRef.current.onMovingIntoPlaceChange?.(false);

        if (isSeatedEmote(emote)) {
          if (propsRef.current.isLiveConnected) {
            const seat = propsRef.current.activeRole === 'iqbal' ? BISTRO_SEATS.boy : BISTRO_SEATS.girl;
            self.state.x = seat.x;
            self.state.z = seat.z;
            self.state.yaw = seat.yaw;
            self.state.isMoving = false;
            self.state.emote = emote;
            syncLoungeMode(emote);
            return;
          }

          if (isSeatedEmote(iqbal.state.emote) || isSeatedEmote(afrin.state.emote)) {
            seatAvatarsInLounge(emote);
            return;
          }

          const dBoy = Math.hypot(BISTRO_SEATS.boy.x - iqbal.state.x, BISTRO_SEATS.boy.z - iqbal.state.z);
          const dGirl = Math.hypot(BISTRO_SEATS.girl.x - afrin.state.x, BISTRO_SEATS.girl.z - afrin.state.z);
          if (dBoy < 3.4 && dGirl < 3.4 && Math.max(dBoy, dGirl) > 0.45) {
            iqbal.state.emote = 'idle';
            afrin.state.emote = 'idle';
            seatingTransition = emote;
            syncLoungeMode(emote);
            propsRef.current.onMovingIntoPlaceChange?.(true);
          } else {
            seatAvatarsInLounge(emote);
          }
          return;
        }

        // Standing/walking/embrace emotes always leave lounge cleanly first
        standUpFromLounge(true);

        if (emote === 'idle' || emote === 'walk') {
          self.state.emote = emote;
          if (!propsRef.current.isLiveConnected) {
            partner.state.emote = emote;
          }
          activeEmoteTimer = 0;
          return;
        }

        if (emote === 'hug' || emote === 'celebrate') {
          startCouplePoseTransition(emote, 0.41);
        } else if (emote === 'kiss') {
          startCouplePoseTransition('kiss', 0.33);
        } else if (emote === 'propose') {
          startCouplePoseTransition('propose', 1.15);
        } else if (emote === 'carry') {
          startCouplePoseTransition('carry', 0.3);
        } else if (emote === 'slow_dance') {
          startCouplePoseTransition('slow_dance', 0.62);
        } else if (emote === 'forehead_kiss') {
          startCouplePoseTransition('forehead_kiss', 0.48);
        } else if (emote === 'heart_hands') {
          startCouplePoseTransition('heart_hands', 0.72);
        } else if (emote === 'give_rose') {
          startCouplePoseTransition('give_rose', 0.72);
        }
      },
      setWalkTogether: () => {
        focusMode = { kind: 'none' };
        standUpFromLounge(true);
      },
      teleportToSection: (target) => {
        const { self, partner } = getCouple();
        coupleTransition = null;
        standUpFromLounge(false);
        propsRef.current.onMovingIntoPlaceChange?.(false);
        focusMode = { kind: 'none' };
        if (target === 'entrance') {
          self.state.x = -0.75;
          self.state.z = 10.6;
          self.state.yaw = Math.PI;
          camYaw = 0;
        } else if (target === 'plaque') {
          self.state.x = -0.5;
          self.state.z = 5.55;
          self.state.yaw = Math.PI;
          camYaw = 0;
        } else {
          self.state.x = -0.6;
          self.state.z = -18.8;
          self.state.yaw = Math.PI;
          camYaw = 0;
        }
        if (!propsRef.current.isLiveConnected) {
          partner.state.x = self.state.x + 0.95;
          partner.state.z = self.state.z;
          partner.state.yaw = Math.PI;
        }
      },
      focusArtwork: (artworkId) => {
        const handle = museum.artworkHandles.get(artworkId);
        if (handle) {
          focusMode = {
            kind: 'artwork',
            pos: handle.viewPoint,
            look: handle.lookTarget,
          };
        }
      },
      clearFocus: () => {
        focusMode = { kind: 'none' };
      },
      startProposalCelebration: () => {
        standUpFromLounge(false);
        particles.startMuseumShower(
          (iqbal.state.x + afrin.state.x) * 0.5,
          (iqbal.state.z + afrin.state.z) * 0.5,
        );
        startCouplePoseTransition('celebrate', 0.41);
      },
      updateRemoteAvatar: (snap) => {
        const target = snap.role === 'iqbal' ? iqbal : afrin;
        target.state.x = snap.x;
        target.state.z = snap.z;
        target.state.yaw = snap.yaw;
        target.state.isMoving = snap.isMoving;
        target.state.emote = snap.emote;
        if (isSeatedEmote(snap.emote)) {
          syncLoungeMode(loungeModeForEmote(snap.emote));
        } else if (!isSeatedEmote(iqbal.state.emote) && !isSeatedEmote(afrin.state.emote)) {
          syncLoungeMode('default');
        }
      },
      emitHeartsAtCouple: () => {
        particles.emitHeartBurst(
          (iqbal.state.x + afrin.state.x) / 2,
          1.7,
          (iqbal.state.z + afrin.state.z) / 2,
          14,
        );
      },
      refreshBranding: (branding) => {
        const nextStyle = branding.plaqueStyle ?? propsRef.current.plaqueStyle;
        museum.updateDedicationPlaque(
          branding.herName,
          branding.myName,
          branding.dedicationMessage,
          branding.museumName,
          nextStyle,
        );
        museum.updateAllPlacards(artworksRef.current, nextStyle);
        museum.proposalScreenCanvas.setCustomContent(
          branding.proposalQuestion,
          branding.herName,
          branding.myName,
        );
      },
    };

    const projectToScreen = (
      anchor: THREE.Object3D,
      el: HTMLDivElement | null,
      viewW: number,
      viewH: number,
    ) => {
      if (!el) return;
      anchor.getWorldPosition(_projVec);
      _projVec.project(camera);
      const visible = _projVec.z < 1 && _projVec.z > -1;
      if (!visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }
      const sx = ((_projVec.x + 1) / 2) * viewW;
      const sy = (-(_projVec.y - 1) / 2) * viewH;
      el.style.opacity = '1';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let screenRedrawAcc = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      const { self, partner } = getCouple();
      const isCarrying =
        !propsRef.current.isLiveConnected &&
        (iqbal.state.emote === 'carry' || afrin.state.emote === 'carry');
      // When Iqbal is carrying Afrin, user input drives Iqbal smoothly while Afrin rides in his arms
      const activeMover = isCarrying ? iqbal : self;

      // 1. Movement input (WASD / Arrow keys + Mobile Virtual Joystick)
      let moveForward = 0;
      let moveRight = 0;
      if (keys['KeyW'] || keys['ArrowUp']) moveForward += 1;
      if (keys['KeyS'] || keys['ArrowDown']) moveForward -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) moveRight += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) moveRight -= 1;

      const joy = joystickVecRef.current;
      if (Math.abs(joy.x) > 0.08 || Math.abs(joy.y) > 0.08) {
        moveRight += joy.x;
        moveForward += -joy.y; // up on screen is negative y
      }

      const inputLen = Math.hypot(moveForward, moveRight);
      if (inputLen > 0.05) {
        focusMode = { kind: 'none' };
        if (coupleTransition) {
          coupleTransition = null;
          propsRef.current.onMovingIntoPlaceChange?.(false);
        }
        if (
          seatingTransition !== null ||
          isSeatedEmote(iqbal.state.emote) ||
          isSeatedEmote(afrin.state.emote)
        ) {
          standUpFromLounge(true);
        }
        if (propsRef.current.guidedTourActive) {
          propsRef.current.onGuidedTourEnd();
        }
        // Preserve 'carry' while walking so Iqbal carries Afrin down the gallery!
        if (activeMover.state.emote !== 'idle' && activeMover.state.emote !== 'carry') {
          activeMover.state.emote = 'idle';
          if (!propsRef.current.isLiveConnected) partner.state.emote = 'idle';
        }

        const nf = moveForward / Math.max(1, inputLen);
        const nr = moveRight / Math.max(1, inputLen);

        // Camera-relative horizontal movement
        _forwardVec.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
        _rightVec.set(Math.cos(camYaw), 0, -Math.sin(camYaw));

        const speed = isCarrying ? 3.25 : 3.85;
        const vx = (_forwardVec.x * nf + _rightVec.x * nr) * speed;
        const vz = (_forwardVec.z * nf + _rightVec.z * nr) * speed;

        const nextPos = clampMuseumPosition(
          activeMover.state.x + vx * delta,
          activeMover.state.z + vz * delta,
        );
        activeMover.state.x = nextPos.x;
        activeMover.state.z = nextPos.z;
        activeMover.state.yaw = Math.atan2(vx, vz);
        activeMover.state.isMoving = true;
      } else if (propsRef.current.guidedTourActive) {
        if (!wasTourActive) {
          wasTourActive = true;
          tourIdx = 0;
          tourPauseTimer = 0;
          focusMode = { kind: 'none' };
          standUpFromLounge(true);
        }
        const stop = tourStops[tourIdx];
        if (stop) {
          const dx = stop.x - activeMover.state.x;
          const dz = stop.z - activeMover.state.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.28) {
            const step = Math.min(dist, 3.1 * delta);
            const nx = activeMover.state.x + (dx / dist) * step;
            const nz = activeMover.state.z + (dz / dist) * step;
            const clamped = clampMuseumPosition(nx, nz);
            activeMover.state.x = clamped.x;
            activeMover.state.z = clamped.z;
            activeMover.state.yaw = Math.atan2(dx, dz);
            activeMover.state.isMoving = true;
            const desiredCamYaw = Math.atan2(-dx, -dz);
            let yDiff = desiredCamYaw - camYaw;
            while (yDiff > Math.PI) yDiff -= Math.PI * 2;
            while (yDiff < -Math.PI) yDiff += Math.PI * 2;
            camYaw += yDiff * (1 - Math.exp(-2.8 * delta));
          } else {
            activeMover.state.isMoving = false;
            let yDiff = stop.yaw - camYaw;
            while (yDiff > Math.PI) yDiff -= Math.PI * 2;
            while (yDiff < -Math.PI) yDiff += Math.PI * 2;
            camYaw += yDiff * (1 - Math.exp(-3.4 * delta));
            tourPauseTimer += delta;
            if (tourPauseTimer >= stop.pause) {
              tourPauseTimer = 0;
              if (stop.isFinale) {
                propsRef.current.onGuidedTourEnd();
                propsRef.current.onProposalScreenClick();
              } else {
                tourIdx++;
              }
            }
          }
        }
      } else {
        wasTourActive = false;
        activeMover.state.isMoving = false;
      }

      // 2. Emote timer decay (unless accepted celebration)
      if (activeEmoteTimer > 0) {
        activeEmoteTimer -= delta;
        if (activeEmoteTimer <= 0 && !propsRef.current.proposalAccepted) {
          iqbal.state.emote = 'idle';
          afrin.state.emote = 'idle';
        }
      }

      // 3. Couple pose approach ("Moving into place...") & Seated / Bridal Carry / Walk Together sync
      if (!propsRef.current.isLiveConnected) {
        if (seatingTransition) {
          iqbal.state.walkTogetherLean = 0;
          afrin.state.walkTogetherLean = 0;
          const moveToward = (
            char: CoupleAvatarRig,
            tx: number,
            tz: number,
          ): boolean => {
            const dx = tx - char.state.x;
            const dz = tz - char.state.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 0.14) {
              const step = Math.min(dist, 4.1 * delta);
              char.state.x += (dx / dist) * step;
              char.state.z += (dz / dist) * step;
              char.state.yaw = Math.atan2(dx, dz);
              char.state.isMoving = true;
              return false;
            }
            char.state.x = tx;
            char.state.z = tz;
            char.state.isMoving = false;
            return true;
          };
          const boyArrived = moveToward(iqbal, BISTRO_SEATS.boy.x, BISTRO_SEATS.boy.z);
          const girlArrived = moveToward(afrin, BISTRO_SEATS.girl.x, BISTRO_SEATS.girl.z);
          if (boyArrived && girlArrived) {
            seatAvatarsInLounge(seatingTransition);
          }
        } else if (coupleTransition) {
          iqbal.state.walkTogetherLean = 0;
          afrin.state.walkTogetherLean = 0;
          const anchorChar = coupleTransition.kind === 'carry' ? iqbal : self;
          const moverChar = coupleTransition.kind === 'carry' ? afrin : partner;
          const goalAngle = anchorChar.state.yaw;
          const desired = clampMuseumPosition(
            anchorChar.state.x + Math.sin(goalAngle) * coupleTransition.targetSpacing,
            anchorChar.state.z + Math.cos(goalAngle) * coupleTransition.targetSpacing,
          );
          const dx = desired.x - moverChar.state.x;
          const dz = desired.z - moverChar.state.z;
          const dist = Math.hypot(dx, dz);

          if (dist > 0.12) {
            const step = Math.min(dist, 4.15 * delta);
            moverChar.state.x += (dx / dist) * step;
            moverChar.state.z += (dz / dist) * step;
            moverChar.state.yaw = Math.atan2(dx, dz);
            moverChar.state.isMoving = true;
          } else {
            moverChar.state.x = desired.x;
            moverChar.state.z = desired.z;
            moverChar.state.isMoving = false;
            const kind = coupleTransition.kind;
            coupleTransition = null;
            finalizeCouplePose(kind);
          }
        } else if (isSeatedEmote(iqbal.state.emote)) {
          iqbal.state.walkTogetherLean = 0;
          afrin.state.walkTogetherLean = 0;
          iqbal.state.isMoving = false;
          afrin.state.isMoving = false;
        } else if (iqbal.state.emote === 'carry') {
          iqbal.state.walkTogetherLean = 0;
          afrin.state.walkTogetherLean = 0;
          // Girl sits safely in front of Boy's waist/chest (x = +0.06, z = +0.42, zero stomach/hip clipping)
          const iqYaw = iqbal.group.rotation.y;
          const targetX = iqbal.state.x + Math.cos(iqYaw) * 0.06 + Math.sin(iqYaw) * 0.42;
          const targetZ = iqbal.state.z - Math.sin(iqYaw) * 0.06 + Math.cos(iqYaw) * 0.42;
          afrin.state.x = THREE.MathUtils.damp(afrin.state.x, targetX, 28, delta);
          afrin.state.z = THREE.MathUtils.damp(afrin.state.z, targetZ, 28, delta);
          afrin.state.yaw = iqYaw;
          afrin.group.rotation.y = iqYaw;
          afrin.state.isMoving = false;
          afrin.state.emote = 'carry';
        } else if (propsRef.current.walkTogether && self.state.emote === 'idle') {
          // Partner is placed on self's +X (left), so self leans slightly left (-Z rot) & partner leans slightly right (+Z rot)
          self.state.walkTogetherLean = -0.055;
          partner.state.walkTogetherLean = 0.065;
          // Companion walks gracefully beside player at ~0.92m offset
          const sideX = Math.cos(self.state.yaw) * 0.92;
          const sideZ = -Math.sin(self.state.yaw) * 0.92;
          const desired = clampMuseumPosition(self.state.x + sideX, self.state.z + sideZ);
          const dx = desired.x - partner.state.x;
          const dz = desired.z - partner.state.z;
          const dist = Math.hypot(dx, dz);

          if (dist > 0.16) {
            const step = Math.min(dist, 3.65 * delta);
            partner.state.x += (dx / dist) * step;
            partner.state.z += (dz / dist) * step;
            partner.state.yaw = Math.atan2(dx, dz);
            partner.state.isMoving = true;
          } else {
            partner.state.isMoving = false;
            partner.state.yaw = self.state.yaw;
          }
        } else {
          iqbal.state.walkTogetherLean = 0;
          afrin.state.walkTogetherLean = 0;
          partner.state.isMoving = false;
        }
      }

      // 4. Emit local state for PeerJS sync
      propsRef.current.onLocalStateEmit(
        self.state.x,
        self.state.z,
        self.state.yaw,
        self.state.isMoving,
        self.state.emote,
      );

      // Check proximity to Proposal Screen at z = -24.4
      const nearFinale = activeMover.state.z < -16.8;
      if (nearFinale !== wasNearFinale) {
        wasNearFinale = nearFinale;
        propsRef.current.onNearProposalScreen(nearFinale);
      }

      // 5. Update 3D character kinematics, toy lighting, dust, particles, and animated proposal screen
      updateAvatarRig(iqbal, delta, elapsed);
      updateAvatarRig(afrin, delta, elapsed);
      updateToyLighting();
      museum.updateDust(elapsed, delta);
      const coupleX = (iqbal.state.x + afrin.state.x) / 2;
      const coupleZ = (iqbal.state.z + afrin.state.z) / 2;
      const dancing = iqbal.state.emote === 'slow_dance' || afrin.state.emote === 'slow_dance';
      if (dancing) {
        danceParticleTimer += delta;
        if (danceParticleTimer >= 0.62) {
          danceParticleTimer = 0;
          particles.emitDanceBurst(coupleX, 1.65, coupleZ, 8);
        }
      } else {
        danceParticleTimer = 0;
      }
      sharedHeart.visible =
        iqbal.state.emote === 'heart_hands' || afrin.state.emote === 'heart_hands';
      sharedHeart.position.set(coupleX, 2.15 + Math.sin(elapsed * 2.2) * 0.045, coupleZ);
      sharedHeart.rotation.y = Math.sin(elapsed * 0.8) * 0.08;
      sharedHeart.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.06);
      roseBouquet.visible =
        iqbal.state.emote === 'give_rose' || afrin.state.emote === 'give_rose';
      roseBouquet.position.set(coupleX, 0.96 + Math.sin(elapsed * 2.5) * 0.025, coupleZ + 0.22);
      roseBouquet.rotation.set(-0.15, Math.sin(elapsed * 1.4) * 0.12, -0.18);
      particles.update(delta, elapsed);

      screenRedrawAcc += delta;
      if (screenRedrawAcc > 0.12) {
        screenRedrawAcc = 0;
        museum.proposalScreenCanvas.draw(elapsed);
      }

      // 6. Smooth damped camera tracking (centers bistro lounge cleanly when seated)
      if (focusMode.kind === 'artwork' || focusMode.kind === 'finale') {
        _camGoalPos.copy(focusMode.pos);
        _camGoalLook.copy(focusMode.look);
      } else {
        const sittingInLounge = isSeatedEmote(iqbal.state.emote) || isSeatedEmote(afrin.state.emote);
        const focusX = sittingInLounge ? BISTRO_SEATS.center.x : activeMover.state.x;
        const focusZ = sittingInLounge ? BISTRO_SEATS.center.z : activeMover.state.z;
        const horizDist = Math.cos(camPitch) * camDist;
        const vertDist = Math.sin(camPitch) * camDist + (sittingInLounge ? 1.32 : 1.45);
        _camGoalPos.set(
          focusX + Math.sin(camYaw) * horizDist,
          Math.max(0.85, vertDist),
          focusZ + Math.cos(camYaw) * horizDist,
        );
        // Keep camera inside gallery walls
        _camGoalPos.x = THREE.MathUtils.clamp(_camGoalPos.x, -7.1, 7.1);
        _camGoalPos.z = THREE.MathUtils.clamp(_camGoalPos.z, -24.0, 14.1);
        _camGoalLook.set(focusX, sittingInLounge ? 1.12 : 1.3, focusZ);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 7.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 7.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 7.5, delta);

      camCurrentLook.x = THREE.MathUtils.damp(camCurrentLook.x, _camGoalLook.x, 8.5, delta);
      camCurrentLook.y = THREE.MathUtils.damp(camCurrentLook.y, _camGoalLook.y, 8.5, delta);
      camCurrentLook.z = THREE.MathUtils.damp(camCurrentLook.z, _camGoalLook.z, 8.5, delta);
      camera.lookAt(camCurrentLook);

      renderer.render(scene, camera);

      // 7. Project floating avatar name tags & speech bubbles
      const cw = container?.clientWidth || window.innerWidth;
      const ch = container?.clientHeight || window.innerHeight;
      projectToScreen(iqbal.headLabelAnchor, iqbalTagRef.current, cw, ch);
      projectToScreen(afrin.headLabelAnchor, afrinTagRef.current, cw, ch);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      particles.dispose();
      disposeAvatars();
      scene.remove(sharedHeart, roseBouquet);
      sharedHeartGeometry.dispose();
      sharedHeartMaterial.dispose();
      stemGeometry.dispose();
      bloomGeometry.dispose();
      bouquetWrap.geometry.dispose();
      bouquetStemMaterial.dispose();
      bouquetRoseMaterial.dispose();
      bouquetWrapMaterial.dispose();
      museum.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      museumRef.current = null;
      bridgeRef.current = null;
    };
  }, [bridgeRef, joystickVecRef]);

  const iqbalBubble = bubbles.find((b) => b.sender === 'iqbal');
  const afrinBubble = bubbles.find((b) => b.sender === 'afrin');

  return (
    <div className="relative w-full h-full overflow-hidden touch-none select-none">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing" />

      {/* Floating 3D-Projected Avatar Labels & Rounded White Speech Bubbles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        <div
          ref={iqbalTagRef}
          className="absolute top-0 left-0 flex flex-col items-center gap-1.5 transition-opacity duration-150"
          style={{ opacity: 0 }}
        >
          {iqbalBubble && (
            <div className="relative max-w-[220px] rounded-2xl bg-white px-3.5 py-1.5 text-center text-xs font-semibold text-[#1c1917] shadow-lg border border-black/8">
              {iqbalBubble.text}
            </div>
          )}
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#161618]/78 px-3 py-0.5 text-[11px] font-medium tracking-wide text-white shadow-sm border border-white/15 whitespace-nowrap">
            <span className="text-[10px] text-[#9bb7e8]" aria-hidden="true">•</span>
            <span>{myName.trim() || 'Boy'}</span>
          </div>
        </div>

        <div
          ref={afrinTagRef}
          className="absolute top-0 left-0 flex flex-col items-center gap-1.5 transition-opacity duration-150"
          style={{ opacity: 0 }}
        >
          {afrinBubble && (
            <div className="relative max-w-[220px] rounded-2xl bg-white px-3.5 py-1.5 text-center text-xs font-semibold text-[#1c1917] shadow-lg border border-black/8">
              {afrinBubble.text}
            </div>
          )}
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#161618]/78 px-3 py-0.5 text-[11px] font-medium tracking-wide text-white shadow-sm border border-white/15 whitespace-nowrap">
            <span className="text-[10px] text-[#f472b6]" aria-hidden="true">•</span>
            <span>{herName.trim() || 'Girl'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
