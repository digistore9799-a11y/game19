import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  FloatingText,
  GameSettings,
  GameState,
  GrassDetail,
  InteractionTarget,
  ItemId,
  Particle,
  Projectile,
  RegionId,
  ResolvedGraphicsQuality,
  ShockwaveRing,
  StructureType,
} from '../types/game';
import { canPlaceStructure, getEffectiveDarkness } from '../utils/gameSimulation';
import {
  fromThreeX,
  fromThreeY,
  getRegionColorPalette,
  getTerrainHeight,
  getWalkableHeight,
  toThreeX,
  toThreeZ,
} from '../three/terrain';
import {
  buildRegionEnvironment,
  buildToolMesh,
  createAnimalMesh,
  createEnemyMesh,
  createHeroMesh,
  createResourceNodeMesh,
  createSharedMaterials,
  createStructureMesh,
  disposeObjectTree,
  EnemyVisualRefs,
  HeroVisualRefs,
  RegionEnvironmentBundle,
  SharedMaterials,
  StructureVisualRefs,
  updateToolAnimation,
} from '../three/world3d';
import {
  buildPalaces3D,
  getPalaceAt,
  PALACE_FLOOR_HEIGHT_M,
  PalaceRenderHandle,
} from '../three/palaces';

export interface CameraBasis {
  forwardX: number;
  forwardY: number;
  rightX: number;
  rightY: number;
}

interface GameCanvas3DProps {
  gameState: GameState;
  buildModeStructure: StructureType | null;
  buildPreviewPos: { x: number; y: number };
  onMoveBuildPreview: (pos: { x: number; y: number }) => void;
  nearestTarget: InteractionTarget | null;
  particles: Particle[];
  floatingTexts: FloatingText[];
  shockwaves: ShockwaveRing[];
  projectiles: Projectile[];
  shakeIntensity: number;
  settings: GameSettings;
  graphicsQuality: ResolvedGraphicsQuality;
  isAiming?: boolean;
  bowCharge?: number;
  reloadProgress?: number;
  recoilRef?: React.MutableRefObject<number>;
  cameraYawRef: React.MutableRefObject<number>;
  cameraPitchRef: React.MutableRefObject<number>;
  cameraBasisRef: React.MutableRefObject<CameraBasis>;
  onCanvasTapWorld: (worldX: number, worldY: number) => void;
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _camDir = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _lookTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _colorDaySky = new THREE.Color();
const _colorNightSky = new THREE.Color('#091020');
const _colorDuskSky = new THREE.Color('#d97a54');
const _colorScratch = new THREE.Color();
const _sunColorDay = new THREE.Color('#fff5dd');
const _sunColorDusk = new THREE.Color('#ff9b52');
const _sunColorMoon = new THREE.Color('#8cb5f5');
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    return /SwiftShader|llvmpipe|softpipe|Software Rasterizer|Microsoft Basic Render/i.test(
      rendererStr
    );
  } catch {
    return false;
  }
}

export const GameCanvas3D: React.FC<GameCanvas3DProps> = ({
  gameState,
  buildModeStructure,
  buildPreviewPos,
  onMoveBuildPreview,
  nearestTarget,
  particles,
  floatingTexts,
  shockwaves,
  projectiles,
  shakeIntensity,
  settings,
  graphicsQuality,
  isAiming = false,
  bowCharge = 0,
  reloadProgress = 0,
  recoilRef,
  cameraYawRef,
  cameraPitchRef,
  cameraBasisRef,
  onCanvasTapWorld,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const floatContainerRef = useRef<HTMLDivElement | null>(null);

  // Live prop refs so the WebGL loop always reads fresh state without re-mounting
  const propsRef = useRef({
    gameState,
    buildModeStructure,
    buildPreviewPos,
    nearestTarget,
    particles,
    floatingTexts,
    shockwaves,
    projectiles,
    shakeIntensity,
    settings,
    graphicsQuality,
    isAiming,
    bowCharge,
    reloadProgress,
    onMoveBuildPreview,
    onCanvasTapWorld,
  });
  propsRef.current = {
    gameState,
    buildModeStructure,
    buildPreviewPos,
    nearestTarget,
    particles,
    floatingTexts,
    shockwaves,
    projectiles,
    shakeIntensity,
    settings,
    graphicsQuality,
    isAiming,
    bowCharge,
    reloadProgress,
    onMoveBuildPreview,
    onCanvasTapWorld,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    // 1. Renderer + GPU Probe
    const renderer = new THREE.WebGLRenderer({
      antialias: propsRef.current.graphicsQuality !== 'low',
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = detectSoftwareGl(renderer.getContext());
    const computePixelRatio = (q: ResolvedGraphicsQuality, scale: number) => {
      const baseCap = isSoftwareGl ? 1 : q === 'ultra' ? 2 : q === 'high' ? 1.5 : 1.25;
      const effScale = isSoftwareGl ? Math.min(1, scale) : scale;
      return Math.max(0.5, Math.min(2.25, (window.devicePixelRatio || 1) * effScale, baseCap * effScale));
    };
    let appliedQuality: ResolvedGraphicsQuality = propsRef.current.graphicsQuality;
    let appliedResScale = propsRef.current.settings.resolutionScale ?? 1.0;
    let appliedShadowQuality =
      propsRef.current.settings.shadowQuality ??
      (propsRef.current.settings.dynamicShadows === false ? 'off' : 'medium');

    renderer.setPixelRatio(computePixelRatio(appliedQuality, appliedResScale));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl && appliedShadowQuality !== 'off';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // 2. Scene, Camera, PMREM IBL & Fog
    const scene = new THREE.Scene();
    const initialCamMode = propsRef.current.settings.cameraMode || 'third_person';
    const baseFovSetting = propsRef.current.settings.cameraFov ?? 66;
    const initialFov =
      initialCamMode === 'first_person'
        ? Math.min(92, baseFovSetting + 8)
        : initialCamMode === 'third_person'
        ? baseFovSetting
        : Math.max(42, baseFovSetting - 14);
    const camera = new THREE.PerspectiveCamera(initialFov, width / height, 0.25, 560);
    scene.add(camera);

    // First-Person FPS Held Tool / Weapon Viewmodel attached to camera
    const fpRig = new THREE.Group();
    fpRig.visible = false;
    const fpToolMount = new THREE.Group();
    fpToolMount.position.set(0.46, -0.46, -0.76);
    fpToolMount.rotation.set(-0.35, -0.22, 0.14);
    fpToolMount.scale.setScalar(0.55);
    fpRig.add(fpToolMount);
    camera.add(fpRig);
    let fpEquippedTool: ItemId | null = null;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.68;
    roomEnv.dispose();

    const fog = new THREE.FogExp2('#9dd6ec', 0.0046);
    scene.fog = fog;
    scene.background = new THREE.Color('#8ecae6');

    // 3. Atmospheric Gradient Sky Dome + Sun & Moon Discs + Drifting Clouds
    const skyUniforms = {
      uTopColor: { value: new THREE.Color('#2577c9') },
      uHorizonColor: { value: new THREE.Color('#a8def4') },
    };
    const skyDomeGeo = new THREE.SphereGeometry(340, 28, 18);
    const skyDomeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vLocalDir;
        void main() {
          vLocalDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        varying vec3 vLocalDir;
        void main() {
          float h = clamp(vLocalDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.58));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    scene.add(skyDome);

    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(8.5, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#fff3b0', fog: false })
    );
    scene.add(sunDisc);

    const moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(6.2, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#dbeafe', fog: false })
    );
    scene.add(moonDisc);

    // Volumetric soft cloud puffs high in sky
    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.95,
      transparent: true,
      opacity: 0.78,
      fog: false,
    });
    const cloudSeeds: { angle: number; radius: number; y: number; speed: number; scale: number }[] = [];
    for (let c = 0; c < 14; c++) {
      const puffGroup = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2 - p * 0.6, 1), cloudMat);
        puff.position.set((p - 1) * 4.4, (p % 2) * 1.1, (p === 1 ? 1.4 : -0.6));
        puff.scale.set(1.35, 0.62, 1.05);
        puffGroup.add(puff);
      }
      cloudGroup.add(puffGroup);
      cloudSeeds.push({
        angle: (c / 14) * Math.PI * 2,
        radius: 95 + (c % 4) * 35,
        y: 62 + (c % 3) * 14,
        speed: 0.008 + (c % 3) * 0.003,
        scale: 0.9 + (c % 4) * 0.28,
      });
    }
    scene.add(cloudGroup);

    // 4. Three-point + Hemisphere Lighting + Dynamic Sun/Moon + Palace Indoor Fill
    const hemiLight = new THREE.HemisphereLight('#c7ebff', '#3a5a2c', 0.96);
    scene.add(hemiLight);

    const getShadowRes = (sq: string) =>
      isSoftwareGl ? 512 : sq === 'high' ? 2048 : sq === 'low' ? 512 : 1024;
    const sunShadowRes = getShadowRes(appliedShadowQuality);
    const sunLight = new THREE.DirectionalLight('#fff6e0', 2.35);
    sunLight.castShadow = renderer.shadowMap.enabled;
    sunLight.shadow.mapSize.set(sunShadowRes, sunShadowRes);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 175;
    const scBound = 46;
    sunLight.shadow.camera.left = -scBound;
    sunLight.shadow.camera.right = scBound;
    sunLight.shadow.camera.top = scBound;
    sunLight.shadow.camera.bottom = -scBound;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight('#93c5fd', 0.48);
    rimLight.position.set(-40, 26, -35);
    scene.add(rimLight);

    const indoorFillLight = new THREE.PointLight('#ffe2a8', 0, 28, 1.15);
    scene.add(indoorFillLight);

    // Starry Sky Dome (visible during dusk/night)
    const starCount = 520;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 210;
      starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r;
      starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#fffbeb',
      size: 1.35,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const starDome = new THREE.Points(starGeo, starMat);
    scene.add(starDome);

    // 5. Optional Postprocessing Bloom (Real GPU only)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.28, 0.45, 0.88);
      composer.addPass(bloomPass);
    }

    // 6. Shared Materials, Dual Palaces & World Entity Registries
    const shared: SharedMaterials = createSharedMaterials(
      renderer.capabilities.getMaxAnisotropy(),
      appliedQuality === 'low' ? 256 : 512
    );
    let activeRegion: RegionId | null = null;
    let activeGrassSetting: GrassDetail = propsRef.current.settings.grassDetail || 'extreme';
    let activeWaterSetting = propsRef.current.settings.waterEffects !== false;
    let envBundle: RegionEnvironmentBundle | null = null;
    let palaceHandle: PalaceRenderHandle | null = null;
    let palaceBuiltQuality: ResolvedGraphicsQuality | null = null;
    let palaceBuiltShadow: string | null = null;

    const heroVisual: HeroVisualRefs = createHeroMesh();
    scene.add(heroVisual.root);

    // Target ring highlight under nearest interactable
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 28),
      new THREE.MeshBasicMaterial({
        color: '#f5b82e',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.visible = false;
    scene.add(targetRing);

    // Build mode ghost box
    const buildGhostMat = new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#22c55e',
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.55,
    });
    const buildGhost = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 3.8), buildGhostMat);
    buildGhost.visible = false;
    scene.add(buildGhost);

    const nodeVisuals = new Map<string, THREE.Group>();
    const structureVisuals = new Map<string, StructureVisualRefs>();
    const enemyVisuals = new Map<string, EnemyVisualRefs>();
    const animalVisuals = new Map<string, THREE.Group>();
    const projectileVisuals = new Map<string, THREE.Mesh>();
    const shockwaveVisuals = new Map<string, THREE.Mesh>();

    // Weather 3D particle system
    const weatherCount = isSoftwareGl ? 220 : 650;
    const weatherPositions = new Float32Array(weatherCount * 3);
    for (let i = 0; i < weatherCount; i++) {
      weatherPositions[i * 3] = (Math.random() - 0.5) * 65;
      weatherPositions[i * 3 + 1] = Math.random() * 28;
      weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 65;
    }
    const weatherGeo = new THREE.BufferGeometry();
    weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPositions, 3));
    const weatherMat = new THREE.PointsMaterial({
      color: '#bde8ff',
      size: 0.24,
      transparent: true,
      opacity: 0.72,
    });
    const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    weatherPoints.visible = false;
    scene.add(weatherPoints);

    // Burst 3D particle system
    const maxBurst = 120;
    const burstPositions = new Float32Array(maxBurst * 3);
    const burstColors = new Float32Array(maxBurst * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
    burstGeo.setAttribute('color', new THREE.BufferAttribute(burstColors, 3));
    const burstMat = new THREE.PointsMaterial({
      size: 0.36,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    burstPoints.frustumCulled = false;
    scene.add(burstPoints);

    const clearDynamicEntityMaps = () => {
      nodeVisuals.forEach((m) => {
        scene.remove(m);
        disposeObjectTree(m);
      });
      nodeVisuals.clear();
      structureVisuals.forEach((s) => {
        scene.remove(s.root);
        disposeObjectTree(s.root);
      });
      structureVisuals.clear();
      enemyVisuals.forEach((e) => {
        scene.remove(e.root);
        disposeObjectTree(e.root);
      });
      enemyVisuals.clear();
      animalVisuals.forEach((a) => {
        scene.remove(a);
        disposeObjectTree(a);
      });
      animalVisuals.clear();
    };

    const rebuildEnvironmentIfNeeded = (
      region: RegionId,
      grassDetail: GrassDetail,
      waterEffects: boolean,
      quality: ResolvedGraphicsQuality,
      shadowQ: string
    ) => {
      if (
        activeRegion !== region ||
        activeGrassSetting !== grassDetail ||
        activeWaterSetting !== waterEffects ||
        !envBundle
      ) {
        if (envBundle) {
          scene.remove(envBundle.group);
          envBundle.dispose();
          envBundle = null;
        }
        if (activeRegion !== region) {
          clearDynamicEntityMaps();
        }
        activeRegion = region;
        activeGrassSetting = grassDetail;
        activeWaterSetting = waterEffects;
        envBundle = buildRegionEnvironment(region, grassDetail, waterEffects, shared);
        scene.add(envBundle.group);
      }

      // Mount or rebuild the two Explorable Luxury Palaces on Main Region
      const shouldHavePalaces = region === 'main';
      if (!shouldHavePalaces && palaceHandle) {
        scene.remove(palaceHandle.group);
        palaceHandle.dispose();
        palaceHandle = null;
      } else if (
        shouldHavePalaces &&
        (!palaceHandle || palaceBuiltQuality !== quality || palaceBuiltShadow !== shadowQ)
      ) {
        if (palaceHandle) {
          scene.remove(palaceHandle.group);
          palaceHandle.dispose();
          palaceHandle = null;
        }
        const effectiveShadow =
          shadowQ === 'off' || shadowQ === 'low' || shadowQ === 'medium' || shadowQ === 'high'
            ? shadowQ
            : 'medium';
        palaceHandle = buildPalaces3D({
          quality,
          shadowQuality: effectiveShadow,
        });
        palaceBuiltQuality = quality;
        palaceBuiltShadow = shadowQ;
        scene.add(palaceHandle.group);
      }
    };

    // Initial region & camera snap
    const initState = propsRef.current.gameState;
    const initReg = initState.activeRegion || 'main';
    rebuildEnvironmentIfNeeded(
      initReg,
      propsRef.current.settings.grassDetail || 'extreme',
      propsRef.current.settings.waterEffects !== false,
      appliedQuality,
      appliedShadowQuality
    );
    const initH = getWalkableHeight(
      initState.player.x,
      initState.player.y,
      initReg,
      initState.player.elevation || 0
    );
    const initYaw = cameraYawRef.current;
    const initPitch = cameraPitchRef.current;
    const initZoom = propsRef.current.settings.cameraZoom || 1.0;
    const initX3 = toThreeX(initState.player.x);
    const initZ3 = toThreeZ(initState.player.y);
    const camPosCur = new THREE.Vector3();
    const camTargetCur = new THREE.Vector3();
    if (initialCamMode === 'first_person') {
      const eyeY = initH + 2.35;
      camPosCur.set(initX3, eyeY, initZ3);
      camTargetCur.set(
        initX3 - Math.sin(initYaw) * Math.cos(initPitch) * 16,
        eyeY + Math.sin(initPitch) * 14,
        initZ3 - Math.cos(initYaw) * Math.cos(initPitch) * 16
      );
    } else if (initialCamMode === 'third_person') {
      const dist = 8.6 / initZoom;
      const rightX = Math.cos(initYaw);
      const rightZ = -Math.sin(initYaw);
      const pivotY = initH + 2.6;
      const horizDist = dist * Math.cos(initPitch * 0.7);
      const vertOffset = 2.1 - Math.sin(initPitch) * dist * 0.65;
      camPosCur.set(
        initX3 + Math.sin(initYaw) * horizDist + rightX * 0.68,
        pivotY + vertOffset,
        initZ3 + Math.cos(initYaw) * horizDist + rightZ * 0.68
      );
      camTargetCur.set(
        initX3 - Math.sin(initYaw) * Math.cos(initPitch) * 16 + rightX * 0.28,
        pivotY + Math.sin(initPitch) * 14,
        initZ3 - Math.cos(initYaw) * Math.cos(initPitch) * 16 + rightZ * 0.28
      );
    } else {
      const dist = 21.0 / initZoom;
      camPosCur.set(
        initX3 + Math.sin(initYaw) * dist,
        initH + 15.5 / initZoom,
        initZ3 + Math.cos(initYaw) * dist
      );
      camTargetCur.set(
        initX3 - Math.sin(initYaw) * 3.5,
        initH + 1.5,
        initZ3 - Math.cos(initYaw) * 3.5
      );
    }
    camera.position.copy(camPosCur);
    camera.lookAt(camTargetCur);

    // 6. Pointer 360° Free-Look (Yaw + Pitch) & Ground Raycasting Handlers
    let dragPointerId: number | null = null;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let movedDragDist = 0;

    const projectScreenToWorld = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      const gs = propsRef.current.gameState;
      const reg = gs.activeRegion || 'main';
      const playerElev = getWalkableHeight(gs.player.x, gs.player.y, reg, gs.player.elevation || 0);
      _groundPlane.constant = -playerElev;
      _raycaster.setFromCamera(_ndc, camera);
      if (_raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        return {
          wx: fromThreeX(_hitPoint.x),
          wy: fromThreeY(_hitPoint.z),
        };
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (dragPointerId !== null) return;
      dragPointerId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      movedDragDist = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (dragPointerId === e.pointerId) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        movedDragDist += Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY);
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        const baseSens = propsRef.current.settings.lookSensitivity ?? 1.0;
        const aimMult = propsRef.current.isAiming ? (propsRef.current.settings.aimSensitivity ?? 0.65) : 1.0;
        const sens = baseSens * aimMult;
        const yDir = propsRef.current.settings.invertLookY ? 1 : -1;
        if (Math.abs(dx) > 0.3) {
          cameraYawRef.current -= dx * 0.0062 * sens;
        }
        if (Math.abs(dy) > 0.3) {
          cameraPitchRef.current = THREE.MathUtils.clamp(
            cameraPitchRef.current + dy * 0.0046 * sens * yDir,
            -0.68,
            0.52
          );
        }
      }
      if (propsRef.current.buildModeStructure) {
        const worldPos = projectScreenToWorld(e.clientX, e.clientY);
        if (worldPos) {
          propsRef.current.onMoveBuildPreview({
            x: Math.round(worldPos.wx),
            y: Math.round(worldPos.wy),
          });
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragPointerId === e.pointerId) {
        dragPointerId = null;
        if (movedDragDist < 12) {
          const worldPos = projectScreenToWorld(e.clientX, e.clientY);
          if (worldPos) {
            if (propsRef.current.buildModeStructure) {
              propsRef.current.onMoveBuildPreview({
                x: Math.round(worldPos.wx),
                y: Math.round(worldPos.wy),
              });
            } else {
              propsRef.current.onCanvasTapWorld(worldPos.wx, worldPos.wy);
            }
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // ResizeObserver
    const ro = new ResizeObserver(() => {
      const nw = Math.max(container.clientWidth, 320);
      const nh = Math.max(container.clientHeight, 240);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      if (composer) composer.setSize(nw, nh);
    });
    ro.observe(container);

    // 7. Main 3D Render Loop
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let alive = true;

    const animate = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const {
        gameState: gs,
        buildModeStructure: bStruct,
        buildPreviewPos: bPos,
        nearestTarget: nTarget,
        particles: ptList,
        floatingTexts: ftList,
        shockwaves: swList,
        projectiles: projList,
        shakeIntensity: shake,
        settings: curSettings,
        graphicsQuality: curQuality,
        isAiming: aimingNow,
        bowCharge: curBowCharge,
        reloadProgress: curReloadProg,
      } = propsRef.current;

      // Decay weapon recoil ref smoothly
      const recoilVal = recoilRef ? recoilRef.current : 0;
      if (recoilRef && recoilRef.current > 0) {
        recoilRef.current = Math.max(0, recoilRef.current - dt * 6.5);
      }

      // Live Graphics Preset, Resolution Scale & Shadow Quality Updates
      const curResScale = curSettings.resolutionScale ?? 1.0;
      const curShadowQ =
        curSettings.shadowQuality ??
        (curSettings.dynamicShadows === false ? 'off' : 'medium');
      if (curQuality !== appliedQuality || Math.abs(curResScale - appliedResScale) > 0.01) {
        appliedQuality = curQuality;
        appliedResScale = curResScale;
        renderer.setPixelRatio(computePixelRatio(curQuality, curResScale));
        const cwNow = Math.max(container.clientWidth, 320);
        const chNow = Math.max(container.clientHeight, 240);
        renderer.setSize(cwNow, chNow);
        if (composer) composer.setSize(cwNow, chNow);
      }
      if (curShadowQ !== appliedShadowQuality) {
        appliedShadowQuality = curShadowQ;
        const allowShadows = !isSoftwareGl && curShadowQ !== 'off';
        renderer.shadowMap.enabled = allowShadows;
        sunLight.castShadow = allowShadows;
        const sRes = getShadowRes(curShadowQ);
        if (sunLight.shadow.mapSize.x !== sRes) {
          sunLight.shadow.mapSize.set(sRes, sRes);
          sunLight.shadow.map?.dispose();
          sunLight.shadow.map = null;
        }
      }

      const region = gs.activeRegion || 'main';
      const weather = gs.weather || 'clear';
      const grassDetail = curSettings.grassDetail || 'extreme';
      const waterEffects = curSettings.waterEffects !== false;
      rebuildEnvironmentIfNeeded(region, grassDetail, waterEffects, curQuality, curShadowQ);

      // Update environment shaders (water, dual-harmonic wind speed, volcanic glow)
      if (envBundle?.waterUniforms) envBundle.waterUniforms.uTime.value = elapsed;
      if (envBundle?.grassUniforms) {
        envBundle.grassUniforms.uTime.value = elapsed;
        const wMode = curSettings.windStrength || 'breezy';
        envBundle.grassUniforms.uWind.value =
          wMode === 'gale' ? 1.85 : wMode === 'calm' ? 0.45 : 1.05;
      }
      if (envBundle) {
        envBundle.lavaGlowMeshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = 1.45 + Math.sin(elapsed * 3.1) * 0.45;
        });
      }

      // Day/night sky dome, sun & moon orbit, clouds & view-distance atmosphere
      const palette = getRegionColorPalette(region);
      const dayInfo = getEffectiveDarkness(gs.timeOfDay, region, weather);
      const darkT = dayInfo.darknessAlpha;
      _colorDaySky.set(palette.skyHorizon);
      if (gs.timeOfDay >= 0.56 && gs.timeOfDay <= 0.74) {
        const duskMix = Math.sin(((gs.timeOfDay - 0.56) / 0.18) * Math.PI);
        _colorDaySky.lerp(_colorDuskSky, duskMix * 0.68);
      }
      _colorScratch.copy(_colorDaySky).lerp(_colorNightSky, Math.min(0.95, darkT * 1.1));
      (scene.background as THREE.Color).copy(_colorScratch);
      fog.color.copy(_colorScratch);
      skyUniforms.uHorizonColor.value.copy(_colorScratch);
      skyUniforms.uTopColor.value
        .set(palette.skyTop)
        .lerp(_colorNightSky, Math.min(0.95, darkT * 1.12));

      const viewMode = curSettings.viewDistance || 'far';
      const fogDistMult = viewMode === 'crystal' ? 0.45 : viewMode === 'far' ? 0.7 : 1.0;
      const desiredFar = viewMode === 'crystal' ? 720 : viewMode === 'far' ? 540 : 380;
      if (camera.far !== desiredFar) {
        camera.far = desiredFar;
        camera.updateProjectionMatrix();
      }
      fog.density =
        (region === 'sunken_vault'
          ? 0.016
          : weather === 'mist'
          ? 0.0112
          : weather === 'storm'
          ? 0.0086
          : 0.004 + darkT * 0.0038) * fogDistMult;

      const heroX3 = toThreeX(gs.player.x);
      const heroZ3 = toThreeZ(gs.player.y);
      const heroGroundY = getWalkableHeight(
        gs.player.x,
        gs.player.y,
        region,
        gs.player.elevation || 0
      );

      skyDome.position.set(heroX3, 0, heroZ3);
      starMat.opacity = region === 'sunken_vault' ? 0 : Math.max(0, (darkT - 0.32) * 1.6);
      starDome.position.set(heroX3, 0, heroZ3);

      // Sun / Moon directional lighting + Celestial discs + Water reflection sync
      const sunAngle = (gs.timeOfDay - 0.05) * Math.PI * 2;
      const sunHeight = Math.max(14, Math.sin(sunAngle) * 48 + 24);
      const sunOffX = Math.cos(sunAngle) * 52;
      sunLight.position.set(heroX3 + sunOffX, heroGroundY + sunHeight, heroZ3 + 28);
      sunLight.target.position.set(heroX3, heroGroundY, heroZ3);
      sunLight.target.updateMatrixWorld();

      if (envBundle?.waterUniforms) {
        envBundle.waterUniforms.uSkyColor.value.copy(_colorScratch);
        envBundle.waterUniforms.uSunDir.value
          .set(sunOffX, sunHeight, 28)
          .normalize();
      }

      const showCelestial = region !== 'sunken_vault';
      sunDisc.visible = showCelestial && !dayInfo.isNight;
      moonDisc.visible = showCelestial && dayInfo.isNight;
      sunDisc.position.set(heroX3 + sunOffX * 3.8, heroGroundY + sunHeight * 3.1, heroZ3 - 95);
      moonDisc.position.set(heroX3 - sunOffX * 3.2, heroGroundY + 120, heroZ3 - 95);

      cloudGroup.visible = showCelestial && curQuality !== 'low';
      if (cloudGroup.visible) {
        cloudGroup.position.set(heroX3, 0, heroZ3);
        for (let i = 0; i < cloudSeeds.length; i++) {
          const cs = cloudSeeds[i];
          const ang = cs.angle + elapsed * cs.speed;
          const puff = cloudGroup.children[i];
          if (puff) {
            puff.position.set(Math.cos(ang) * cs.radius, cs.y, Math.sin(ang) * cs.radius);
            puff.scale.setScalar(cs.scale);
          }
        }
      }

      // Check whether hero is currently inside or on palace estate
      const palaceCtx = region === 'main' ? getPalaceAt(gs.player.x, gs.player.y) : null;
      const insidePalace = !!palaceCtx?.insideBuilding;

      if (dayInfo.isNight) {
        sunLight.color.copy(_sunColorMoon);
        sunLight.intensity = region === 'sunken_vault' ? 0.58 : 0.94;
        hemiLight.intensity =
          region === 'sunken_vault' ? 0.48 : insidePalace ? 1.18 : 0.46;
      } else {
        const duskFactor = gs.timeOfDay > 0.56 ? Math.min(1, (gs.timeOfDay - 0.56) * 5) : 0;
        sunLight.color.copy(_sunColorDay).lerp(_sunColorDusk, duskFactor);
        sunLight.intensity = Math.max(1.05, 2.55 - darkT * 1.3);
        hemiLight.intensity = insidePalace ? 1.25 : Math.max(0.55, 1.02 - darkT * 0.42);
      }

      // Keep BOTH Palace interiors & grounds brilliantly illuminated at night (and sparkling fountains)
      if (palaceHandle) {
        const nightFactor = Math.min(1, Math.max(0, darkT * 1.35));
        const interiorMult = 0.85 + nightFactor * 0.85;
        const exteriorMult = 0.25 + nightFactor * 1.35;
        for (const l of palaceHandle.interiorLights) {
          l.intensity = 2.45 * interiorMult;
        }
        for (const l of palaceHandle.exteriorLights) {
          l.intensity = 2.15 * exteriorMult;
        }
        for (let i = 0; i < palaceHandle.windowMeshes.length; i++) {
          const mat = palaceHandle.windowMeshes[i].material as THREE.MeshStandardMaterial;
          if (i === 0) mat.emissiveIntensity = 0.4 + nightFactor * 1.15;
        }
        for (const ring of palaceHandle.fountainRings) {
          const s = 0.85 + ((elapsed * 0.9) % 0.45);
          ring.scale.set(s, s, 1);
        }
      }
      indoorFillLight.position.set(heroX3, heroGroundY + 3.1, heroZ3);
      indoorFillLight.intensity = insidePalace ? (dayInfo.isNight ? 2.1 : 0.95) : 0;

      // Sync Hero Explorer mesh + Firearm/Bow 3D animations + dynamic tool/lantern light
      const swimDip = gs.player.isSwimming ? -0.45 : 0;
      const jumpArc =
        gs.player.jumpTimer && gs.player.jumpTimer > 0
          ? Math.sin((gs.player.jumpTimer / 0.42) * Math.PI) * 1.6
          : 0;
      heroVisual.root.position.set(heroX3, heroGroundY + swimDip + jumpArc, heroZ3);
      const yawFace = Math.atan2(gs.player.facingX, gs.player.facingY);
      heroVisual.root.rotation.y = yawFace;
      heroVisual.setToolVisual(gs.player.equippedTool);

      const walkAmp = gs.player.walkPhase > 0 ? Math.sin(gs.player.walkPhase) * 0.55 : 0;
      heroVisual.leftLeg.rotation.x = walkAmp;
      heroVisual.rightLeg.rotation.x = -walkAmp;
      heroVisual.bodyGroup.position.y = Math.abs(Math.cos(gs.player.walkPhase)) * 0.08;

      const isFirearm =
        gs.player.equippedTool === 'flintlock_pistol' ||
        gs.player.equippedTool === 'island_carbine' ||
        gs.player.equippedTool === 'blunderbuss_shotgun';
      const isBow = gs.player.equippedTool === 'hunter_bow';

      if (curReloadProg > 0) {
        // Reload tilt animation
        const tilt = Math.sin(curReloadProg * Math.PI);
        heroVisual.rightArm.rotation.x = -0.35 - tilt * 0.45;
        heroVisual.rightArm.rotation.z = tilt * 0.55;
        heroVisual.leftArm.rotation.x = -0.55 - tilt * 0.4;
      } else if (isFirearm && (aimingNow || recoilVal > 0.02)) {
        heroVisual.rightArm.rotation.x = -0.95 - recoilVal * 0.42;
        heroVisual.rightArm.rotation.z = 0.08;
        heroVisual.leftArm.rotation.x = -0.82;
      } else if (isBow && (curBowCharge > 0.02 || aimingNow)) {
        heroVisual.rightArm.rotation.x = -1.02;
        heroVisual.rightArm.rotation.z = -0.15;
        heroVisual.leftArm.rotation.x = -0.95;
      } else if (gs.player.swingTimer > 0) {
        const swingProg = 1 - gs.player.swingTimer;
        heroVisual.rightArm.rotation.x = -0.9 + Math.sin(swingProg * Math.PI) * 2.1;
        heroVisual.rightArm.rotation.z = Math.sin(swingProg * Math.PI) * 0.6;
        heroVisual.leftArm.rotation.x = walkAmp * 0.4;
        (heroVisual.slashAura.material as THREE.MeshBasicMaterial).opacity =
          gs.player.actionKind === 'attack' && !isFirearm && !isBow
            ? Math.sin(swingProg * Math.PI) * 0.82
            : 0;
        heroVisual.slashAura.rotation.z = swingProg * 2.4;
      } else {
        heroVisual.rightArm.rotation.x = isFirearm ? -0.42 - walkAmp * 0.2 : -walkAmp * 0.5;
        heroVisual.rightArm.rotation.z = 0;
        heroVisual.leftArm.rotation.x = walkAmp * 0.5;
        (heroVisual.slashAura.material as THREE.MeshBasicMaterial).opacity = 0;
      }

      updateToolAnimation(heroVisual.getToolGroup(), curBowCharge, recoilVal);

      const hasLightTool = gs.player.equippedTool === 'torch' || gs.player.equippedTool === 'lantern';
      heroVisual.torchLight.intensity =
        recoilVal > 0.65
          ? 4.2
          : hasLightTool
          ? (gs.player.equippedTool === 'lantern' ? 3.2 : 2.3) + Math.sin(elapsed * 14) * 0.25
          : dayInfo.isNight
          ? 0.9
          : 0;

      // Sync Camera (3rd-Person Action Horizon + ADS + Indoor Roof Clamp, 1st-Person FPS + Viewmodel, or Isometric)
      const camMode = curSettings.cameraMode || 'third_person';
      const camZoom = curSettings.cameraZoom || 1.0;
      const yaw = cameraYawRef.current;
      const pitch = cameraPitchRef.current;

      // Smooth FOV transition per perspective, cameraFov user setting, and ADS aiming zoom
      const baseFov = curSettings.cameraFov ?? 66;
      const aimZoomOffset = aimingNow ? -14 : 0;
      const targetFov =
        camMode === 'first_person'
          ? Math.max(40, Math.min(92, baseFov + 8 + aimZoomOffset))
          : camMode === 'third_person'
          ? Math.max(40, baseFov + aimZoomOffset)
          : Math.max(42, baseFov - 14);
      if (Math.abs(camera.fov - targetFov) > 0.04) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 12, dt);
        camera.updateProjectionMatrix();
      }

      // First-Person Viewmodel Visibility & Tool Swap + Recoil / Reload / Bow Pull Animation
      const isFps = camMode === 'first_person';
      heroVisual.bodyGroup.visible = !isFps;
      fpRig.visible = isFps;
      if (isFps) {
        if (fpEquippedTool !== gs.player.equippedTool) {
          while (fpToolMount.children.length > 0) {
            const old = fpToolMount.children[0];
            fpToolMount.remove(old);
            disposeObjectTree(old);
          }
          fpToolMount.add(buildToolMesh(gs.player.equippedTool));
          fpEquippedTool = gs.player.equippedTool;
        }
        updateToolAnimation(fpToolMount.children[0] as THREE.Group, curBowCharge, recoilVal);

        const bobX = gs.player.walkPhase > 0 ? Math.sin(gs.player.walkPhase) * 0.028 : 0;
        const bobY = gs.player.walkPhase > 0 ? Math.abs(Math.cos(gs.player.walkPhase)) * 0.032 : 0;
        const swingProg = gs.player.swingTimer > 0 ? 1 - gs.player.swingTimer : 0;
        const swingArc =
          !isFirearm && !isBow && gs.player.swingTimer > 0 ? Math.sin(swingProg * Math.PI) : 0;
        const reloadDip = curReloadProg > 0 ? Math.sin(curReloadProg * Math.PI) * 0.28 : 0;
        const adsBlend = aimingNow ? 1 : 0;
        const basePosX = isFirearm || isBow ? THREE.MathUtils.lerp(0.38, 0.14, adsBlend) : 0.46;
        const basePosY = isFirearm || isBow ? THREE.MathUtils.lerp(-0.42, -0.32, adsBlend) : -0.46;
        const basePosZ = isFirearm || isBow ? THREE.MathUtils.lerp(-0.74, -0.58, adsBlend) : -0.76;
        fpToolMount.position.set(
          basePosX + bobX - swingArc * 0.14,
          basePosY - bobY + swingArc * 0.08 - reloadDip,
          basePosZ - swingArc * 0.12 + recoilVal * 0.14
        );
        if (isFirearm || isBow) {
          fpToolMount.rotation.set(
            recoilVal * 0.22 - reloadDip * 1.4,
            isBow ? -0.15 : -0.05,
            reloadDip * 1.2
          );
        } else {
          fpToolMount.rotation.set(
            -0.35 - swingArc * 1.15,
            -0.22 + swingArc * 0.45,
            0.14 + swingArc * 0.4
          );
        }
      }

      if (isFps) {
        const eyeY = heroGroundY + 2.35 + swimDip + jumpArc;
        const cosP = Math.cos(pitch);
        _desiredCamPos.set(heroX3, eyeY, heroZ3);
        _lookTarget.set(
          heroX3 - Math.sin(yaw) * cosP * 16,
          eyeY + Math.sin(pitch) * 14,
          heroZ3 - Math.cos(yaw) * cosP * 16
        );
      } else if (camMode === 'third_person') {
        const baseDistBack = (aimingNow ? 5.2 : 8.6) / camZoom;
        const distBack = insidePalace ? Math.min(baseDistBack, aimingNow ? 2.65 : 3.45) : baseDistBack;
        const shoulderOffset = aimingNow ? 0.95 : 0.68;
        const camRightX = Math.cos(yaw);
        const camRightZ = -Math.sin(yaw);
        const pivotY = heroGroundY + (insidePalace ? 2.05 : 2.6);
        const horizDist = distBack * Math.cos(pitch * 0.7);
        const vertOffset = (insidePalace ? 1.15 : 2.1) - Math.sin(pitch) * distBack * 0.65;
        _desiredCamPos.set(
          heroX3 + Math.sin(yaw) * horizDist + camRightX * shoulderOffset,
          pivotY + vertOffset,
          heroZ3 + Math.cos(yaw) * horizDist + camRightZ * shoulderOffset
        );
        const camTerrainY = getWalkableHeight(
          fromThreeX(_desiredCamPos.x),
          fromThreeY(_desiredCamPos.z),
          region,
          gs.player.elevation || 0
        );
        if (_desiredCamPos.y < camTerrainY + 1.1) {
          _desiredCamPos.y = camTerrainY + 1.1;
        }
        // Keep 3rd-person camera cleanly below palace ceiling/roof so interiors never clip!
        if (insidePalace && palaceCtx) {
          const floorLevel = gs.player.floor || 0;
          const maxCeilY =
            palaceCtx.palace.baseTerrainY +
            (floorLevel === 1 || (gs.player.elevation || 0) > 22
              ? PALACE_FLOOR_HEIGHT_M * 2 - 0.35
              : PALACE_FLOOR_HEIGHT_M - 0.35);
          if (_desiredCamPos.y > maxCeilY) {
            _desiredCamPos.y = maxCeilY;
          }
        }
        const cosP = Math.cos(pitch);
        _lookTarget.set(
          heroX3 - Math.sin(yaw) * cosP * 16 + camRightX * shoulderOffset * 0.42,
          pivotY + Math.sin(pitch) * 14,
          heroZ3 - Math.cos(yaw) * cosP * 16 + camRightZ * shoulderOffset * 0.42
        );
      } else {
        const distBack = 21.0 / camZoom;
        const heightUp = THREE.MathUtils.clamp((15.5 - Math.sin(pitch) * 9.5) / camZoom, 7.0, 26.0);
        _desiredCamPos.set(
          heroX3 + Math.sin(yaw) * distBack,
          heroGroundY + heightUp,
          heroZ3 + Math.cos(yaw) * distBack
        );
        _lookTarget.set(
          heroX3 - Math.sin(yaw) * 3.5,
          heroGroundY + 1.5,
          heroZ3 - Math.cos(yaw) * 3.5
        );
      }

      const posDamp = isFps ? 36 : camMode === 'third_person' ? 16 : 9;
      const targetDamp = isFps ? 42 : camMode === 'third_person' ? 18 : 11;
      camTargetCur.x = THREE.MathUtils.damp(camTargetCur.x, _lookTarget.x, targetDamp, dt);
      camTargetCur.y = THREE.MathUtils.damp(camTargetCur.y, _lookTarget.y, targetDamp, dt);
      camTargetCur.z = THREE.MathUtils.damp(camTargetCur.z, _lookTarget.z, targetDamp, dt);

      camPosCur.x = THREE.MathUtils.damp(camPosCur.x, _desiredCamPos.x, posDamp, dt);
      camPosCur.y = THREE.MathUtils.damp(camPosCur.y, _desiredCamPos.y, posDamp, dt);
      camPosCur.z = THREE.MathUtils.damp(camPosCur.z, _desiredCamPos.z, posDamp, dt);

      const totalShake = shake + recoilVal * 1.4;
      const shakeX = totalShake > 0.05 ? (Math.random() - 0.5) * totalShake * 0.08 : 0;
      const shakeY = totalShake > 0.05 ? (Math.random() - 0.5) * totalShake * 0.08 : 0;
      camera.position.set(camPosCur.x + shakeX, camPosCur.y + shakeY, camPosCur.z);
      camera.lookAt(camTargetCur);

      // Update camera-relative XZ movement basis for App.tsx
      camera.getWorldDirection(_camDir);
      _camDir.y = 0;
      if (_camDir.lengthSq() > 0.0001) {
        _camDir.normalize();
        _camRight.crossVectors(_camDir, _up).normalize();
        cameraBasisRef.current = {
          forwardX: _camDir.x,
          forwardY: _camDir.z,
          rightX: _camRight.x,
          rightY: _camRight.z,
        };
      }

      // Sync Resource Nodes in active region
      const activeNodeIds = new Set<string>();
      for (const node of gs.nodes) {
        if ((node.region || 'main') !== region || node.hp <= 0) continue;
        activeNodeIds.add(node.id);
        let mesh = nodeVisuals.get(node.id);
        if (!mesh) {
          mesh = createResourceNodeMesh(node, shared);
          const nh = getTerrainHeight(node.x, node.y, region);
          mesh.position.set(toThreeX(node.x), Math.max(-0.2, nh), toThreeZ(node.y));
          scene.add(mesh);
          nodeVisuals.set(node.id, mesh);
        }
        // Hit shake wobble & subtle rune spin
        if (node.hitShake > 0) {
          mesh.rotation.z = Math.sin(elapsed * 45) * 0.14 * node.hitShake;
        } else {
          mesh.rotation.z = 0;
        }
        if (node.type === 'waystone' || node.type === 'mist_obelisk') {
          mesh.rotation.y += dt * 0.45;
        }
      }
      nodeVisuals.forEach((mesh, id) => {
        if (!activeNodeIds.has(id)) {
          scene.remove(mesh);
          disposeObjectTree(mesh);
          nodeVisuals.delete(id);
        }
      });

      // Sync Structures (main island)
      const activeStructIds = new Set<string>();
      if (region === 'main') {
        for (const st of gs.structures) {
          activeStructIds.add(st.id);
          let ref = structureVisuals.get(st.id);
          if (!ref) {
            ref = createStructureMesh(st.type, shared);
            const sh = getTerrainHeight(st.x, st.y, 'main');
            ref.root.position.set(toThreeX(st.x), Math.max(0.05, sh), toThreeZ(st.y));
            scene.add(ref.root);
            structureVisuals.set(st.id, ref);
          }
          if (ref.flameMesh) {
            const flicker = 0.85 + Math.sin(elapsed * 11 + st.x) * 0.2;
            ref.flameMesh.scale.set(flicker, 0.9 + Math.cos(elapsed * 15) * 0.25, flicker);
          }
          if (ref.pointLight) {
            ref.pointLight.intensity =
              (st.type === 'campfire' ? 2.4 : 1.6) + Math.sin(elapsed * 9 + st.y) * 0.25;
          }
          if (ref.turretHead) {
            // Rotate arrow tower turret toward closest enemy or patrol scan
            let nearestEnDist = 340;
            let aimAngle: number | null = null;
            for (const en of gs.enemies) {
              if ((en.region || 'main') !== 'main' || en.hp <= 0 || en.respawnTimer > 0) continue;
              const d = Math.hypot(en.x - st.x, en.y - st.y);
              if (d < nearestEnDist) {
                nearestEnDist = d;
                aimAngle = Math.atan2(en.x - st.x, en.y - st.y);
              }
            }
            ref.turretHead.rotation.y =
              aimAngle !== null ? aimAngle : elapsed * 0.9;
          }
        }
      }
      structureVisuals.forEach((ref, id) => {
        if (!activeStructIds.has(id)) {
          scene.remove(ref.root);
          disposeObjectTree(ref.root);
          structureVisuals.delete(id);
        }
      });

      // Sync Animals
      const activeAnimalIds = new Set<string>();
      for (const anim of gs.animals) {
        if ((anim.region || 'main') !== region) continue;
        activeAnimalIds.add(anim.id);
        let mesh = animalVisuals.get(anim.id);
        if (!mesh) {
          mesh = createAnimalMesh(anim.species);
          scene.add(mesh);
          animalVisuals.set(anim.id, mesh);
        }
        const ah = getWalkableHeight(anim.x, anim.y, region);
        mesh.position.set(toThreeX(anim.x), ah + Math.abs(Math.sin(elapsed * 6)) * (anim.vx || anim.vy ? 0.12 : 0), toThreeZ(anim.y));
        if (Math.hypot(anim.vx, anim.vy) > 1) {
          mesh.rotation.y = Math.atan2(anim.vx, anim.vy);
        }
      }
      animalVisuals.forEach((mesh, id) => {
        if (!activeAnimalIds.has(id)) {
          scene.remove(mesh);
          disposeObjectTree(mesh);
          animalVisuals.delete(id);
        }
      });

      // Sync Enemies
      const activeEnemyIds = new Set<string>();
      for (const en of gs.enemies) {
        if ((en.region || 'main') !== region || en.hp <= 0 || en.respawnTimer > 0) continue;
        if (en.nightOnly && !dayInfo.isNight) continue;
        activeEnemyIds.add(en.id);
        let ref = enemyVisuals.get(en.id);
        if (!ref) {
          ref = createEnemyMesh(en.species, en.isLeader);
          scene.add(ref.root);
          enemyVisuals.set(en.id, ref);
        }
        const eh = getWalkableHeight(en.x, en.y, region);
        ref.root.position.set(toThreeX(en.x), eh, toThreeZ(en.y));
        const dx = gs.player.x - en.x;
        const dy = gs.player.y - en.y;
        if (en.aggro) {
          ref.bodyGroup.rotation.y = Math.atan2(dx, dy);
        }
        const ratio = Math.max(0, Math.min(1, en.hp / en.maxHp));
        ref.hpFill.scale.x = Math.max(0.04, ratio);
        ref.hpFill.position.x = -(1 - ratio) * 0.66;
        ref.hpFill.lookAt(camera.position);
        (ref.hpFill.parent?.children[1] as THREE.Mesh)?.lookAt(camera.position);

        // Windup telegraph ring + hit flash
        const wMat = ref.windupRing.material as THREE.MeshBasicMaterial;
        wMat.opacity = en.aiState === 'windup' ? 0.55 + Math.sin(elapsed * 22) * 0.35 : 0;
        const flashAmt = en.hitFlash > 0 ? en.hitFlash : 0;
        ref.hitMeshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat.emissive) {
            mat.emissive.setHex(flashAmt > 0.1 ? 0xffffff : 0x000000);
            mat.emissiveIntensity = flashAmt * 1.4;
          }
        });
      }
      enemyVisuals.forEach((ref, id) => {
        if (!activeEnemyIds.has(id)) {
          scene.remove(ref.root);
          disposeObjectTree(ref.root);
          enemyVisuals.delete(id);
        }
      });

      // Sync 3D Projectiles (Arrows, Bullets & Shotgun Pellets with 3D vertical arc)
      const activeProjIds = new Set<string>();
      for (const proj of projList) {
        activeProjIds.add(proj.id);
        let mesh = projectileVisuals.get(proj.id);
        if (!mesh) {
          const isBulletOrPellet = proj.kind === 'bullet' || proj.kind === 'pellet';
          const geo = isBulletOrPellet
            ? new THREE.CylinderGeometry(
                proj.kind === 'pellet' ? 0.055 : 0.07,
                proj.kind === 'pellet' ? 0.055 : 0.07,
                proj.kind === 'pellet' ? 0.45 : 0.85,
                6
              )
            : new THREE.CylinderGeometry(0.035, 0.045, 1.15, 6);
          geo.rotateX(Math.PI / 2);
          const mat = new THREE.MeshStandardMaterial({
            color: proj.color,
            emissive: proj.color,
            emissiveIntensity: isBulletOrPellet ? 2.4 : 1.3,
          });
          mesh = new THREE.Mesh(geo, mat);
          scene.add(mesh);
          projectileVisuals.set(proj.id, mesh);
        }
        const ph = getWalkableHeight(proj.x, proj.y, region, proj.z || 0);
        mesh.position.set(toThreeX(proj.x), ph + 1.28, toThreeZ(proj.y));
        mesh.rotation.y = Math.atan2(proj.vx, proj.vy);
        if (proj.vz !== undefined) {
          const hSpd = Math.max(1, Math.hypot(proj.vx, proj.vy));
          mesh.rotation.x = -Math.atan2(proj.vz, hSpd);
        }
      }
      projectileVisuals.forEach((mesh, id) => {
        if (!activeProjIds.has(id)) {
          scene.remove(mesh);
          disposeObjectTree(mesh);
          projectileVisuals.delete(id);
        }
      });

      // Sync Shockwave Rings
      const activeSwIds = new Set<string>();
      for (const sw of swList) {
        activeSwIds.add(sw.id);
        let mesh = shockwaveVisuals.get(sw.id);
        if (!mesh) {
          mesh = new THREE.Mesh(
            new THREE.RingGeometry(0.85, 1.0, 28),
            new THREE.MeshBasicMaterial({
              color: sw.color,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.9,
            })
          );
          mesh.rotation.x = -Math.PI / 2;
          scene.add(mesh);
          shockwaveVisuals.set(sw.id, mesh);
        }
        const sh = getWalkableHeight(sw.x, sw.y, region);
        mesh.position.set(toThreeX(sw.x), sh + 0.14, toThreeZ(sw.y));
        mesh.scale.setScalar(Math.max(0.2, sw.radius * 0.05));
        (mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, sw.life);
      }
      shockwaveVisuals.forEach((mesh, id) => {
        if (!activeSwIds.has(id)) {
          scene.remove(mesh);
          disposeObjectTree(mesh);
          shockwaveVisuals.delete(id);
        }
      });

      // Sync 3D Burst Particles (scaled by vfxQuality)
      const vfxQ = curSettings.vfxQuality || 'high';
      const vfxCap = vfxQ === 'low' ? 36 : vfxQ === 'medium' ? 75 : maxBurst;
      const pCount = Math.min(vfxCap, ptList.length);
      for (let i = 0; i < maxBurst; i++) {
        if (i < pCount) {
          const p = ptList[i];
          const ph = getWalkableHeight(p.x, p.y, region, gs.player.elevation || 0);
          burstPositions[i * 3] = toThreeX(p.x);
          burstPositions[i * 3 + 1] = ph + 0.9 + (1 - p.life) * 1.4;
          burstPositions[i * 3 + 2] = toThreeZ(p.y);
          _colorScratch.set(p.color);
          burstColors[i * 3] = _colorScratch.r;
          burstColors[i * 3 + 1] = _colorScratch.g;
          burstColors[i * 3 + 2] = _colorScratch.b;
        } else {
          burstPositions[i * 3 + 1] = -999;
        }
      }
      burstGeo.attributes.position.needsUpdate = true;
      burstGeo.attributes.color.needsUpdate = true;

      // Update Weather 3D Particles
      const showWeather =
        curSettings.weatherParticles !== false &&
        vfxQ !== 'low' &&
        (weather === 'rain' || weather === 'storm' || weather === 'ashfall');
      weatherPoints.visible = showWeather;
      if (showWeather) {
        weatherMat.color.set(weather === 'ashfall' ? '#ff8a65' : '#bde8ff');
        const fallSpeed = weather === 'ashfall' ? 3.5 : 18.0;
        const wAttr = weatherGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < weatherCount; i++) {
          let wy = wAttr.getY(i) - fallSpeed * dt;
          if (wy < 0) wy = 26;
          wAttr.setY(i, wy);
        }
        wAttr.needsUpdate = true;
        weatherPoints.position.set(heroX3, heroGroundY, heroZ3);
      }

      // Target Interaction Ring + Build Mode Preview Ghost
      if (nTarget && !bStruct) {
        const th = getWalkableHeight(nTarget.x, nTarget.y, region, gs.player.elevation || 0);
        targetRing.visible = true;
        targetRing.position.set(toThreeX(nTarget.x), Math.max(0.1, th + 0.14), toThreeZ(nTarget.y));
        const pulse = 1 + Math.sin(elapsed * 5) * 0.12;
        targetRing.scale.setScalar(pulse);
      } else {
        targetRing.visible = false;
      }

      if (bStruct) {
        const check = canPlaceStructure(bStruct, bPos.x, bPos.y, gs);
        const bh = getTerrainHeight(bPos.x, bPos.y, region);
        buildGhost.visible = true;
        buildGhost.position.set(toThreeX(bPos.x), Math.max(0.1, bh) + 1.1, toThreeZ(bPos.y));
        buildGhostMat.color.set(check.valid ? '#4ade80' : '#ef4444');
        buildGhostMat.emissive.set(check.valid ? '#22c55e' : '#dc2626');
      } else {
        buildGhost.visible = false;
      }

      // Project floating damage & resource labels cleanly over 3D world positions
      const floatHost = floatContainerRef.current;
      if (floatHost) {
        const cw = floatHost.clientWidth;
        const ch = floatHost.clientHeight;
        while (floatHost.childElementCount > ftList.length) {
          floatHost.lastElementChild?.remove();
        }
        for (let i = 0; i < ftList.length; i++) {
          const ft = ftList[i];
          let span = floatHost.children[i] as HTMLSpanElement | undefined;
          if (!span) {
            span = document.createElement('span');
            span.className =
              'absolute font-mono font-extrabold text-xs sm:text-sm pointer-events-none select-none whitespace-nowrap -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]';
            floatHost.appendChild(span);
          }
          const fh = getWalkableHeight(ft.x, ft.y, region, gs.player.elevation || 0);
          _projVec.set(toThreeX(ft.x), fh + 2.3 + (1 - ft.life) * 1.8, toThreeZ(ft.y));
          _projVec.project(camera);
          if (_projVec.z > 1) {
            span.style.display = 'none';
          } else {
            span.style.display = 'block';
            span.style.left = `${(_projVec.x * 0.5 + 0.5) * cw}px`;
            span.style.top = `${(-_projVec.y * 0.5 + 0.5) * ch}px`;
            span.style.color = ft.color;
            span.style.opacity = String(Math.max(0, Math.min(1, ft.life)));
            span.textContent = ft.text;
          }
        }
      }

      // Render Frame
      if (composer && curSettings.bloomGlow !== false && vfxQ !== 'low') {
        if (bloomPass) bloomPass.strength = vfxQ === 'high' ? 0.3 : 0.2;
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Software WebGL frame pacing so SwiftShader never stalls browser input
      if (isSoftwareGl) {
        const gl = renderer.getContext();
        const sync = (gl as WebGL2RenderingContext).fenceSync?.(
          (gl as WebGL2RenderingContext).SYNC_GPU_COMMANDS_COMPLETE,
          0
        );
        if (sync) (gl as WebGL2RenderingContext).deleteSync(sync);
        window.setTimeout(() => {
          if (alive) rafId = requestAnimationFrame(animate);
        }, 16);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      clearDynamicEntityMaps();
      if (palaceHandle) palaceHandle.dispose();
      if (envBundle) envBundle.dispose();
      shared.dispose();
      skyDomeGeo.dispose();
      skyDomeMat.dispose();
      sunDisc.geometry.dispose();
      (sunDisc.material as THREE.Material).dispose();
      moonDisc.geometry.dispose();
      (moonDisc.material as THREE.Material).dispose();
      disposeObjectTree(cloudGroup);
      disposeObjectTree(fpRig);
      disposeObjectTree(heroVisual.root);
      targetRing.geometry.dispose();
      (targetRing.material as THREE.Material).dispose();
      buildGhost.geometry.dispose();
      buildGhostMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      weatherGeo.dispose();
      weatherMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
      projectileVisuals.forEach((m) => disposeObjectTree(m));
      shockwaveVisuals.forEach((m) => disposeObjectTree(m));
      if (composer) composer.dispose();
      if (bloomPass) bloomPass.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={mountRef} className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing" />
      <div ref={floatContainerRef} className="pointer-events-none absolute inset-0 overflow-hidden z-10" />
    </div>
  );
};
