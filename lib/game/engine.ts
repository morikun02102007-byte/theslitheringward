import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { BackroomsAudio } from './audio';
import {
  animateCrimsonShark,
  animateFirstPersonHandsRig,
  animateLeviathanEel,
  animatePaperMapRig,
  animatePeripheralGhost,
  animateTwistedNurse,
  createCrimsonShark,
  createFirstPersonHandsRig,
  createJumpscareGrabHands,
  createLeviathanEel,
  createPaperMapRig,
  createPeripheralGhost,
  createTwistedNurse,
  CrimsonSharkRig,
  FirstPersonHandsRig,
  FirstPersonHeldKind,
  FirstPersonInteractKind,
  JumpscareGrabHandsRig,
  LeviathanEelRig,
  PaperMapRig,
  PeripheralGhostRig,
  TwistedNurseRig,
} from './entity';
import {
  CELL_SIZE,
  CHUNK_COUNT,
  CHUNK_SIZE,
  FluorescentCell,
  generateMaze,
  getChunkCoords,
  getNextPathTarget,
  getZoneAtWorld,
  gridToWorld,
  HALF_WORLD,
  hasLineOfSight,
  isFloodedAt,
  isNearCoverProp,
  MAZE_SIZE,
  MazeData,
  PILLAR_HALF,
  resolveCircleCollision,
  WALL_HEIGHT,
  WORLD_SPAN,
  worldToGrid,
} from './maze';
import { I18N } from './i18n';
import { CinemaPostProcessor } from './postprocessing';
import {
  AmbulanceHideZone,
  buildHospitalDoors,
  buildHospitalProps,
  buildOutdoorCompoundProps,
  buildPowerGenerators,
  ChairInstance,
  CompoundMainGateRig,
  createCompoundMainGate,
  createExitDoor,
  createWorldItemBuilder,
  DoorInstance,
  DynamicObstacle,
  ExitDoorRig,
  LockerInstance,
  MirrorInstance,
  PowerGeneratorRig,
  WorldItemInstance,
} from './props';
import {
  createProceduralTextures,
  ensureAoUv1,
  ProceduralTextureSet,
  redrawCompoundPaperMap,
} from './textures';
import {
  DifficultyMode,
  EntityAlertState,
  GamePhase,
  GraphicsQuality,
  HudSnapshot,
  KillerKind,
  Language,
  OpenWorldSaveData,
  PropCollider,
  WorldPoint,
  ZoneId,
} from './types';
import { MultiplayerManager } from './multiplayer';

const TOTAL_KEYS = 3;
const TOTAL_GENERATORS = 3;
const STAND_EYE_HEIGHT = 1.68;
const CROUCH_EYE_HEIGHT = 0.9;
const PLAYER_RADIUS = 0.4;
const EEL_RADIUS = 0.56;
const NURSE_RADIUS = 0.36;
const SHARK_RADIUS = 0.48;
const WALK_SPEED = 3.6;
const CROUCH_SPEED = 2.15;
const SPRINT_SPEED = 6.25;
const BEST_TIME_KEY = 'backrooms_ward_best_time';
const AUTOSAVE_KEY = 'slithering_ward_autosave_v1';

// Pre-allocated math helpers (zero GC inside render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _camUp = new THREE.Vector3();
const _dummy = new THREE.Object3D();

interface LightFixture {
  x: number;
  y?: number;
  z: number;
  color?: number;
  seed: number;
  disabledUntil: number;
  popFlashUntil: number;
}

interface ActiveLockerEvent {
  locker: LockerInstance;
  elapsed: number;
}

interface ActiveChairEvent {
  chair: ChairInstance;
  startX: number;
  startZ: number;
  startRotY: number;
  deltaX: number;
  deltaZ: number;
  deltaRot: number;
  elapsed: number;
}

interface PendingLightPop {
  fixture: LightFixture;
  triggerAt: number;
}

interface ThrownProjectile {
  kind: 'bottle' | 'eraser' | 'flare';
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  bounced: boolean;
}

interface ActiveLitFlare {
  mesh: THREE.Group;
  light: THREE.PointLight;
  x: number;
  z: number;
  timer: number;
  sparkTimer: number;
}

export class BackroomsEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onContextError: (msg: string) => void;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: PointerLockControls;
  private postProcessor: CinemaPostProcessor | null = null;
  private textures: ProceduralTextureSet;
  private audio: BackroomsAudio;
  private isSoftwareGl: boolean;

  private mazeGroup: THREE.Group;
  private worldChunks: THREE.Group[][] = [];
  private chunkOutdoorColliders: PropCollider[][][] = [];
  private baseHospitalColliders: PropCollider[] = [];
  private generatorColliders: PropCollider[] = [];
  private ambulanceHideZones: AmbulanceHideZone[] = [];
  private mazeData!: MazeData;
  private propColliders: PropCollider[] = [];
  private lockers: LockerInstance[] = [];
  private chairs: ChairInstance[] = [];
  private obstacles: DynamicObstacle[] = [];
  private mirrors: MirrorInstance[] = [];
  private itemBuilder = createWorldItemBuilder();
  private worldItems: WorldItemInstance[] = [];
  private thrownProjectiles: ThrownProjectile[] = [];
  private activeLitFlares: ActiveLitFlare[] = [];
  private exitDoorRig: ExitDoorRig | null = null;
  private mainGateRig: CompoundMainGateRig | null = null;
  private generatorRigs: PowerGeneratorRig[] = [];
  private doors: DoorInstance[] = [];
  private propsDisposer: (() => void) | null = null;
  private doorsDisposer: (() => void) | null = null;
  private generatorDisposer: (() => void) | null = null;
  private outdoorDisposer: (() => void) | null = null;

  // Triple Monsters + Phantoms + Jumpscare Lens Grab Hands + Handheld Paper Map + 1st-Person Hands
  private eelRig: LeviathanEelRig;
  private nurseRig: TwistedNurseRig;
  private sharkRig: CrimsonSharkRig;
  private phantomRig: TwistedNurseRig;
  private peripheralGhostRig: PeripheralGhostRig;
  private grabHandsRig: JumpscareGrabHandsRig;
  private paperMapRig: PaperMapRig;
  private firstPersonHandsRig: FirstPersonHandsRig;

  // Lighting, Environment IBL, Volumetric God-Rays, Beam-Lit Dust & Nurse Sparks
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private ambientLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;
  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;
  private flashlightAimDir = new THREE.Vector3(0, 0, -1);
  private flashlightHandPos = new THREE.Vector3();
  private volumetricBeam: THREE.Mesh;
  private volumetricMat: THREE.ShaderMaterial;
  private dustPoints: THREE.Points;
  private dustGeo: THREE.BufferGeometry;
  private dustMat: THREE.ShaderMaterial;
  private dustPoolPositions = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];
  private dustPoolIntensities = [0, 0, 0, 0, 0];
  private dustOffsets: Float32Array;
  private dustDropBoost = 0;

  private sparkCount = 48;
  private sparkPositions: Float32Array;
  private sparkVelocities: Float32Array;
  private sparkLifes: Float32Array;
  private sparkGeo: THREE.BufferGeometry;
  private sparkMat: THREE.PointsMaterial;
  private sparkPoints: THREE.Points;
  private sparkCursor = 0;

  private jumpscareLight: THREE.PointLight;
  private moonlightSpillLight: THREE.PointLight;
  private ceilingLightPool: THREE.PointLight[] = [];
  private lightFixtures: LightFixture[] = [];

  // Runtime & Camera Physics state
  private phase: GamePhase = 'menu';
  private language: Language = 'vi';
  private difficulty: DifficultyMode = 'normal';
  private graphicsQuality: GraphicsQuality = 'ultra';
  private rayTracing = false;
  private targetPixelRatio = 1.0;
  private currentEffectiveDpr = 1.0;
  private frameTimes: number[] = [];
  private dprCheckTimer = 0;
  private indoorFloorMat: THREE.MeshPhysicalMaterial | null = null;
  private culvertWaterMat: THREE.MeshPhysicalMaterial | null = null;

  // 2-4 Player Online Co-op Multiplayer
  private multiplayer: MultiplayerManager;
  private coopLobbyOpen = false;
  private isDowned = false;
  private downedTimer = 0;
  private reviveProgress = 0;
  private isReviving = false;
  private isHoldingRevive = false;
  private hostMonsterBroadcastTimer = 0;

  private transitionTimer = 0;
  private transitionFade = 0;
  private escapeTimer = 0;
  private escapeWhiteFade = 0;
  private wakeFadeTimer = 0;
  private keys = new Set<string>();
  private playerPos = new THREE.Vector3();
  private playerVel = new THREE.Vector2(0, 0);
  private currentEyeHeight = STAND_EYE_HEIGHT;
  private crouching = false;
  private hidingInCover = false;
  private leanFactor = 0;
  private touchLeanDir: -1 | 0 | 1 = 0;
  private bobPhase = 0;
  private prevStepSin = 0;
  private eelTremorIntensity = 0;

  // First-person held item sway & interaction choreography
  private fpInteractTimer = 0;
  private fpInteractDuration = 0.34;
  private fpInteractKind: FirstPersonInteractKind = 'none';
  private fpHeldKind: FirstPersonHeldKind = 'none';
  private fpEquipAmount = 1;
  private lookSwayX = 0;
  private lookSwayY = 0;
  private prevCamYaw = Math.PI;
  private prevCamPitch = 0;
  private cameraInteractDip = 0;

  // Smooth Atmosphere Interpolation Targets
  private targetAmbientIntensity = 0.14;
  private targetHemiIntensity = 0.22;
  private targetFogDensity = 0.092;
  private targetFogColor = new THREE.Color(0x090e16);
  private targetExposure = 1.08;

  // Scavenging & Minimalist Inventory State (Starts Empty-Handed!)
  private hasFlashlight = false;
  private flashlightOn = false;
  private battery = 100;
  private batteriesCount = 0;
  private sedativesCount = 0;
  private keysCollected = 0;
  private hasMap = false;
  private hasMasterKey = false;
  private flaresCount = 0;
  private collectedItemIds = new Set<string>();
  private throwablesQueue: ('bottle' | 'eraser')[] = [];
  private inventoryOpen = false;
  private monsterGrazeCooldown = 0;
  private mapOpen = false;
  private mapOpenAmount = 0;
  private mapRedrawTimer = 0;
  private interactTarget: WorldItemInstance | null = null;
  private interactGenerator: PowerGeneratorRig | null = null;
  private interactDoor: DoorInstance | null = null;
  private interactGate = false;
  private interactPrompt: string | null = null;

  private stamina = 100;
  private exhausted = false;
  private sanity = 100;
  private sensitivity = 1.0;

  // Touch & mobile state
  private isTouchDevice = false;
  private orientationPaused = false;
  private touchControlsOverride: boolean | null = null;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprinting = false;

  private exitUnlocked = false;
  private elapsedSeconds = 0;
  private promptMessage: string | null = null;
  private promptTimer = 0;
  private bestTimeSeconds: number | null = null;

  // Open-World Curfew, Chunk Streaming & Auto-Save state
  private curfewActive = false;
  private curfewTimer = 0;
  private curfewCooldown = 105;
  private autoSaveTimer = 0;
  private lastStreamChunkX = -1;
  private lastStreamChunkZ = -1;
  private currentZone: ZoneId = 'hospital';
  private cachedSavedMeta: { exists: boolean; generatorsLit: number; elapsedSeconds: number } = {
    exists: false,
    generatorsLit: 0,
    elapsedSeconds: 0,
  };

  // Monster 1: Leviathan Eel AI
  private eelPos = new THREE.Vector3();
  private eelYaw = 0;
  private eelState: EntityAlertState = 'patrol';
  private eelTarget: WorldPoint = { x: 0, z: 0 };
  private eelNextStep: WorldPoint = { x: 0, z: 0 };
  private eelPathTimer = 0;
  private eelInvestigateTimer = 0;
  private eelChaseMemoryTimer = 0;
  private eelPeekTimer = 0;
  private eelPeekCooldown = 11;
  private prevEelStepSin = 0;
  private eelVocalCooldown = 3;
  private eelAggroFreezeTimer = 0;
  private eelBurstTimer = 0;
  private eelBurstCooldown = 4.5;
  private eelFleeTimer = 0;

  // Monster 2: Twisted Nurse AI
  private nursePos = new THREE.Vector3();
  private nurseYaw = 0;
  private nurseState: EntityAlertState = 'patrol';
  private nurseTarget: WorldPoint = { x: 0, z: 0 };
  private nurseNextStep: WorldPoint = { x: 0, z: 0 };
  private nursePathTimer = 0;
  private nurseInvestigateTimer = 0;
  private nurseChaseMemoryTimer = 0;
  private nurseHeadSnapTimer = 0;
  private nurseHeadSnapOffset = 0;
  private prevNurseStepSin = 0;
  private nurseSparkTimer = 0;
  private nurseAggroFreezeTimer = 0;
  private nurseBurstTimer = 0;
  private nurseBurstCooldown = 4.2;

  // Monster 3: Crimson Human-Headed Great White Shark AI
  private sharkPos = new THREE.Vector3();
  private sharkYaw = 0;
  private sharkState: 'submerged' | 'breach_windup' | 'breaching' | 'submerging' = 'submerged';
  private sharkTarget: WorldPoint = { x: 0, z: 0 };
  private sharkNextStep: WorldPoint = { x: 0, z: 0 };
  private sharkPathTimer = 0;
  private sharkStateTimer = 0;
  private sharkSubmergeAmount = 1;
  private sharkCooldown = 0;
  private prevSharkSwimSin = 0;
  private sharkFleeTimer = 0;

  // Chase Camera & Light Interference
  private cameraFlinchTimer = 0;
  private cameraFlinchRoll = 0;
  private chaseProximity = 0;
  private chaseElectromagnetic = 0;

  // Jumpscare State (2.5s multi-stage)
  private killedBy: KillerKind | null = null;
  private jumpscareTimer = 0;
  private jumpscareOriginPos = new THREE.Vector3();
  private jumpscareStartYaw = 0;
  private jumpscareStartPitch = 0;

  // Psychological Horror Events state
  private phantomState: 'idle' | 'waiting' | 'triggered' = 'idle';
  private phantomCooldown = 16;
  private phantomWaitTimer = 0;
  private phantomLookTime = 0;
  private phantomFlickerTimer = 0;
  private phantomDreadSwell = 0;
  private poltergeistCooldown = 11;
  private activeLockers: ActiveLockerEvent[] = [];
  private activeChairs: ActiveChairEvent[] = [];
  private pendingLightPops: PendingLightPop[] = [];

  private peripheralState: 'idle' | 'watching' | 'snapping' = 'idle';
  private peripheralCooldown = 14;
  private peripheralSide: -1 | 1 = 1;
  private peripheralTimer = 0;
  private wasPlayerMoving = false;
  private mimicStepPending = false;
  private mimicStepTimer = 0;
  private mimicStepCooldown = 9;
  private doorKnockCooldown = 16;
  private phantomHumCooldown = 20;

  // Loop & timing
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private contextLost = false;
  private contextLostTimer = 0;
  private wasMutedBeforeLoss = false;
  private hudSyncTimer = 0;
  private totalRuntime = 0;
  private currentFlicker = 1.0;

  // Bound event listeners
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleMouseDownBound: (e: MouseEvent) => void;
  private handleContextMenuBound: (e: MouseEvent) => void;
  private handlePointerLockChangeBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onContextError: (msg: string) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextError = onContextError;
    this.audio = new BackroomsAudio();

    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(BEST_TIME_KEY);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed > 0) {
          this.bestTimeSeconds = parsed;
        }
      }
    }

    if (typeof window !== 'undefined') {
      this.isTouchDevice =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    }

    // 1. Safe WebGLRenderer Creation with Graceful Fallback
    this.renderer = this.createSafeRenderer();

    // 2. Detect Software WebGL without leaking an extra probe context
    this.isSoftwareGl = (() => {
      try {
        const gl = this.renderer.getContext();
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.graphicsQuality = this.isSoftwareGl
      ? 'performance'
      : this.isTouchDevice
        ? 'balanced'
        : 'ultra';

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const maxDpr =
      this.graphicsQuality === 'performance'
        ? 1
        : this.graphicsQuality === 'balanced'
          ? 1.35
          : 2;
    const effectiveDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr);
    this.targetPixelRatio = effectiveDpr;
    this.currentEffectiveDpr = effectiveDpr;
    this.renderer.setPixelRatio(effectiveDpr);
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.graphicsQuality !== 'performance';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    container.appendChild(this.renderer.domElement);

    // 3. Twilight-Dark Hospital Scene, Exponential Fog & Custom Dark-Hospital PMREM Reflections
    this.scene = new THREE.Scene();
    const fogColor = 0x090e16;
    this.scene.background = new THREE.Color(fogColor);
    this.scene.fog = new THREE.FogExp2(fogColor, 0.092);

    this.envRenderTarget = this.buildHospitalEnvironment();
    this.scene.environment = this.envRenderTarget ? this.envRenderTarget.texture : null;
    this.scene.environmentIntensity = 0.78;

    // 4. Camera & PointerLockControls (extended far plane 95m for open-world compound)
    this.camera = new THREE.PerspectiveCamera(72, width / height, 0.1, 95);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.refreshSavedGameMeta();

    this.controls = new PointerLockControls(this.camera, this.renderer.domElement);
    this.controls.pointerSpeed = this.sensitivity;

    // 5. Procedural 512x512 Full PBR Textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    // 6. Theatrical Post-Processing Pipeline (GPU only, falls back safely to direct render)
    if (!this.isSoftwareGl) {
      try {
        this.postProcessor = new CinemaPostProcessor(
          this.renderer,
          this.scene,
          this.camera,
          this.textures.lensDirtMap,
          width,
          height,
          this.graphicsQuality !== 'ultra'
        );
        this.postProcessor.setQualityMode(this.graphicsQuality, width, height, effectiveDpr);
      } catch {
        this.postProcessor = null;
      }
    }

    // 7. Balanced Twilight-Blue Moonlight & High-Precision Flashlight Shadows (2048 Desktop / 1024 Mobile)
    this.ambientLight = new THREE.AmbientLight(0x0d141f, 0.14);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0x1f314a, 0x0a1017, 0.22);
    this.scene.add(this.hemiLight);

    this.flashlight = new THREE.SpotLight(0xffebd0, 0, 22, Math.PI / 5, 0.65, 1.55);
    this.flashlight.castShadow = !this.isSoftwareGl;
    const flashShadowSize = this.isTouchDevice ? 1024 : 2048;
    this.flashlight.shadow.mapSize.width = flashShadowSize;
    this.flashlight.shadow.mapSize.height = flashShadowSize;
    this.flashlight.shadow.camera.near = 0.22;
    this.flashlight.shadow.camera.far = 22;
    this.flashlight.shadow.bias = -0.0005;
    this.flashlight.shadow.normalBias = 0.02;
    this.flashlight.shadow.radius = 2.4;

    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlight);
    this.scene.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // Volumetric Flashlight Cone
    const beamLen = 10.5;
    const beamGeo = new THREE.CylinderGeometry(0.06, 2.4, beamLen, 24, 1, true);
    beamGeo.translate(0, -beamLen / 2, 0);
    beamGeo.rotateX(Math.PI / 2);
    this.volumetricMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0xffe8cc) },
        uOpacity: { value: 0.055 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          float axial = pow(vUv.y, 1.85);
          float nearFade = smoothstep(0.98, 0.85, vUv.y);
          float fresnel = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.7);
          float alpha = axial * nearFade * fresnel * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.volumetricBeam = new THREE.Mesh(beamGeo, this.volumetricMat);
    this.volumetricBeam.renderOrder = 5;
    this.scene.add(this.volumetricBeam);

    // Beam-Lit 3D Floating Dust Motes (invisible in pitch dark, illuminate inside flashlight & light shafts)
    const dustCount = this.isTouchDevice ? 140 : 220;
    this.dustOffsets = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      this.dustOffsets[i * 3] = (Math.random() - 0.5) * 14;
      this.dustOffsets[i * 3 + 1] = 0.25 + Math.random() * 2.95;
      this.dustOffsets[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    this.dustGeo = new THREE.BufferGeometry();
    this.dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dustCount * 3), 3));
    this.dustMat = new THREE.ShaderMaterial({
      uniforms: {
        uSprite: { value: this.textures.dustSpriteMap },
        uPixelRatio: { value: effectiveDpr },
        uFlashPos: { value: new THREE.Vector3() },
        uFlashDir: { value: new THREE.Vector3(0, 0, -1) },
        uFlashOn: { value: 0.0 },
        uPoolPositions: { value: this.dustPoolPositions },
        uPoolIntensities: { value: this.dustPoolIntensities },
      },
      vertexShader: /* glsl */ `
        uniform float uPixelRatio;
        uniform vec3 uFlashPos;
        uniform vec3 uFlashDir;
        uniform float uFlashOn;
        uniform vec3 uPoolPositions[5];
        uniform float uPoolIntensities[5];
        varying float vIllum;
        varying vec3 vTint;

        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vec4 mvPosition = viewMatrix * worldPos;

          // 1. Illumination inside player's active flashlight beam
          vec3 fromFlash = worldPos.xyz - uFlashPos;
          float flashDist = length(fromFlash);
          float flashCone = 0.0;
          if (uFlashOn > 0.01 && flashDist > 0.2 && flashDist < 17.0) {
            vec3 dir = fromFlash / flashDist;
            float align = dot(dir, uFlashDir);
            flashCone = smoothstep(0.84, 0.97, align) * (1.0 - smoothstep(4.0, 17.0, flashDist)) * uFlashOn;
          }

          // 2. Illumination inside active overhead fluorescent light shafts
          float poolIllum = 0.0;
          for (int i = 0; i < 5; i++) {
            float inten = uPoolIntensities[i];
            if (inten > 0.01) {
              float d = distance(worldPos.xyz, uPoolPositions[i]);
              poolIllum += smoothstep(6.2, 0.8, d) * inten * 0.42;
            }
          }

          vIllum = clamp(flashCone * 1.1 + poolIllum, 0.0, 1.0);
          vTint = mix(vec3(0.76, 0.90, 0.98), vec3(1.0, 0.93, 0.82), clamp(flashCone, 0.0, 1.0));

          float distCam = max(0.6, -mvPosition.z);
          gl_PointSize = clamp((36.0 * uPixelRatio) / distCam, 1.5, 16.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uSprite;
        varying float vIllum;
        varying vec3 vTint;

        void main() {
          if (vIllum < 0.02) discard;
          float shape = texture2D(uSprite, gl_PointCoord).a;
          float alpha = shape * vIllum * 0.62;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(vTint, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(this.dustGeo, this.dustMat);
    this.dustPoints.frustumCulled = false;
    this.scene.add(this.dustPoints);

    // Nurse Bone-Saw Spark Particle Pool
    this.sparkPositions = new Float32Array(this.sparkCount * 3);
    this.sparkVelocities = new Float32Array(this.sparkCount * 3);
    this.sparkLifes = new Float32Array(this.sparkCount);
    this.sparkGeo = new THREE.BufferGeometry();
    this.sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    this.sparkMat = new THREE.PointsMaterial({
      color: 0xffb347,
      size: 0.06,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sparkPoints = new THREE.Points(this.sparkGeo, this.sparkMat);
    this.sparkPoints.frustumCulled = false;
    this.scene.add(this.sparkPoints);

    // Jumpscare under-chin dropped flashlight strobe & pooled Moonlight Window Spill
    this.jumpscareLight = new THREE.PointLight(0xfff1dc, 0, 5.5, 1.5);
    this.scene.add(this.jumpscareLight);

    this.moonlightSpillLight = new THREE.PointLight(0x4b7fc2, 0.95, 7.5, 1.8);
    this.scene.add(this.moonlightSpillLight);

    // Selective 20% Pool of sputtering cold corridor lights (1024 shadow maps + bias -0.0005)
    const poolCount = this.isTouchDevice ? 3 : 5;
    const shadowCasters = this.isTouchDevice ? 1 : 2;
    const poolShadowSize = 1024;
    for (let i = 0; i < poolCount; i++) {
      const pLight = new THREE.PointLight(0xd8f3ff, 1.45, 9.8, 1.8);
      pLight.position.set(0, WALL_HEIGHT - 0.36, 0);
      if (!this.isSoftwareGl && i < shadowCasters) {
        pLight.castShadow = true;
        pLight.shadow.mapSize.width = poolShadowSize;
        pLight.shadow.mapSize.height = poolShadowSize;
        pLight.shadow.camera.near = 0.25;
        pLight.shadow.camera.far = 10;
        pLight.shadow.bias = -0.0005;
        pLight.shadow.normalBias = 0.025;
        pLight.shadow.radius = 2.0;
      }
      this.scene.add(pLight);
      this.ceilingLightPool.push(pLight);
    }

    // 8. Maze Group, Dual Monsters, Phantom, and Camera Grab Hands
    this.mazeGroup = new THREE.Group();
    this.scene.add(this.mazeGroup);

    this.eelRig = createLeviathanEel(this.textures);
    this.scene.add(this.eelRig.root);

    this.nurseRig = createTwistedNurse(this.textures);
    this.scene.add(this.nurseRig.root);

    this.sharkRig = createCrimsonShark(this.textures);
    this.scene.add(this.sharkRig.root);

    this.phantomRig = createTwistedNurse(this.textures);
    this.phantomRig.root.visible = false;
    this.scene.add(this.phantomRig.root);

    this.peripheralGhostRig = createPeripheralGhost(this.textures);
    this.scene.add(this.peripheralGhostRig.root);

    this.grabHandsRig = createJumpscareGrabHands(this.textures);
    this.camera.add(this.grabHandsRig.root);

    this.paperMapRig = createPaperMapRig(this.textures);
    this.camera.add(this.paperMapRig.root);

    this.firstPersonHandsRig = createFirstPersonHandsRig(this.textures);
    this.camera.add(this.firstPersonHandsRig.root);

    // 9. Build initial 300m Open Compound
    this.buildNewLevel();

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore shader pre-compilation issues on constrained WebGL drivers
      }
    }

    // 10. Events
    this.handleResizeBound = this.onResize.bind(this);
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handleMouseDownBound = this.onMouseDown.bind(this);
    this.handleContextMenuBound = (e: MouseEvent) => e.preventDefault();
    this.handlePointerLockChangeBound = this.onPointerLockChange.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      clearTimeout(this.contextLostTimer);
      this.wasMutedBeforeLoss = this.audio.isMuted();
      this.audio.setMuted(true);
      this.contextLostTimer = window.setTimeout(() => {
        if (!this.disposed && this.contextLost) {
          this.onContextError('WebGL rendering context was lost. Please reload the page.');
        }
      }, 6000);
    };
    this.handleContextRestoredBound = () => {
      if (this.disposed) return;
      clearTimeout(this.contextLostTimer);
      this.contextLost = false;
      this.envRenderTarget?.dispose();
      this.envRenderTarget = this.buildHospitalEnvironment();
      this.scene.environment = this.envRenderTarget ? this.envRenderTarget.texture : null;

      const curW =
        this.container.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280);
      const curH =
        this.container.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 720);
      const curPr = this.renderer.getPixelRatio();

      this.postProcessor?.dispose();
      this.postProcessor = null;
      if (!this.isSoftwareGl && this.graphicsQuality !== 'performance') {
        try {
          this.postProcessor = new CinemaPostProcessor(
            this.renderer,
            this.scene,
            this.camera,
            this.textures.lensDirtMap,
            curW,
            curH,
            this.graphicsQuality !== 'ultra'
          );
          this.postProcessor.setQualityMode(this.graphicsQuality, curW, curH, curPr);
        } catch {
          this.postProcessor = null;
        }
      }

      this.renderer.shadowMap.needsUpdate = true;
      this.audio.setMuted(this.wasMutedBeforeLoss);
      this.clock.getDelta();
      this.tick();
    };

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    this.renderer.domElement.addEventListener('mousedown', this.handleMouseDownBound);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenuBound);
    document.addEventListener('pointerlockchange', this.handlePointerLockChangeBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound
    );

    this.multiplayer = new MultiplayerManager();
    this.setupMultiplayerListeners();

    this.emitHud();
    this.tick();
  }

  private setupMultiplayerListeners(): void {
    this.multiplayer.onMemberChange = () => {
      this.emitHud();
    };

    this.multiplayer.onGameStart = () => {
      if (this.phase === 'menu' || this.phase === 'starting') {
        this.coopLobbyOpen = false;
        this.startNewGame();
      }
    };

    this.multiplayer.onRemoteThrow = (kind, x, y, z, vx, vy, vz) => {
      this.launchRemoteProjectile(kind, x, y, z, vx, vy, vz);
    };

    this.multiplayer.onRemoteFlare = (x, z) => {
      this.spawnLitFlare(x, z);
    };

    this.multiplayer.onRemoteGenerator = (index) => {
      this.lightGeneratorRemote(index);
    };

    this.multiplayer.onRemoteDoor = (doorIndex, isOpen) => {
      this.toggleDoorRemote(doorIndex, isOpen);
    };

    this.multiplayer.onRemoteDowned = (name) => {
      this.audio.playDownedScream();
      this.setPrompt(I18N[this.language].coop.downedAlert(name), 4.0);
    };

    this.multiplayer.onRemoteRevived = (name) => {
      this.audio.playReviveSuccess();
      this.setPrompt(`${name} ${I18N[this.language].coop.revivedNotice}`, 3.5);
    };

    this.multiplayer.onLocalRevived = () => {
      this.isDowned = false;
      this.downedTimer = 0;
      this.audio.playReviveSuccess();
      this.setPrompt(I18N[this.language].coop.revivedNotice, 4.0);
      this.emitHud();
    };

    this.multiplayer.onHostMonsterSync = (data) => {
      this.applyHostMonsterSync(data);
    };
  }

  private launchRemoteProjectile(
    kind: 'bottle' | 'eraser',
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number
  ): void {
    const mesh = this.itemBuilder.createThrowableMesh(kind);
    const startPos = new THREE.Vector3(x, y, z);
    mesh.position.copy(startPos);
    this.mazeGroup.add(mesh);
    const vel = new THREE.Vector3(vx, vy, vz);
    this.thrownProjectiles.push({
      kind,
      mesh,
      pos: startPos,
      vel,
      bounced: false,
    });
  }

  private lightGeneratorRemote(index: number): void {
    const gen = this.generatorRigs.find((g) => g.index === index);
    if (!gen || gen.lit) return;
    gen.lit = true;
    gen.statusBulbMat.color.setHex(0x22c55e);
    gen.statusBulbMat.emissive.setHex(0x4ade80);
    gen.light.color.setHex(0x4ade80);
    gen.light.intensity = 2.6;
    if (this.mazeData.generators[gen.index - 1]) {
      this.mazeData.generators[gen.index - 1].lit = true;
    }
    if (this.mainGateRig?.generatorLeds[gen.index - 1]) {
      this.mainGateRig.generatorLeds[gen.index - 1].material = this.mainGateRig.ledUnlockedMat;
    }
    this.keysCollected = Math.min(TOTAL_GENERATORS, this.keysCollected + 1);
    this.audio.playGeneratorStart(gen.x, 1.2, gen.z);
    this.spawnBoneSawSparks(gen.x, 1.15, gen.z, 12);
    this.syncGateUnlockVisuals();
    this.redrawPaperMap();
    this.emitHud();
  }

  private toggleDoorRemote(doorIndex: number, isOpen: boolean): void {
    const door = this.doors[doorIndex];
    if (!door) return;
    door.isOpen = isOpen;
    door.targetAngle = isOpen ? 1.52 : 0;
    this.audio.playDoorCreak(door.x, 1.35, door.z, isOpen, false);
    this.emitHud();
  }

  private applyHostMonsterSync(data: any): void {
    if (!data || this.multiplayer.getRole() !== 'client') return;
    if (data.eel && this.eelRig) {
      this.eelRig.root.position.set(data.eel.x, data.eel.y, data.eel.z);
      this.eelYaw = data.eel.yaw;
      this.eelState = data.eel.state;
    }
    if (data.nurse && this.nurseRig) {
      this.nurseRig.root.position.set(data.nurse.x, data.nurse.y, data.nurse.z);
      this.nurseYaw = data.nurse.yaw;
      this.nurseState = data.nurse.state;
    }
    if (data.shark && this.sharkRig) {
      this.sharkRig.root.position.set(data.shark.x, data.shark.y, data.shark.z);
      this.sharkYaw = data.shark.yaw;
      this.sharkState = data.shark.state;
    }
  }

  private downPlayer(): void {
    if (this.isDowned) return;
    this.isDowned = true;
    this.downedTimer = 25.0;
    this.audio.playDownedScream();
    this.multiplayer.notifyPlayerDowned();
    this.setPrompt(I18N[this.language].coop.youAreDowned, 4.0);
    this.emitHud();
  }

  private createSafeRenderer(): THREE.WebGLRenderer {
    try {
      return new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false,
      });
    } catch {
      try {
        return new THREE.WebGLRenderer({
          alpha: false,
          precision: 'mediump',
          failIfMajorPerformanceCaveat: false,
        });
      } catch {
        throw new Error(
          'WebGL could not be initialized on this browser or device. Please enable hardware acceleration or try a modern browser.'
        );
      }
    }
  }

  /**
   * Builds a custom dark abandoned-hospital cubemap reflection environment via PMREMGenerator
   * so wet floors, chrome wheelchairs, metal lockers, and Eel skin reflect cold ceiling strips
   * and twilight moonlight instead of bright studio lights.
   */
  private buildHospitalEnvironment(): THREE.WebGLRenderTarget | null {
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    let pmremGenerator: THREE.PMREMGenerator | null = null;

    try {
      pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x060a10);

      const roomGeo = new THREE.BoxGeometry(14, 7, 24);
      geos.push(roomGeo);
      const roomMat = new THREE.MeshBasicMaterial({ color: 0x0a1118, side: THREE.BackSide });
      mats.push(roomMat);
      envScene.add(new THREE.Mesh(roomGeo, roomMat));

      // Cold cyan ceiling fluorescent strip reflections
      const stripGeo = new THREE.PlaneGeometry(1.8, 4.2);
      geos.push(stripGeo);
      const stripMat = new THREE.MeshBasicMaterial({ color: 0x9edbff, side: THREE.DoubleSide });
      mats.push(stripMat);
      for (const z of [-6, 0, 6]) {
        const s = new THREE.Mesh(stripGeo, stripMat);
        s.position.set(0, 3.4, z);
        s.rotation.x = Math.PI / 2;
        envScene.add(s);
      }

      // Dim twilight-blue moonlight wall window bounce + faint crimson exit tint
      const winGeo = new THREE.PlaneGeometry(2.8, 1.4);
      geos.push(winGeo);
      const winMat = new THREE.MeshBasicMaterial({ color: 0x264b7a, side: THREE.DoubleSide });
      mats.push(winMat);
      const winMesh = new THREE.Mesh(winGeo, winMat);
      winMesh.position.set(-6.8, 1.8, -3);
      winMesh.rotation.y = Math.PI / 2;
      envScene.add(winMesh);

      const exitGlowMat = new THREE.MeshBasicMaterial({ color: 0x451214, side: THREE.DoubleSide });
      mats.push(exitGlowMat);
      const exitGlow = new THREE.Mesh(winGeo, exitGlowMat);
      exitGlow.position.set(0, 1.4, -11.8);
      envScene.add(exitGlow);

      return pmremGenerator.fromScene(envScene, 0.04);
    } catch {
      return null;
    } finally {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      pmremGenerator?.dispose();
    }
  }

  private clearMazeGroup(): void {
    while (this.mazeGroup.children.length > 0) {
      const child = this.mazeGroup.children[0];
      this.mazeGroup.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else if (obj.material) {
            obj.material.dispose();
          }
        }
      });
    }
    this.worldChunks = [];
    this.chunkOutdoorColliders = [];
    this.baseHospitalColliders = [];
    this.generatorColliders = [];
    this.ambulanceHideZones = [];
    this.generatorRigs = [];
    this.doors = [];
    this.worldItems = [];
    this.thrownProjectiles = [];
    this.activeLitFlares = [];
    this.propColliders = [];
    this.lockers = [];
    this.chairs = [];
    this.obstacles = [];
    this.mirrors = [];
    this.lightFixtures = [];
    this.activeLockers = [];
    this.activeChairs = [];
    this.pendingLightPops = [];
    this.lastStreamChunkX = -1;
    this.lastStreamChunkZ = -1;
    if (this.propsDisposer) {
      this.propsDisposer();
      this.propsDisposer = null;
    }
    if (this.doorsDisposer) {
      this.doorsDisposer();
      this.doorsDisposer = null;
    }
    if (this.generatorDisposer) {
      this.generatorDisposer();
      this.generatorDisposer = null;
    }
    if (this.outdoorDisposer) {
      this.outdoorDisposer();
      this.outdoorDisposer = null;
    }
    if (this.exitDoorRig) {
      this.exitDoorRig.dispose();
      this.exitDoorRig = null;
    }
    if (this.mainGateRig) {
      this.mainGateRig.dispose();
      this.mainGateRig = null;
    }
  }

  private buildNewLevel(seedOverride?: number): void {
    this.clearMazeGroup();
    this.mazeData = generateMaze(TOTAL_KEYS, this.difficulty, seedOverride);
    this.currentZone = 'hospital';
    this.applyDifficultyAtmosphere(true);

    // 0. Create 6 x 6 Spatial World Chunks (50m x 50m each)
    this.worldChunks = Array.from({ length: CHUNK_COUNT }, () =>
      Array.from({ length: CHUNK_COUNT }, () => {
        const g = new THREE.Group();
        this.mazeGroup.add(g);
        return g;
      })
    );

    const makeChunkBuckets = <T,>(): T[][][] =>
      Array.from({ length: CHUNK_COUNT }, () =>
        Array.from({ length: CHUNK_COUNT }, () => [] as T[])
      );

    const indoorFloorByChunk = makeChunkBuckets<WorldPoint>();
    const asphaltFloorByChunk = makeChunkBuckets<WorldPoint>();
    const soilFloorByChunk = makeChunkBuckets<WorldPoint>();
    const indoorCeilByChunk = makeChunkBuckets<WorldPoint>();
    const wallByChunk = makeChunkBuckets<WorldPoint>();
    const fenceByChunk = makeChunkBuckets<WorldPoint>();
    const pillarByChunk = makeChunkBuckets<WorldPoint>();

    for (let gz = 0; gz < MAZE_SIZE; gz++) {
      for (let gx = 0; gx < MAZE_SIZE; gx++) {
        const cell = this.mazeData.grid[gz][gx];
        const wp = gridToWorld(gx, gz);
        const { cx, cz } = getChunkCoords(wp.x, wp.z);
        const isIndoor = this.mazeData.indoorMask[gz][gx];
        const isFence = this.mazeData.fenceMask[gz][gx];
        const isAsphalt = this.mazeData.asphaltMask[gz][gx];

        if (cell === 1) {
          if (isFence) {
            fenceByChunk[cz][cx].push(wp);
            soilFloorByChunk[cz][cx].push(wp);
          } else {
            wallByChunk[cz][cx].push(wp);
            if (isIndoor) indoorCeilByChunk[cz][cx].push(wp);
          }
        } else {
          if (cell === 2) pillarByChunk[cz][cx].push(wp);
          if (isIndoor) {
            indoorFloorByChunk[cz][cx].push(wp);
            indoorCeilByChunk[cz][cx].push(wp);
          } else if (isAsphalt) {
            asphaltFloorByChunk[cz][cx].push(wp);
          } else {
            soilFloorByChunk[cz][cx].push(wp);
          }
        }
      }
    }

    // Shared Floor / Ceiling / Wall / Fence Materials
    this.indoorFloorMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.floorMap,
      normalMap: this.textures.floorNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: this.textures.floorRoughness,
      roughness: 1.0,
      aoMap: this.textures.floorAo,
      aoMapIntensity: 0.85,
      metalness: 0.08,
      clearcoat: this.rayTracing ? 1.0 : 0.8,
      clearcoatRoughness: this.rayTracing ? 0.05 : 0.15,
      reflectivity: this.rayTracing ? 0.95 : 0.5,
    });
    const indoorFloorMat = this.indoorFloorMat;
    const asphaltMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphaltMap,
      normalMap: this.textures.asphaltNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: this.textures.asphaltRoughness,
      roughness: 1.0,
      metalness: 0.05,
    });
    const soilMat = new THREE.MeshStandardMaterial({
      map: this.textures.soilMap,
      normalMap: this.textures.soilNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.94,
      metalness: 0.02,
    });
    const ceilMat = new THREE.MeshStandardMaterial({
      map: this.textures.ceilingMap,
      normalMap: this.textures.ceilingNormal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: this.textures.ceilingRoughness,
      roughness: 1.0,
      aoMap: this.textures.ceilingAo,
      aoMapIntensity: 0.85,
      metalness: 0.04,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.wallMap,
      normalMap: this.textures.wallNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: this.textures.wallRoughness,
      roughness: 1.0,
      aoMap: this.textures.wallAo,
      aoMapIntensity: 0.85,
      metalness: 0.05,
    });
    const baseboardMat = new THREE.MeshStandardMaterial({
      map: this.textures.baseboardMap,
      roughness: 0.58,
      metalness: 0.12,
    });
    const fenceIronMat = new THREE.MeshStandardMaterial({
      color: 0x1b2122,
      roughness: 0.52,
      metalness: 0.82,
    });

    const scaleTileUv = (geo: THREE.BufferGeometry, div: number) => {
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) / div, uv.getY(i) / div);
      }
      uv.needsUpdate = true;
      ensureAoUv1(geo);
      return geo;
    };

    const indoorTileGeo = scaleTileUv(
      new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE).rotateX(-Math.PI / 2),
      26
    );
    const outdoorTileGeo = ensureAoUv1(
      new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE).rotateX(-Math.PI / 2)
    );
    const ceilTileGeo = scaleTileUv(
      new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE).rotateX(Math.PI / 2),
      22
    );
    const wallGeo = ensureAoUv1(new THREE.BoxGeometry(CELL_SIZE, WALL_HEIGHT, CELL_SIZE));
    const baseGeo = new THREE.BoxGeometry(CELL_SIZE + 0.03, 0.14, CELL_SIZE + 0.03);
    const pSize = PILLAR_HALF * 2;
    const pGeo = ensureAoUv1(new THREE.BoxGeometry(pSize, WALL_HEIGHT, pSize));
    const pBaseGeo = new THREE.BoxGeometry(pSize + 0.03, 0.14, pSize + 0.03);
    const fencePostGeo = new THREE.BoxGeometry(0.24, 3.1, 0.24);
    const fenceRailGeo = new THREE.BoxGeometry(CELL_SIZE, 0.14, 0.14);

    // 1-3. Build Per-Chunk Instanced Floors, Ceilings, Walls, Pillars & Perimeter Fences
    for (let cz = 0; cz < CHUNK_COUNT; cz++) {
      for (let cx = 0; cx < CHUNK_COUNT; cx++) {
        const chunkGrp = this.worldChunks[cz][cx];

        const addFlatInstances = (
          pts: WorldPoint[],
          geo: THREE.BufferGeometry,
          mat: THREE.Material,
          yPos: number
        ) => {
          if (pts.length === 0) return;
          const inst = new THREE.InstancedMesh(geo, mat, pts.length);
          inst.receiveShadow = true;
          pts.forEach((p, idx) => {
            _dummy.position.set(p.x, yPos, p.z);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            inst.setMatrixAt(idx, _dummy.matrix);
          });
          inst.instanceMatrix.needsUpdate = true;
          inst.computeBoundingSphere();
          chunkGrp.add(inst);
        };

        addFlatInstances(indoorFloorByChunk[cz][cx], indoorTileGeo, indoorFloorMat, 0);
        addFlatInstances(asphaltFloorByChunk[cz][cx], outdoorTileGeo, asphaltMat, 0);
        addFlatInstances(soilFloorByChunk[cz][cx], outdoorTileGeo, soilMat, 0);
        addFlatInstances(indoorCeilByChunk[cz][cx], ceilTileGeo, ceilMat, WALL_HEIGHT);

        const walls = wallByChunk[cz][cx];
        if (walls.length > 0) {
          const wallInst = new THREE.InstancedMesh(wallGeo, wallMat, walls.length);
          wallInst.castShadow = !this.isSoftwareGl;
          wallInst.receiveShadow = true;
          const baseInst = new THREE.InstancedMesh(baseGeo, baseboardMat, walls.length);
          walls.forEach((p, idx) => {
            _dummy.position.set(p.x, WALL_HEIGHT / 2, p.z);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            wallInst.setMatrixAt(idx, _dummy.matrix);

            _dummy.position.set(p.x, 0.07, p.z);
            _dummy.updateMatrix();
            baseInst.setMatrixAt(idx, _dummy.matrix);
          });
          wallInst.instanceMatrix.needsUpdate = true;
          wallInst.computeBoundingSphere();
          baseInst.instanceMatrix.needsUpdate = true;
          baseInst.computeBoundingSphere();
          chunkGrp.add(wallInst, baseInst);
        }

        const pillars = pillarByChunk[cz][cx];
        if (pillars.length > 0) {
          const pInst = new THREE.InstancedMesh(pGeo, wallMat, pillars.length);
          pInst.castShadow = !this.isSoftwareGl;
          pInst.receiveShadow = true;
          const pBaseInst = new THREE.InstancedMesh(pBaseGeo, baseboardMat, pillars.length);
          pillars.forEach((p, idx) => {
            _dummy.position.set(p.x, WALL_HEIGHT / 2, p.z);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            pInst.setMatrixAt(idx, _dummy.matrix);

            _dummy.position.set(p.x, 0.07, p.z);
            _dummy.updateMatrix();
            pBaseInst.setMatrixAt(idx, _dummy.matrix);
          });
          pInst.instanceMatrix.needsUpdate = true;
          pInst.computeBoundingSphere();
          pBaseInst.instanceMatrix.needsUpdate = true;
          pBaseInst.computeBoundingSphere();
          chunkGrp.add(pInst, pBaseInst);
        }

        const fences = fenceByChunk[cz][cx];
        if (fences.length > 0) {
          const postInst = new THREE.InstancedMesh(fencePostGeo, fenceIronMat, fences.length * 2);
          const railInst = new THREE.InstancedMesh(fenceRailGeo, fenceIronMat, fences.length * 2);
          fences.forEach((p, idx) => {
            const verticalBoundary = Math.abs(p.x) > 136;
            const rotY = verticalBoundary ? Math.PI / 2 : 0;

            _dummy.position.set(
              p.x + (verticalBoundary ? 0 : -1.4),
              1.55,
              p.z + (verticalBoundary ? -1.4 : 0)
            );
            _dummy.rotation.set(0, rotY, 0);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            postInst.setMatrixAt(idx * 2, _dummy.matrix);

            _dummy.position.set(
              p.x + (verticalBoundary ? 0 : 1.4),
              1.55,
              p.z + (verticalBoundary ? 1.4 : 0)
            );
            _dummy.updateMatrix();
            postInst.setMatrixAt(idx * 2 + 1, _dummy.matrix);

            _dummy.position.set(p.x, 2.75, p.z);
            _dummy.updateMatrix();
            railInst.setMatrixAt(idx * 2, _dummy.matrix);

            _dummy.position.set(p.x, 1.35, p.z);
            _dummy.updateMatrix();
            railInst.setMatrixAt(idx * 2 + 1, _dummy.matrix);
          });
          postInst.instanceMatrix.needsUpdate = true;
          railInst.instanceMatrix.needsUpdate = true;
          chunkGrp.add(postInst, railInst);
        }
      }
    }

    // 3b. Flooded Culvert & Morgue Tunnel Ankle-Deep Dark Reflective Water Plane
    if (this.mazeData.floodedRects.length > 0) {
      this.culvertWaterMat = new THREE.MeshPhysicalMaterial({
        color: 0x050c12,
        normalMap: this.textures.culvertWaterNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: this.rayTracing ? 0.02 : 0.08,
        metalness: this.rayTracing ? 0.45 : 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: this.rayTracing ? 0.02 : 0.06,
        reflectivity: this.rayTracing ? 1.0 : 0.5,
        transparent: true,
        opacity: 0.84,
      });
      const culvertWaterMat = this.culvertWaterMat;

      for (const rect of this.mazeData.floodedRects) {
        for (let cz = 0; cz < CHUNK_COUNT; cz++) {
          const cMinZ = -HALF_WORLD + cz * CHUNK_SIZE;
          const cMaxZ = cMinZ + CHUNK_SIZE;
          const z0 = Math.max(rect.minZ, cMinZ);
          const z1 = Math.min(rect.maxZ, cMaxZ);
          if (z1 <= z0) continue;

          for (let cx = 0; cx < CHUNK_COUNT; cx++) {
            const cMinX = -HALF_WORLD + cx * CHUNK_SIZE;
            const cMaxX = cMinX + CHUNK_SIZE;
            const x0 = Math.max(rect.minX, cMinX);
            const x1 = Math.min(rect.maxX, cMaxX);
            if (x1 <= x0) continue;

            const wGeo = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
            wGeo.rotateX(-Math.PI / 2);
            const wMesh = new THREE.Mesh(wGeo, culvertWaterMat);
            wMesh.position.set((x0 + x1) * 0.5, rect.waterY, (z0 + z1) * 0.5);
            wMesh.receiveShadow = true;
            this.worldChunks[cz][cx].add(wMesh);
          }
        }
      }
    }

    // 4. Selective Active Fluorescent Panels + Volumetric Downward Light Shafts (Chunked)
    this.lightFixtures = [];
    const activeCells = this.mazeData.fluorescentCells.filter((c) => c.isActivePool);
    const deadCells = this.mazeData.fluorescentCells.filter((c) => !c.isActivePool);
    const panelGeo = new THREE.BoxGeometry(1.7, 0.08, 0.72);

    const makeGodRayShader = (colorHex: number, opacity: number) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(colorHex) },
          uOpacity: { value: opacity },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vNormalView = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewDir;
          void main() {
            float vertical = pow(vUv.y, 1.55) * smoothstep(1.0, 0.88, vUv.y);
            float fresnel = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.8);
            float alpha = vertical * fresnel * uOpacity;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });

    if (activeCells.length > 0) {
      const activeMat = new THREE.MeshStandardMaterial({
        map: this.textures.ceilingLightMap,
        emissiveMap: this.textures.ceilingLightMap,
        emissive: 0xd8f3ff,
        emissiveIntensity: 1.55,
        roughness: 0.25,
      });
      const ceilingShaftGeo = new THREE.CylinderGeometry(0.45, 1.45, WALL_HEIGHT - 0.12, 12, 1, true);
      const ceilingShaftMat = makeGodRayShader(0xcceeff, 0.042);

      const activeByChunk = makeChunkBuckets<FluorescentCell>();
      activeCells.forEach((c, idx) => {
        const wp = gridToWorld(c.gx, c.gz);
        this.lightFixtures.push({
          x: wp.x,
          y: WALL_HEIGHT - 0.36,
          z: wp.z,
          color: 0xd8f3ff,
          seed: idx * 19.17 + 4.1,
          disabledUntil: 0,
          popFlashUntil: 0,
        });
        const { cx, cz } = getChunkCoords(wp.x, wp.z);
        activeByChunk[cz][cx].push(c);
      });

      for (let cz = 0; cz < CHUNK_COUNT; cz++) {
        for (let cx = 0; cx < CHUNK_COUNT; cx++) {
          const list = activeByChunk[cz][cx];
          if (list.length === 0) continue;
          const activeInst = new THREE.InstancedMesh(panelGeo, activeMat, list.length);
          const shaftInst = new THREE.InstancedMesh(ceilingShaftGeo, ceilingShaftMat, list.length);
          shaftInst.renderOrder = 4;

          list.forEach((c, idx) => {
            const wp = gridToWorld(c.gx, c.gz);
            const rotY = c.gx === 37 ? Math.PI / 2 : 0;
            _dummy.position.set(wp.x, WALL_HEIGHT - 0.04, wp.z);
            _dummy.rotation.set(0, rotY, 0);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            activeInst.setMatrixAt(idx, _dummy.matrix);

            _dummy.position.set(wp.x, (WALL_HEIGHT - 0.12) * 0.5, wp.z);
            _dummy.scale.set(1.0, 1.0, 0.68);
            _dummy.updateMatrix();
            shaftInst.setMatrixAt(idx, _dummy.matrix);
          });
          activeInst.instanceMatrix.needsUpdate = true;
          shaftInst.instanceMatrix.needsUpdate = true;
          this.worldChunks[cz][cx].add(activeInst, shaftInst);
        }
      }
    }

    if (deadCells.length > 0) {
      const deadMat = new THREE.MeshStandardMaterial({
        map: this.textures.ceilingLightMap,
        color: 0x20282a,
        emissive: 0x10181a,
        emissiveIntensity: 0.04,
        roughness: 0.55,
      });
      const deadByChunk = makeChunkBuckets<FluorescentCell>();
      deadCells.forEach((c) => {
        const wp = gridToWorld(c.gx, c.gz);
        const { cx, cz } = getChunkCoords(wp.x, wp.z);
        deadByChunk[cz][cx].push(c);
      });

      for (let cz = 0; cz < CHUNK_COUNT; cz++) {
        for (let cx = 0; cx < CHUNK_COUNT; cx++) {
          const list = deadByChunk[cz][cx];
          if (list.length === 0) continue;
          const deadInst = new THREE.InstancedMesh(panelGeo, deadMat, list.length);
          list.forEach((c, idx) => {
            const wp = gridToWorld(c.gx, c.gz);
            _dummy.position.set(wp.x, WALL_HEIGHT - 0.04, wp.z);
            _dummy.rotation.set(0, c.gx === 37 ? Math.PI / 2 : 0, 0);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            deadInst.setMatrixAt(idx, _dummy.matrix);
          });
          deadInst.instanceMatrix.needsUpdate = true;
          this.worldChunks[cz][cx].add(deadInst);
        }
      }
    }

    // 4b. Moonlight Transom Windows & Slanted Volumetric God-Ray Shafts
    if (this.mazeData.moonlightWindows.length > 0) {
      const winFrameMat = new THREE.MeshStandardMaterial({
        color: 0x1c2426,
        roughness: 0.45,
        metalness: 0.78,
      });
      const winGlassMat = new THREE.MeshStandardMaterial({
        color: 0x3b679e,
        emissive: 0x5792dc,
        emissiveIntensity: 1.75,
        roughness: 0.12,
      });
      const moonShaftMat = makeGodRayShader(0x5b91d8, 0.068);
      const winFrameGeo = new THREE.BoxGeometry(1.75, 0.72, 0.1);
      const winPaneGeo = new THREE.PlaneGeometry(1.56, 0.56);
      const winBarGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6);
      const moonShaftGeo = new THREE.CylinderGeometry(0.48, 1.48, 4.3, 14, 1, true);
      moonShaftGeo.translate(0, -2.15, 0);

      for (const mw of this.mazeData.moonlightWindows) {
        const wGrp = new THREE.Group();
        wGrp.position.set(mw.x, 2.55, mw.z);
        wGrp.rotation.y = mw.rotY;

        wGrp.add(new THREE.Mesh(winFrameGeo, winFrameMat));
        const glass = new THREE.Mesh(winPaneGeo, winGlassMat);
        glass.position.z = 0.055;
        wGrp.add(glass);

        for (let b = -2; b <= 2; b++) {
          const bar = new THREE.Mesh(winBarGeo, winFrameMat);
          bar.position.set(b * 0.28, 0, 0.072);
          wGrp.add(bar);
        }

        const shaft = new THREE.Mesh(moonShaftGeo, moonShaftMat);
        shaft.position.set(0, 0.08, 0.14);
        shaft.rotation.x = 0.72;
        shaft.scale.set(1.25, 1.0, 0.55);
        shaft.renderOrder = 4;
        wGrp.add(shaft);

        const { cx, cz } = getChunkCoords(mw.x, mw.z);
        this.worldChunks[cz][cx].add(wGrp);
      }
    }

    // 5. Instanced Exposed Ceiling Pipes (Chunked)
    if (this.mazeData.pipeSegments.length > 0) {
      const pipeGeo = ensureAoUv1(new THREE.CylinderGeometry(0.06, 0.06, CELL_SIZE, 8));
      pipeGeo.rotateX(Math.PI / 2);
      const pipeMat = new THREE.MeshStandardMaterial({
        map: this.textures.rustMetalMap,
        normalMap: this.textures.rustMetalNormal,
        normalScale: new THREE.Vector2(0.9, 0.9),
        roughnessMap: this.textures.rustMetalRoughness,
        metalnessMap: this.textures.rustMetalMetalness,
        aoMap: this.textures.rustMetalAo,
        aoMapIntensity: 0.85,
        roughness: 1.0,
        metalness: 0.85,
      });
      const pipeByChunk = makeChunkBuckets<{ x: number; z: number; rotY: number }>();
      this.mazeData.pipeSegments.forEach((seg) => {
        const { cx, cz } = getChunkCoords(seg.x, seg.z);
        pipeByChunk[cz][cx].push(seg);
      });
      for (let cz = 0; cz < CHUNK_COUNT; cz++) {
        for (let cx = 0; cx < CHUNK_COUNT; cx++) {
          const list = pipeByChunk[cz][cx];
          if (list.length === 0) continue;
          const pipeInst = new THREE.InstancedMesh(pipeGeo, pipeMat, list.length);
          pipeInst.castShadow = !this.isSoftwareGl;
          list.forEach((seg, idx) => {
            _dummy.position.set(seg.x, WALL_HEIGHT - 0.14, seg.z);
            _dummy.rotation.set(0, seg.rotY, 0);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            pipeInst.setMatrixAt(idx, _dummy.matrix);
          });
          pipeInst.instanceMatrix.needsUpdate = true;
          this.worldChunks[cz][cx].add(pipeInst);
        }
      }
    }

    // 6. Build 3D Hospital Props & Vietnamese Wall Signage / Posters / Mirrors
    const propsBuilt = buildHospitalProps(
      this.mazeData.props,
      this.mazeData.wardSigns,
      this.textures,
      this.mazeData.wallPosters,
      this.mazeData.mirrors
    );
    this.mazeGroup.add(propsBuilt.group);
    this.baseHospitalColliders = propsBuilt.colliders;
    this.lockers = propsBuilt.lockers;
    this.chairs = propsBuilt.chairs;
    this.obstacles = propsBuilt.obstacles;
    this.mirrors = propsBuilt.mirrors;
    this.propsDisposer = propsBuilt.dispose;

    const doorsBuilt = buildHospitalDoors(this.mazeData.hospitalDoors, this.textures);
    this.mazeGroup.add(doorsBuilt.group);
    this.doors = doorsBuilt.doors;
    this.doorsDisposer = doorsBuilt.dispose;
    this.baseHospitalColliders.push(...doorsBuilt.colliders);

    // 6b. Build 3 Power Generators & Outdoor Compound Props (115 Ambulances, Pine Trees, Streetlamps)
    const genBuilt = buildPowerGenerators(this.mazeData.generators, this.textures);
    this.generatorRigs = genBuilt.rigs;
    this.generatorColliders = genBuilt.colliders;
    this.generatorDisposer = genBuilt.dispose;
    for (const rig of this.generatorRigs) {
      const { cx, cz } = getChunkCoords(rig.x, rig.z);
      this.worldChunks[cz][cx].add(rig.group);
    }

    const outdoorBuilt = buildOutdoorCompoundProps(
      this.worldChunks,
      this.mazeData.ambulances,
      this.mazeData.pineTrees,
      this.mazeData.streetLamps,
      this.textures
    );
    this.chunkOutdoorColliders = outdoorBuilt.collidersByChunk;
    this.ambulanceHideZones = outdoorBuilt.ambulanceHideZones;
    this.outdoorDisposer = outdoorBuilt.dispose;

    outdoorBuilt.lampLights.forEach((ll, idx) => {
      this.lightFixtures.push({
        x: ll.x,
        y: ll.y,
        z: ll.z,
        color: 0xffb347,
        seed: 400 + idx * 17.3,
        disabledUntil: 0,
        popFlashUntil: 0,
      });
    });

    // 7. Spawn Physical Scavengable Items (Flashlight, Master Key, Red Flares, Batteries, Bottles, Erasers)
    this.mazeData.worldItems.forEach((item) => {
      const inst = this.itemBuilder.createInstance(item.kind, item.x, item.y, item.z, item.id);
      const { cx, cz } = getChunkCoords(item.x, item.z);
      this.worldChunks[cz][cx].add(inst.group);
      this.worldItems.push(inst);
    });

    // 8. Spawn Towering South Compound Main Gate Watchtower
    this.mainGateRig = createCompoundMainGate(
      this.textures.exitLockedMap,
      this.textures.exitUnlockedMap
    );
    const ex = this.mazeData.exitWorldPos;
    const norm = this.mazeData.exitNormal;
    this.mainGateRig.group.position.set(ex.x, 0, ex.z);
    this.mainGateRig.group.rotation.y = Math.atan2(norm.x, norm.z);
    const gateChunk = getChunkCoords(ex.x, ex.z);
    this.worldChunks[gateChunk.cz][gateChunk.cx].add(this.mainGateRig.group);

    // 9. Reset Player (Start Empty-Handed!) & Camera
    this.playerPos.set(
      this.mazeData.playerStart.x,
      STAND_EYE_HEIGHT,
      this.mazeData.playerStart.z
    );
    this.currentEyeHeight = STAND_EYE_HEIGHT;
    this.crouching = false;
    this.hidingInCover = false;
    this.leanFactor = 0;
    this.touchLeanDir = 0;
    this.camera.position.copy(this.playerPos);
    this.camera.rotation.set(0, Math.PI, 0, 'YXZ');
    this.playerVel.set(0, 0);
    this.camera.getWorldDirection(this.flashlightAimDir);
    this.flashlightHandPos.copy(this.playerPos);

    this.updateChunkStreaming(true);

    // Reset Scavenging, Map, Curfew & Inventory (Starts 100% Empty!)
    this.hasFlashlight = false;
    this.flashlightOn = false;
    this.battery = 100;
    this.batteriesCount = 0;
    this.sedativesCount = 0;
    this.keysCollected = 0;
    this.hasMap = false;
    this.hasMasterKey = false;
    this.flaresCount = 0;
    this.collectedItemIds.clear();
    this.throwablesQueue = [];
    this.inventoryOpen = false;
    this.isDowned = false;
    this.downedTimer = 0;
    this.reviveProgress = 0;
    this.isReviving = false;
    this.isHoldingRevive = false;
    this.monsterGrazeCooldown = 0;
    this.audio.setInventoryMuffled(false);
    this.mapOpen = false;
    this.mapOpenAmount = 0;
    this.mapRedrawTimer = 0;
    this.interactTarget = null;
    this.interactGenerator = null;
    this.interactDoor = null;
    this.interactGate = false;
    this.interactPrompt = null;
    this.escapeTimer = 0;
    this.escapeWhiteFade = 0;
    this.fpInteractTimer = 0;
    this.fpInteractKind = 'none';
    this.fpHeldKind = 'none';
    this.fpEquipAmount = 1;
    this.lookSwayX = 0;
    this.lookSwayY = 0;
    this.prevCamYaw = Math.PI;
    this.prevCamPitch = 0;
    this.cameraInteractDip = 0;
    this.flashlight.intensity = 0;
    this.volumetricBeam.visible = false;
    this.curfewActive = false;
    this.curfewTimer = 0;
    this.curfewCooldown = this.difficulty === 'nightmare' ? 85 : 105;
    this.autoSaveTimer = 0;

    // Reset Triple Monsters
    this.eelPos.set(this.mazeData.eelStart.x, 0, this.mazeData.eelStart.z);
    this.eelRig.root.position.copy(this.eelPos);
    this.eelState = 'patrol';
    this.eelTarget = this.pickRandomHallwayCell();
    this.eelNextStep = { ...this.eelTarget };
    this.eelPathTimer = 0;
    this.eelInvestigateTimer = 0;
    this.eelChaseMemoryTimer = 0;
    this.eelPeekTimer = 0;
    this.eelPeekCooldown = 8 + Math.random() * 6;
    this.prevEelStepSin = 0;
    this.eelVocalCooldown = 2.5;
    this.eelTremorIntensity = 0;
    this.eelAggroFreezeTimer = 0;
    this.eelBurstTimer = 0;
    this.eelBurstCooldown = 4.5;
    this.eelFleeTimer = 0;

    this.nursePos.set(this.mazeData.nurseStart.x, 0, this.mazeData.nurseStart.z);
    this.nurseRig.root.position.copy(this.nursePos);
    this.nurseState = 'patrol';
    this.nurseTarget = this.pickRandomOpenCell();
    this.nurseNextStep = { ...this.nurseTarget };
    this.nursePathTimer = 0;
    this.nurseInvestigateTimer = 0;
    this.nurseChaseMemoryTimer = 0;
    this.nurseHeadSnapTimer = 0;
    this.nurseHeadSnapOffset = 0;
    this.prevNurseStepSin = 0;
    this.nurseSparkTimer = 0;
    this.nurseAggroFreezeTimer = 0;
    this.nurseBurstTimer = 0;
    this.nurseBurstCooldown = 4.2;

    this.sharkPos.set(this.mazeData.sharkStart.x, 0, this.mazeData.sharkStart.z);
    this.sharkRig.root.position.copy(this.sharkPos);
    this.sharkRig.root.visible = true;
    this.sharkState = 'submerged';
    this.sharkTarget = this.pickSharkCell();
    this.sharkNextStep = { ...this.sharkTarget };
    this.sharkPathTimer = 0;
    this.sharkStateTimer = 0;
    this.sharkSubmergeAmount = 1;
    this.sharkCooldown = 5.0;
    this.prevSharkSwimSin = 0;
    this.sharkFleeTimer = 0;

    this.cameraFlinchTimer = 0;
    this.cameraFlinchRoll = 0;
    this.chaseProximity = 0;
    this.chaseElectromagnetic = 0;

    // Reset Psychological Events & Jumpscare
    this.phantomRig.root.visible = false;
    this.phantomState = 'idle';
    this.phantomCooldown = 15 + Math.random() * 8;
    this.phantomWaitTimer = 0;
    this.phantomLookTime = 0;
    this.phantomFlickerTimer = 0;
    this.phantomDreadSwell = 0;
    this.poltergeistCooldown = 10 + Math.random() * 6;

    this.peripheralGhostRig.root.visible = false;
    this.peripheralState = 'idle';
    this.peripheralCooldown = 13 + Math.random() * 8;
    this.peripheralTimer = 0;
    this.wasPlayerMoving = false;
    this.mimicStepPending = false;
    this.mimicStepTimer = 0;
    this.mimicStepCooldown = 9;
    this.doorKnockCooldown = 14 + Math.random() * 6;
    this.phantomHumCooldown = 18 + Math.random() * 8;

    this.killedBy = null;
    this.jumpscareTimer = 0;
    this.grabHandsRig.root.visible = false;
    this.jumpscareLight.color.setHex(0xfff1dc);
    this.jumpscareLight.intensity = 0;
    this.sparkLifes.fill(0);

    // Reset Telemetry
    this.exitUnlocked = false;
    this.elapsedSeconds = 0;
    this.stamina = 100;
    this.exhausted = false;
    this.sanity = 100;
    this.redrawPaperMap();
    this.setPrompt(I18N[this.language].prompts.checkReception, 4.8);
  }

  private updateChunkStreaming(force = false): void {
    if (this.worldChunks.length === 0) return;
    const { cx, cz } = getChunkCoords(this.playerPos.x, this.playerPos.z);
    if (!force && cx === this.lastStreamChunkX && cz === this.lastStreamChunkZ) {
      return;
    }
    this.lastStreamChunkX = cx;
    this.lastStreamChunkZ = cz;

    const mergedColliders: PropCollider[] = [
      ...this.baseHospitalColliders,
      ...this.generatorColliders,
    ];

    for (let z = 0; z < CHUNK_COUNT; z++) {
      for (let x = 0; x < CHUNK_COUNT; x++) {
        const visible = Math.abs(x - cx) <= 1 && Math.abs(z - cz) <= 1;
        this.worldChunks[z][x].visible = visible;
        if (visible && this.chunkOutdoorColliders[z]?.[x]) {
          mergedColliders.push(...this.chunkOutdoorColliders[z][x]);
        }
      }
    }
    this.propColliders = mergedColliders;
  }

  private redrawPaperMap(): void {
    if (!this.mazeData) return;
    redrawCompoundPaperMap(this.textures.paperMapCtx, this.textures.paperMapTex, {
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      generators: this.generatorRigs.map((g) => ({ x: g.x, z: g.z, lit: g.lit })),
      hasMasterKey: this.hasMasterKey,
      curfewActive: this.curfewActive,
      language: this.language,
    });
  }

  private refreshSavedGameMeta(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) {
        this.cachedSavedMeta = { exists: false, generatorsLit: 0, elapsedSeconds: 0 };
        return;
      }
      const data = JSON.parse(raw) as OpenWorldSaveData;
      if (!data || data.version !== 1 || typeof data.seed !== 'number') {
        this.cachedSavedMeta = { exists: false, generatorsLit: 0, elapsedSeconds: 0 };
        return;
      }
      const litCount = Array.isArray(data.generatorsLit)
        ? data.generatorsLit.filter(Boolean).length
        : 0;
      this.cachedSavedMeta = {
        exists: true,
        generatorsLit: litCount,
        elapsedSeconds: Number(data.elapsedSeconds) || 0,
      };
    } catch {
      this.cachedSavedMeta = { exists: false, generatorsLit: 0, elapsedSeconds: 0 };
    }
  }

  private saveProgress(): void {
    if (typeof window === 'undefined' || !this.mazeData) return;
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    try {
      const payload: OpenWorldSaveData = {
        version: 1,
        seed: this.mazeData.seed,
        difficulty: this.difficulty,
        playerX: this.playerPos.x,
        playerZ: this.playerPos.z,
        playerYaw: this.camera.rotation.y,
        playerCrouching: this.crouching,
        hasFlashlight: this.hasFlashlight,
        flashlightOn: this.flashlightOn,
        battery: this.battery,
        batteriesCount: this.batteriesCount,
        sedativesCount: this.sedativesCount,
        flaresCount: this.flaresCount,
        throwablesQueue: [...this.throwablesQueue],
        hasMap: this.hasMap,
        hasMasterKey: this.hasMasterKey,
        generatorsLit: [
          Boolean(this.generatorRigs[0]?.lit),
          Boolean(this.generatorRigs[1]?.lit),
          Boolean(this.generatorRigs[2]?.lit),
        ],
        collectedItemIds: Array.from(this.collectedItemIds),
        elapsedSeconds: this.elapsedSeconds,
        sanity: this.sanity,
        savedAt: Date.now(),
      };
      window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
      this.refreshSavedGameMeta();
    } catch {
      // Ignore storage quota errors
    }
  }

  private clearSavedProgress(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(AUTOSAVE_KEY);
      this.cachedSavedMeta = { exists: false, generatorsLit: 0, elapsedSeconds: 0 };
    } catch {
      // Ignore storage errors
    }
  }

  public continueSavedGame(): void {
    if (typeof window === 'undefined') {
      this.startNewGame();
      return;
    }
    try {
      const raw = window.localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) {
        this.startNewGame();
        return;
      }
      const data = JSON.parse(raw) as OpenWorldSaveData;
      if (!data || data.version !== 1 || typeof data.seed !== 'number') {
        this.startNewGame();
        return;
      }

      this.audio.unlock();
      this.audio.playUiSelect(true);
      this.difficulty = data.difficulty === 'nightmare' ? 'nightmare' : 'normal';
      this.buildNewLevel(data.seed);

      this.playerPos.set(
        data.playerX,
        data.playerCrouching ? CROUCH_EYE_HEIGHT : STAND_EYE_HEIGHT,
        data.playerZ
      );
      this.crouching = Boolean(data.playerCrouching);
      this.currentEyeHeight = this.crouching ? CROUCH_EYE_HEIGHT : STAND_EYE_HEIGHT;
      this.camera.position.copy(this.playerPos);
      this.camera.rotation.set(0, Number(data.playerYaw) || Math.PI, 0, 'YXZ');
      this.prevCamYaw = this.camera.rotation.y;
      this.prevCamPitch = this.camera.rotation.x;
      this.currentZone = getZoneAtWorld(this.playerPos.x, this.playerPos.z);
      this.applyDifficultyAtmosphere(true);
      this.updateChunkStreaming(true);

      this.hasFlashlight = Boolean(data.hasFlashlight);
      this.flashlightOn = Boolean(data.flashlightOn) && this.hasFlashlight;
      this.battery = typeof data.battery === 'number' ? data.battery : 100;
      this.batteriesCount = data.batteriesCount || 0;
      this.sedativesCount = data.sedativesCount || 0;
      this.flaresCount = data.flaresCount || 0;
      this.throwablesQueue = Array.isArray(data.throwablesQueue) ? [...data.throwablesQueue] : [];
      this.hasMap = Boolean(data.hasMap);
      this.hasMasterKey = Boolean(data.hasMasterKey);
      this.elapsedSeconds = Number(data.elapsedSeconds) || 0;
      this.sanity = Math.max(10, Math.min(100, typeof data.sanity === 'number' ? data.sanity : 100));

      // Restore collected world items
      const collectedSet = new Set(data.collectedItemIds || []);
      this.collectedItemIds = collectedSet;
      for (const item of this.worldItems) {
        if (item.id && collectedSet.has(item.id)) {
          item.collected = true;
          item.floatingPart.visible = false;
          if (item.glintLight) item.glintLight.intensity = 0;
        }
      }

      // Restore generators & gate LEDs
      let litCount = 0;
      this.generatorRigs.forEach((gen, idx) => {
        const isLit = Boolean(data.generatorsLit?.[idx]);
        gen.lit = isLit;
        if (this.mazeData.generators[idx]) {
          this.mazeData.generators[idx].lit = isLit;
        }
        if (isLit) {
          litCount++;
          gen.leverAngle = -0.65;
          gen.leverPivot.rotation.x = -0.65;
          gen.statusBulbMat.color.setHex(0x22c55e);
          gen.statusBulbMat.emissive.setHex(0x4ade80);
          gen.light.color.setHex(0x4ade80);
          gen.light.intensity = 2.6;
          if (this.mainGateRig?.generatorLeds[idx]) {
            this.mainGateRig.generatorLeds[idx].material = this.mainGateRig.ledUnlockedMat;
          }
        }
      });
      this.keysCollected = litCount;

      if (this.hasMasterKey && this.mainGateRig) {
        this.mainGateRig.masterKeyLed.material = this.mainGateRig.ledKeyGoldMat;
      }

      this.syncGateUnlockVisuals();
      this.redrawPaperMap();

      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprinting = false;
      this.touchLeanDir = 0;
      this.phase = 'playing';
      this.wakeFadeTimer = 0.55;
      this.transitionFade = 1;
      if (!this.isTouchControlsActive()) {
        this.lockPointer();
      }
      this.setPrompt(I18N[this.language].prompts.zoneNames[this.currentZone], 3.2);
      this.emitHud();
    } catch {
      this.startNewGame();
    }
  }

  private syncGateUnlockVisuals(): void {
    const litCount = this.generatorRigs.filter((g) => g.lit).length;
    this.keysCollected = litCount;
    const allReady = litCount >= TOTAL_GENERATORS && this.hasMasterKey;
    this.exitUnlocked = allReady;
    if (allReady && this.mainGateRig) {
      this.mainGateRig.signMaterial.map = this.textures.exitUnlockedMap;
      this.mainGateRig.signMaterial.emissiveMap = this.textures.exitUnlockedMap;
      this.mainGateRig.signMaterial.needsUpdate = true;
      this.mainGateRig.exitLight.color.setHex(0x22c55e);
      this.mainGateRig.exitLight.intensity = 4.2;
    }
  }

  private pickRandomOpenCell(): WorldPoint {
    const list =
      Math.random() < 0.72
        ? this.mazeData.hospitalPatrolWaypoints
        : this.mazeData.courtyardPatrolWaypoints;
    if (list.length > 0) {
      return { ...list[Math.floor(Math.random() * list.length)] };
    }
    return { ...this.mazeData.nurseStart };
  }

  private pickRandomHallwayCell(): WorldPoint {
    const list = this.mazeData.patrolWaypoints;
    if (list.length > 0) {
      return { ...list[Math.floor(Math.random() * list.length)] };
    }
    return { ...this.mazeData.eelStart };
  }

  private pickSharkCell(): WorldPoint {
    const list = this.mazeData.sharkWaypoints;
    if (list.length > 0) {
      return { ...list[Math.floor(Math.random() * list.length)] };
    }
    return { ...this.mazeData.sharkStart };
  }

  private setPrompt(msg: string, duration = 3.2): void {
    this.promptMessage = msg;
    this.promptTimer = duration;
  }

  private isTouchControlsActive(): boolean {
    return this.touchControlsOverride ?? this.isTouchDevice;
  }

  public setTouchControlsEnabled(enabled: boolean): void {
    this.touchControlsOverride = enabled;
    if (enabled && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprinting = false;
    this.touchLeanDir = 0;
    this.emitHud();
  }

  public setTouchMove(x: number, y: number, sprinting: boolean): void {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveY = Math.max(-1, Math.min(1, y));
    this.touchSprinting = sprinting;
  }

  public setTouchLean(dir: -1 | 0 | 1): void {
    this.touchLeanDir = dir;
  }

  public applyTouchLook(deltaX: number, deltaY: number): void {
    if (this.phase !== 'playing' && this.phase !== 'escaping') return;
    const lookScale = 0.0042 * this.sensitivity;
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y -= deltaX * lookScale;
    this.camera.rotation.x = Math.max(
      -Math.PI * 0.44,
      Math.min(Math.PI * 0.44, this.camera.rotation.x - deltaY * lookScale)
    );
  }

  public openInventory(): void {
    if (this.phase !== 'playing' || this.inventoryOpen) return;
    this.inventoryOpen = true;
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprinting = false;
    this.touchLeanDir = 0;
    this.audio.unlock();
    this.audio.setInventoryMuffled(true);
    this.audio.playInventoryToggle(true);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.emitHud();
  }

  public closeInventory(): void {
    if (!this.inventoryOpen) return;
    this.inventoryOpen = false;
    this.audio.setInventoryMuffled(false);
    this.audio.playInventoryToggle(false);
    if (this.phase === 'playing' && !this.isTouchControlsActive()) {
      this.lockPointer();
    }
    this.emitHud();
  }

  public toggleInventory(): void {
    if (this.phase !== 'playing') return;
    if (this.inventoryOpen) {
      this.closeInventory();
    } else {
      this.openInventory();
    }
  }

  public toggleFlashlight(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    const tPrompts = I18N[this.language].prompts;
    if (!this.hasFlashlight) {
      this.setPrompt(tPrompts.noFlashlight, 2.4);
      this.emitHud();
      return;
    }
    if (this.battery > 1) {
      this.flashlightOn = !this.flashlightOn;
      this.audio.playFlashlightClick(this.flashlightOn);
      this.alertNurseToSound(this.playerPos.x, this.playerPos.z, 13, false);
    } else {
      this.flashlightOn = false;
      this.audio.playFlashlightClick(false);
      this.setPrompt(
        this.batteriesCount > 0 ? tPrompts.batteryEmptyReload : tPrompts.batteryDepleted,
        2.4
      );
    }
    this.emitHud();
  }

  public useBattery(): void {
    if (this.phase !== 'playing') return;
    const tPrompts = I18N[this.language].prompts;
    if (!this.hasFlashlight) {
      this.setPrompt(tPrompts.findFlashlightFirst, 2.0);
      return;
    }
    if (this.batteriesCount <= 0) {
      this.setPrompt(tPrompts.noSpareBatteries, 2.0);
      return;
    }
    if (this.battery >= 98) {
      this.setPrompt(tPrompts.flashlightFull, 1.8);
      return;
    }
    this.audio.unlock();
    this.batteriesCount -= 1;
    this.battery = Math.min(100, this.battery + 65);
    this.audio.playItemPickup('battery');
    this.setPrompt(tPrompts.batteryReloaded, 2.2);
    this.saveProgress();
    this.emitHud();
  }

  public useSedative(): void {
    if (this.phase !== 'playing') return;
    const tPrompts = I18N[this.language].prompts;
    if (this.sedativesCount <= 0) {
      this.setPrompt(tPrompts.noSedatives, 2.0);
      return;
    }
    if (this.sanity >= 98) {
      this.setPrompt(tPrompts.sedativeNotNeeded, 1.8);
      return;
    }
    this.audio.unlock();
    this.sedativesCount -= 1;
    this.sanity = Math.min(100, this.sanity + 45);
    this.phantomFlickerTimer = 0;
    this.phantomDreadSwell = 0;
    this.audio.playSedativeUse();
    this.triggerFpInteract('sedative', 0.46, 0.1);
    this.setPrompt(tPrompts.sedativeUsed, 2.8);
    this.saveProgress();
    this.emitHud();
  }

  private triggerFpInteract(
    kind: FirstPersonInteractKind,
    duration = 0.34,
    dip = 0.2
  ): void {
    this.fpInteractKind = kind;
    this.fpInteractDuration = duration;
    this.fpInteractTimer = duration;
    this.cameraInteractDip = Math.max(this.cameraInteractDip, dip);
  }

  public toggleMap(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    if (!this.hasMap) {
      this.setPrompt(I18N[this.language].prompts.needMapFirst, 2.4);
      this.emitHud();
      return;
    }
    this.mapOpen = !this.mapOpen;
    this.audio.playPaperMapRustle();
    if (this.mapOpen) {
      this.redrawPaperMap();
      if (!this.flashlightOn) {
        this.setPrompt(I18N[this.language].prompts.mapHint, 2.4);
      }
    }
    this.emitHud();
  }

  public interact(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    const tPrompts = I18N[this.language].prompts;

    // 1. Check Power Generator Lever Interaction
    if (this.interactGenerator) {
      const gen = this.interactGenerator;
      if (gen.lit) {
        this.setPrompt(tPrompts.generatorAlreadyOn, 1.8);
        return;
      }
      gen.lit = true;
      gen.statusBulbMat.color.setHex(0x22c55e);
      gen.statusBulbMat.emissive.setHex(0x4ade80);
      gen.light.color.setHex(0x4ade80);
      gen.light.intensity = 2.6;

      if (this.mazeData.generators[gen.index - 1]) {
        this.mazeData.generators[gen.index - 1].lit = true;
      }
      if (this.mainGateRig?.generatorLeds[gen.index - 1]) {
        this.mainGateRig.generatorLeds[gen.index - 1].material = this.mainGateRig.ledUnlockedMat;
      }

      this.audio.playLeverPull(gen.x, 1.15, gen.z);
      this.audio.playGeneratorStart(gen.x, 1.2, gen.z);
      this.triggerFpInteract('lever', 0.42, 0.24);
      this.spawnBoneSawSparks(gen.x, 1.15, gen.z, 12);
      this.alertEelToSound(gen.x, gen.z, 46);
      this.alertNurseToSound(gen.x, gen.z, 40, true);

      this.multiplayer.notifyGeneratorLit(gen.index);
      this.syncGateUnlockVisuals();
      this.redrawPaperMap();
      this.sanity = Math.min(100, this.sanity + 16);

      if (this.exitUnlocked) {
        this.setPrompt(tPrompts.gateReady, 4.8);
      } else if (this.keysCollected >= TOTAL_GENERATORS) {
        this.setPrompt(tPrompts.allGeneratorsLit, 4.8);
      } else {
        this.setPrompt(tPrompts.generatorLit(this.keysCollected, TOTAL_GENERATORS), 3.4);
      }

      this.interactGenerator = null;
      this.interactPrompt = null;
      this.saveProgress();
      this.emitHud();
      return;
    }

    // 2. Check South Compound Main Gate Interaction
    if (this.interactGate) {
      if (this.exitUnlocked) {
        this.beginEscapeSequence();
      } else {
        this.setPrompt(
          tPrompts.elevatorLocked(TOTAL_GENERATORS - this.keysCollected, this.hasMasterKey),
          2.2
        );
      }
      return;
    }

    // 3. Check Physical Hinged Hospital Ward Door Interaction
    if (this.interactDoor) {
      const door = this.interactDoor;
      door.isOpen = !door.isOpen;
      door.targetAngle = door.isOpen ? 1.52 : 0;
      const speedMag = Math.hypot(this.playerVel.x, this.playerVel.y);
      const isSlam = !door.isOpen && speedMag > 4.2;
      this.audio.playDoorCreak(door.x, 1.35, door.z, door.isOpen, isSlam);
      this.triggerFpInteract('door', 0.3, 0.14);
      if (isSlam) {
        this.alertNurseToSound(door.x, door.z, 24, true);
        this.alertEelToSound(door.x, door.z, 20);
      }
      const doorIdx = this.doors.indexOf(door);
      if (doorIdx !== -1) {
        this.multiplayer.notifyDoorToggle(doorIdx, door.isOpen);
      }
      this.interactPrompt = door.isOpen ? tPrompts.closeDoorPrompt : tPrompts.openDoorPrompt;
      this.emitHud();
      return;
    }

    // 4. Check Scavengable World Item Interaction
    if (!this.interactTarget) return;
    const item = this.interactTarget;
    if (item.collected) return;

    item.collected = true;
    if (item.id) this.collectedItemIds.add(item.id);
    item.floatingPart.visible = false;
    if (item.glintLight) item.glintLight.intensity = 0;
    this.triggerFpInteract('pickup', 0.32, 0.22);

    if (item.kind === 'flashlight') {
      this.hasFlashlight = true;
      this.flashlightOn = true;
      this.battery = 100;
      this.audio.playItemPickup('flashlight');
      this.setPrompt(tPrompts.flashlightAcquired, 3.4);
    } else if (item.kind === 'battery') {
      this.batteriesCount += 1;
      this.audio.playItemPickup('battery');
      this.setPrompt(tPrompts.batteryAcquired, 2.4);
    } else if (item.kind === 'map') {
      this.hasMap = true;
      this.audio.playPaperMapRustle();
      this.redrawPaperMap();
      this.setPrompt(tPrompts.mapAcquired, 3.4);
    } else if (item.kind === 'sedative') {
      this.sedativesCount += 1;
      this.audio.playItemPickup('battery');
      this.setPrompt(tPrompts.sedativeAcquired(this.sedativesCount), 3.2);
    } else if (item.kind === 'master_key' || item.kind === 'key') {
      this.hasMasterKey = true;
      this.sanity = Math.min(100, this.sanity + 14);
      this.audio.playItemPickup('key', TOTAL_KEYS, TOTAL_KEYS);
      if (this.mainGateRig) {
        this.mainGateRig.masterKeyLed.material = this.mainGateRig.ledKeyGoldMat;
      }
      this.syncGateUnlockVisuals();
      this.redrawPaperMap();
      this.setPrompt(
        this.exitUnlocked ? tPrompts.gateReady : tPrompts.masterKeyAcquired,
        4.6
      );
    } else if (item.kind === 'flare') {
      this.flaresCount += 1;
      this.audio.playItemPickup('battery');
      this.setPrompt(tPrompts.flareAcquired(this.flaresCount), 3.0);
    } else {
      this.throwablesQueue.push(item.kind);
      this.audio.playItemPickup(item.kind);
      this.setPrompt(tPrompts.throwableAcquired(item.kind), 2.8);
    }

    this.interactTarget = null;
    this.interactPrompt = null;
    this.saveProgress();
    this.emitHud();
  }

  private beginEscapeSequence(): void {
    if (this.phase === 'escaping' || this.phase === 'escaped') return;
    this.phase = 'escaping';
    this.escapeTimer = 0;
    this.escapeWhiteFade = 0;
    this.inventoryOpen = false;
    this.mapOpen = false;
    this.interactTarget = null;
    this.interactGenerator = null;
    this.interactDoor = null;
    this.interactGate = false;
    this.interactPrompt = null;
    this.audio.setInventoryMuffled(false);

    if (this.mainGateRig) {
      this.mainGateRig.floodLightL.intensity = 15.0;
      this.mainGateRig.floodLightR.intensity = 15.0;
      this.mainGateRig.floodBulbMat.emissiveIntensity = 3.8;
    }

    this.audio.playEscapeSiren();
    this.setPrompt(I18N[this.language].prompts.escapeSprintNow, 5.0);

    // Rally all 3 monsters just behind the player in the South Yard for a cinematic pursuit
    const ex = this.mazeData.exitWorldPos;
    this.eelPos.set(ex.x - 4.5, 0, ex.z - 15.5);
    this.eelState = 'chase';
    this.eelTarget = { x: ex.x, z: ex.z };
    this.nursePos.set(ex.x + 4.0, 0, ex.z - 13.5);
    this.nurseState = 'chase';
    this.nurseTarget = { x: ex.x, z: ex.z };
    this.sharkPos.set(ex.x, 0, ex.z - 17.5);
    this.sharkState = 'breaching';
    this.sharkStateTimer = 5.0;
    this.sharkSubmergeAmount = 0;
    this.sharkTarget = { x: ex.x, z: ex.z };

    this.emitHud();
  }

  private completeEscape(): void {
    this.phase = 'escaped';
    this.escapeWhiteFade = 1;
    this.clearSavedProgress();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    if (this.bestTimeSeconds === null || this.elapsedSeconds < this.bestTimeSeconds) {
      this.bestTimeSeconds = this.elapsedSeconds;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(BEST_TIME_KEY, String(this.elapsedSeconds));
      }
    }
    this.audio.updateAmbience(false, 1, 0, false, false, false, 0, 100, 0, true);
    this.emitHud();
  }

  public throwDistraction(): void {
    if (this.phase !== 'playing') return;
    const kind = this.throwablesQueue.shift();
    if (!kind) {
      this.setPrompt(I18N[this.language].prompts.noThrowables, 1.8);
      this.emitHud();
      return;
    }
    this.audio.unlock();
    this.launchProjectile(kind);
    this.emitHud();
  }

  public throwFlare(): void {
    if (this.phase !== 'playing') return;
    const tPrompts = I18N[this.language].prompts;
    if (this.flaresCount <= 0) {
      this.setPrompt(tPrompts.noFlares, 1.8);
      this.emitHud();
      return;
    }
    this.audio.unlock();
    this.flaresCount -= 1;
    this.launchProjectile('flare');
    this.setPrompt(tPrompts.flareThrown, 2.2);
    this.saveProgress();
    this.emitHud();
  }

  private launchProjectile(kind: 'bottle' | 'eraser' | 'flare'): void {
    this.triggerFpInteract('throw', 0.3, 0.12);
    this.camera.getWorldDirection(_forward);
    const mesh = this.itemBuilder.createThrowableMesh(kind);
    const startPos = new THREE.Vector3()
      .copy(this.camera.position)
      .addScaledVector(_forward, 0.45);
    startPos.y -= 0.12;
    mesh.position.copy(startPos);
    this.mazeGroup.add(mesh);

    const vel = new THREE.Vector3()
      .copy(_forward)
      .multiplyScalar(kind === 'flare' ? 12.6 : 11.8);
    vel.y += 2.6;

    this.thrownProjectiles.push({
      kind,
      mesh,
      pos: startPos,
      vel,
      bounced: false,
    });

    if (kind === 'bottle' || kind === 'eraser') {
      this.multiplayer.notifyThrow(kind, startPos.x, startPos.y, startPos.z, vel.x, vel.y, vel.z);
    }
  }

  private spawnLitFlare(x: number, z: number): void {
    this.multiplayer.notifyFlare(x, z);
    const grp = new THREE.Group();
    grp.position.set(x, 0.04, z);
    const stick = this.itemBuilder.createThrowableMesh('flare');
    stick.rotation.z = Math.PI * 0.46;
    grp.add(stick);

    const glowGeo = new THREE.SphereGeometry(0.08, 8, 6);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff3b4e });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.set(0.11, 0.03, 0);
    grp.add(glow);

    const light = new THREE.PointLight(0xff2233, 5.4, 15.5, 1.6);
    light.position.set(0, 0.32, 0);
    grp.add(light);

    this.mazeGroup.add(grp);
    this.audio.playFlareIgnite(x, 0.2, z);
    this.activeLitFlares.push({
      mesh: grp,
      light,
      x,
      z,
      timer: 6.5,
      sparkTimer: 0,
    });
  }

  public throwSpecificDistraction(preferredKind: 'bottle' | 'eraser'): void {
    if (this.phase !== 'playing') return;
    const idx = this.throwablesQueue.indexOf(preferredKind);
    if (idx === -1) {
      this.throwDistraction();
      return;
    }
    this.throwablesQueue.splice(idx, 1);
    this.audio.unlock();
    this.launchProjectile(preferredKind);
    this.saveProgress();
    this.emitHud();
  }

  public useInventoryItem(
    kind: 'flashlight' | 'battery' | 'sedative' | 'map' | 'bottle' | 'eraser' | 'flare'
  ): void {
    if (this.phase !== 'playing') return;
    if (kind === 'flashlight') {
      this.toggleFlashlight();
    } else if (kind === 'battery') {
      this.useBattery();
    } else if (kind === 'sedative') {
      this.useSedative();
    } else if (kind === 'map') {
      if (!this.mapOpen) {
        this.toggleMap();
      }
    } else if (kind === 'bottle' || kind === 'eraser') {
      this.throwSpecificDistraction(kind);
    } else if (kind === 'flare') {
      this.throwFlare();
    }
    this.closeInventory();
  }

  public useInventorySlot(slot: 1 | 2 | 3 | 4 | 5): void {
    if (this.phase !== 'playing') return;
    if (slot === 1) {
      this.toggleFlashlight();
    } else if (slot === 2) {
      this.useBattery();
    } else if (slot === 4) {
      this.throwDistraction();
    } else if (slot === 5) {
      this.throwFlare();
    }
  }

  public toggleCrouch(): void {
    if (this.phase !== 'playing') return;
    this.crouching = !this.crouching;
    this.emitHud();
  }

  public setOrientationPaused(paused: boolean): void {
    if (this.orientationPaused === paused) return;
    this.orientationPaused = paused;
    if (paused) {
      this.keys.clear();
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprinting = false;
      this.touchLeanDir = 0;
      this.audio.updateMenuAmbience(false);
      this.audio.updateAmbience(false, 1, 0, false, false, false, 0, 100);
    } else {
      // Reset clock delta so timers don't jump after returning from portrait mode
      this.clock.getDelta();
    }
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprinting = false;
    this.touchLeanDir = 0;
    this.inventoryOpen = false;
    this.audio.setInventoryMuffled(false);
    this.saveProgress();
    this.phase = 'paused';
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.emitHud();
  }

  public startNewGame(): void {
    try {
      this.audio.unlock();
      this.audio.playUiSelect(true);
    } catch {}
    this.clearSavedProgress();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprinting = false;
    this.touchLeanDir = 0;

    this.beginGameplayImmediate();
  }

  private beginGameplayImmediate(): void {
    this.buildNewLevel();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprinting = false;
    this.touchLeanDir = 0;
    this.phase = 'playing';
    this.wakeFadeTimer = 0.55;
    this.transitionFade = 1;
    if (!this.isTouchControlsActive()) {
      this.lockPointer();
    }
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.phase === 'paused') {
      this.audio.unlock();
      this.audio.playUiSelect(false);
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprinting = false;
      this.touchLeanDir = 0;
      this.phase = 'playing';
      if (!this.isTouchControlsActive()) {
        this.lockPointer();
      }
      this.emitHud();
    }
  }

  public returnToMenu(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.audio.setInventoryMuffled(false);
    this.audio.playUiSelect(false);
    this.inventoryOpen = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprinting = false;
    this.touchLeanDir = 0;
    this.buildNewLevel();
    this.phase = 'menu';
    this.transitionTimer = 0;
    this.transitionFade = 0;
    this.escapeTimer = 0;
    this.escapeWhiteFade = 0;
    this.wakeFadeTimer = 0;
    this.camera.fov = 72;
    this.camera.updateProjectionMatrix();
    this.audio.updateAmbience(false, 1, 0, false, false, false, 0, 100);
    this.emitHud();
  }

  public unlockMenuAudio(): void {
    this.audio.unlock();
  }

  public playStudioIntroIfUnlocked(): void {
    this.audio.playStudioIntro(false);
  }

  public unlockAndPlayStudioIntro(): void {
    this.audio.playStudioIntro(true);
  }

  public playUiHover(): void {
    this.audio.playUiHover();
  }

  public playUiSelect(heavy = false): void {
    this.audio.unlock();
    this.audio.playUiSelect(heavy);
  }

  public toggleLanguage(): void {
    this.audio.unlock();
    this.audio.playUiSelect(false);
    this.language = this.language === 'vi' ? 'en' : 'vi';
    this.emitHud();
  }

  public cycleDifficulty(): void {
    this.audio.unlock();
    this.audio.playUiSelect(false);
    this.difficulty = this.difficulty === 'normal' ? 'nightmare' : 'normal';
    this.applyDifficultyAtmosphere();
    this.emitHud();
  }

  public cycleGraphicsQuality(): void {
    this.audio.unlock();
    this.audio.playUiSelect(false);
    const order: GraphicsQuality[] = ['performance', 'balanced', 'ultra'];
    const idx = order.indexOf(this.graphicsQuality);
    const next = order[(idx + 1) % order.length];
    this.setGraphicsQuality(next);
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = this.isSoftwareGl ? 'performance' : quality;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const maxDpr =
      this.graphicsQuality === 'performance'
        ? 1
        : this.graphicsQuality === 'balanced'
          ? 1.35
          : 2;
    const pr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr);

    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled =
      !this.isSoftwareGl && this.graphicsQuality !== 'performance';
    this.renderer.shadowMap.needsUpdate = true;

    const flashSize =
      this.graphicsQuality === 'ultra' ? 2048 : this.graphicsQuality === 'balanced' ? 1024 : 512;
    this.flashlight.castShadow = !this.isSoftwareGl && this.graphicsQuality !== 'performance';
    if (
      this.flashlight.shadow.mapSize.width !== flashSize &&
      this.flashlight.shadow.map
    ) {
      this.flashlight.shadow.map.dispose();
      this.flashlight.shadow.map = null;
    }
    this.flashlight.shadow.mapSize.set(flashSize, flashSize);

    const shadowCasters =
      this.graphicsQuality === 'ultra' ? 2 : this.graphicsQuality === 'balanced' ? 1 : 0;
    this.ceilingLightPool.forEach((pLight, idx) => {
      pLight.castShadow = !this.isSoftwareGl && idx < shadowCasters;
    });

    this.dustMat.uniforms.uPixelRatio.value = pr;
    if (this.postProcessor) {
      this.postProcessor.setQualityMode(this.graphicsQuality, width, height, pr);
    }
    this.emitHud();
  }

  public getRayTracing(): boolean {
    return this.rayTracing;
  }

  public toggleRayTracing(): void {
    this.setRayTracing(!this.rayTracing);
  }

  public setRayTracing(enabled: boolean): void {
    this.rayTracing = enabled;
    if (this.flashlight && !this.isSoftwareGl) {
      const flashSize = enabled
        ? 4096
        : this.graphicsQuality === 'ultra'
          ? 2048
          : this.graphicsQuality === 'balanced'
            ? 1024
            : 512;
      if (this.flashlight.shadow.mapSize.width !== flashSize && this.flashlight.shadow.map) {
        this.flashlight.shadow.map.dispose();
        this.flashlight.shadow.map = null;
      }
      this.flashlight.shadow.mapSize.set(flashSize, flashSize);
    }
    if (this.indoorFloorMat) {
      this.indoorFloorMat.clearcoat = enabled ? 1.0 : 0.8;
      this.indoorFloorMat.clearcoatRoughness = enabled ? 0.05 : 0.15;
      this.indoorFloorMat.reflectivity = enabled ? 0.95 : 0.5;
    }
    if (this.culvertWaterMat) {
      this.culvertWaterMat.roughness = enabled ? 0.02 : 0.08;
      this.culvertWaterMat.metalness = enabled ? 0.45 : 0.25;
      this.culvertWaterMat.clearcoatRoughness = enabled ? 0.02 : 0.06;
      this.culvertWaterMat.reflectivity = enabled ? 1.0 : 0.5;
    }
    if (this.postProcessor) {
      this.postProcessor.setRayTracing(enabled);
    }
    this.emitHud();
  }

  public openCoopLobby(): void {
    this.coopLobbyOpen = true;
    this.audio.playUiSelect(false);
    this.emitHud();
  }

  public closeCoopLobby(): void {
    this.coopLobbyOpen = false;
    this.multiplayer.leaveRoom();
    this.audio.playUiSelect(false);
    this.emitHud();
  }

  public async hostCoopRoom(playerName: string): Promise<string> {
    this.audio.playUiSelect(true);
    const code = await this.multiplayer.hostRoom(playerName);
    this.emitHud();
    return code;
  }

  public async joinCoopRoom(code: string, playerName: string): Promise<boolean> {
    this.audio.playUiSelect(true);
    const success = await this.multiplayer.joinRoom(code, playerName);
    this.emitHud();
    return success;
  }

  public leaveCoopRoom(): void {
    this.multiplayer.leaveRoom();
    this.emitHud();
  }

  public launchCoopGame(): void {
    this.multiplayer.launchGame();
    this.coopLobbyOpen = false;
    this.startNewGame();
  }

  public async toggleCoopVoiceChat(): Promise<boolean> {
    const active = await this.multiplayer.toggleVoiceChat(this.audio);
    this.emitHud();
    return active;
  }

  public setHoldingRevive(holding: boolean): void {
    this.isHoldingRevive = holding;
  }

  private applyDifficultyAtmosphere(immediate = false): void {
    const isNightmare = this.difficulty === 'nightmare';
    const isMenu = this.phase === 'menu' || this.phase === 'starting';

    if (isMenu) {
      this.targetAmbientIntensity = isNightmare ? 0.08 : 0.14;
      this.targetHemiIntensity = isNightmare ? 0.14 : 0.22;
      this.targetFogDensity = isNightmare ? 0.105 : 0.088;
      this.targetFogColor.setHex(0x090e16);
      this.targetExposure = 1.02;
    } else {
      const isOutdoor = this.currentZone === 'courtyard' || this.currentZone === 'gate';
      if (isOutdoor) {
        this.targetAmbientIntensity = isNightmare ? 0.12 : 0.21;
        this.targetHemiIntensity = isNightmare ? 0.22 : 0.36;
        this.targetFogDensity = isNightmare ? 0.052 : 0.041;
        this.targetFogColor.setHex(0x0c1520);
        this.targetExposure = 1.14;
      } else if (this.currentZone === 'culvert') {
        this.targetAmbientIntensity = isNightmare ? 0.065 : 0.13;
        this.targetHemiIntensity = isNightmare ? 0.12 : 0.22;
        this.targetFogDensity = isNightmare ? 0.095 : 0.072;
        this.targetFogColor.setHex(0x060d12);
        this.targetExposure = 1.06;
      } else {
        this.targetAmbientIntensity = isNightmare ? 0.07 : 0.15;
        this.targetHemiIntensity = isNightmare ? 0.12 : 0.23;
        this.targetFogDensity = isNightmare ? 0.106 : 0.086;
        this.targetFogColor.setHex(0x090e16);
        this.targetExposure = 1.08;
      }
    }

    if (immediate) {
      this.ambientLight.intensity = this.targetAmbientIntensity;
      this.hemiLight.intensity = this.targetHemiIntensity;
      this.renderer.toneMappingExposure = this.targetExposure;
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.density = this.targetFogDensity;
        this.scene.fog.color.copy(this.targetFogColor);
      }
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.copy(this.targetFogColor);
      }
    }
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHud();
  }

  public setSensitivity(val: number): void {
    this.sensitivity = Math.max(0.3, Math.min(2.2, val));
    this.controls.pointerSpeed = this.sensitivity;
    this.emitHud();
  }

  public lockPointer(): void {
    if (this.isTouchControlsActive()) return;
    try {
      if (document.pointerLockElement !== this.renderer.domElement) {
        this.controls.lock();
      }
    } catch {
      // Ignore pointer lock rejection
    }
  }

  private onPointerLockChange(): void {
    if (this.isTouchControlsActive()) return;
    const locked = document.pointerLockElement === this.renderer.domElement;
    if (!locked && this.phase === 'playing') {
      this.keys.clear();
      this.saveProgress();
      this.phase = 'paused';
      this.emitHud();
    }
  }

  private onMouseDown(e: MouseEvent): void {
    if (this.phase !== 'playing' || this.isTouchControlsActive()) return;
    if (e.button === 0) {
      if (
        document.pointerLockElement === this.renderer.domElement &&
        (this.interactTarget || this.interactGenerator || this.interactDoor || this.interactGate)
      ) {
        this.interact();
      } else {
        this.lockPointer();
      }
    } else if (e.button === 2) {
      e.preventDefault();
      if (document.pointerLockElement === this.renderer.domElement) {
        this.throwDistraction();
      }
    }
  }

  private onKeyDown(e: KeyboardEvent): void {
    this.keys.add(e.code);

    if (this.phase === 'playing') {
      if ((e.code === 'Tab' || e.code === 'KeyI') && !e.repeat) {
        e.preventDefault();
        this.toggleInventory();
        return;
      }
      if (e.code === 'Escape' && this.inventoryOpen && !e.repeat) {
        e.preventDefault();
        this.closeInventory();
        return;
      }
      if (this.inventoryOpen) {
        return;
      }

      if (e.code === 'KeyF' && !e.repeat) {
        this.toggleFlashlight();
      } else if ((e.code === 'KeyC' || e.code === 'ControlLeft') && !e.repeat) {
        this.toggleCrouch();
      } else if (
        e.code === 'KeyE' &&
        !e.repeat &&
        (this.interactTarget || this.interactGenerator || this.interactDoor || this.interactGate)
      ) {
        this.interact();
      } else if (e.code === 'KeyG' && !e.repeat) {
        this.throwDistraction();
      } else if (e.code === 'KeyR' && !e.repeat) {
        this.throwFlare();
      } else if (e.code === 'KeyM' && !e.repeat) {
        this.toggleMap();
      } else if (e.code === 'Digit1' && !e.repeat) {
        this.useInventorySlot(1);
      } else if (e.code === 'Digit2' && !e.repeat) {
        this.useInventorySlot(2);
      } else if (e.code === 'Digit3' && !e.repeat) {
        this.useInventorySlot(3);
      } else if (e.code === 'Digit4' && !e.repeat) {
        this.useInventorySlot(4);
      } else if (e.code === 'Digit5' && !e.repeat) {
        this.useInventorySlot(5);
      }
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private onResize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    const pr = this.renderer.getPixelRatio();
    this.dustMat.uniforms.uPixelRatio.value = pr;
    if (this.postProcessor) {
      this.postProcessor.resize(width, height, pr, this.graphicsQuality !== 'ultra');
    }
  }

  private updateNearestCeilingLights(time: number): number {
    const poolCount = this.ceilingLightPool.length;
    const topIndices = new Array<number>(poolCount).fill(-1);
    const topDists = new Array<number>(poolCount).fill(Infinity);

    const px = this.playerPos.x;
    const pz = this.playerPos.z;

    for (let i = 0; i < this.lightFixtures.length; i++) {
      const f = this.lightFixtures[i];
      const dx = f.x - px;
      const dz = f.z - pz;
      const dSq = dx * dx + dz * dz;

      if (dSq < topDists[poolCount - 1]) {
        let insertIdx = poolCount - 1;
        while (insertIdx > 0 && dSq < topDists[insertIdx - 1]) {
          topDists[insertIdx] = topDists[insertIdx - 1];
          topIndices[insertIdx] = topIndices[insertIdx - 1];
          insertIdx--;
        }
        topDists[insertIdx] = dSq;
        topIndices[insertIdx] = i;
      }
    }

    let avgFlicker = 0;
    for (let k = 0; k < poolCount; k++) {
      const light = this.ceilingLightPool[k];
      const fIdx = topIndices[k];
      if (fIdx === -1) {
        light.intensity = 0;
        continue;
      }
      const fix = this.lightFixtures[fIdx];
      light.position.set(fix.x, fix.y ?? WALL_HEIGHT - 0.36, fix.z);
      light.color.setHex(fix.color ?? 0xd8f3ff);

      if (time < fix.popFlashUntil) {
        light.intensity = 4.6;
        avgFlicker += 0.2;
        continue;
      }
      if (time < fix.disabledUntil) {
        light.intensity = 0;
        continue;
      }

      const wave =
        Math.sin(time * 22 + fix.seed) * 0.08 +
        Math.sin(time * 6.8 + fix.seed * 2) * 0.14;
      const stutter =
        Math.sin(time * 2.7 + fix.seed * 5) > 0.88 &&
        Math.sin(time * 47 + fix.seed) > 0.15
          ? 0.12
          : 1.0;
      const emStrobe =
        this.chaseElectromagnetic > 0.15 &&
        Math.sin(time * 44 + fix.seed) > 0.35 - this.chaseElectromagnetic * 0.45
          ? 0.08
          : 1.0;

      const intensity = Math.max(0.08, (1.45 + wave) * stutter * emStrobe);
      light.intensity = intensity;
      avgFlicker += stutter * emStrobe;

      this.dustPoolPositions[k].copy(light.position);
      this.dustPoolIntensities[k] = intensity;
    }

    // Track nearest moonlight transom window for floor bounce spill
    if (this.mazeData.moonlightWindows.length > 0) {
      let bestMw = this.mazeData.moonlightWindows[0];
      let bestDistSq = Infinity;
      for (let i = 0; i < this.mazeData.moonlightWindows.length; i++) {
        const mw = this.mazeData.moonlightWindows[i];
        const dx = mw.x - px;
        const dz = mw.z - pz;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestMw = mw;
        }
      }
      this.moonlightSpillLight.position.set(
        bestMw.x + Math.sin(bestMw.rotY) * 1.15,
        2.1,
        bestMw.z + Math.cos(bestMw.rotY) * 1.15
      );
      this.moonlightSpillLight.intensity = bestDistSq < 196 ? 1.05 : 0;
    } else {
      this.moonlightSpillLight.intensity = 0;
    }

    return avgFlicker / Math.max(1, poolCount);
  }

  private getActiveLeanDirection(): -1 | 0 | 1 {
    if (this.touchLeanDir !== 0) return this.touchLeanDir;
    const left = this.keys.has('KeyQ');
    const right =
      this.keys.has('KeyE') &&
      this.interactTarget === null &&
      this.interactGenerator === null &&
      this.interactDoor === null &&
      !this.interactGate;
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  private updatePlayer(
    delta: number,
    allowPastGate = false
  ): { sprinting: boolean; moving: boolean; speedMag: number } {
    let moveX = this.touchMoveX;
    let moveZ = this.touchMoveY;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;

    const rawMag = Math.hypot(moveX, moveZ);
    const moving = rawMag > 0.08;
    const wantsSprint =
      !this.isDowned &&
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprinting) &&
      moving &&
      !this.crouching;
    const isSprinting = wantsSprint && !this.exhausted && this.stamina > 0;

    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - 25 * delta);
      if (this.stamina <= 0.1) {
        this.exhausted = true;
      }
    } else {
      const regenRate = moving ? 12 : 20;
      this.stamina = Math.min(100, this.stamina + regenRate * delta);
      if (this.exhausted && this.stamina >= 28) {
        this.exhausted = false;
      }
    }

    if (this.isDowned) {
      this.downedTimer = Math.max(0, this.downedTimer - delta);
      if (this.downedTimer <= 0 && this.phase === 'playing') {
        this.triggerJumpscare('nurse');
      }
    }

    const analogScale = isSprinting ? 1 : Math.min(1, rawMag);
    const baseSpeed = this.isDowned
      ? 0.75
      : this.crouching
        ? CROUCH_SPEED
        : isSprinting
          ? SPRINT_SPEED
          : WALK_SPEED;
    const targetSpeed = baseSpeed * analogScale;

    this.camera.getWorldDirection(_forward);
    _forward.y = 0;
    if (_forward.lengthSq() > 1e-6) _forward.normalize();
    _right.crossVectors(_forward, _up).normalize();

    _vec3A.set(0, 0, 0);
    if (moving) {
      _vec3A.addScaledVector(_forward, moveZ);
      _vec3A.addScaledVector(_right, moveX);
      if (_vec3A.lengthSq() > 1e-6) _vec3A.normalize();
    }

    const targetVx = _vec3A.x * targetSpeed;
    const targetVz = _vec3A.z * targetSpeed;

    const accel = moving ? 13 : 10;
    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, targetVx, accel, delta);
    this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, targetVz, accel, delta);

    const nextX = this.playerPos.x + this.playerVel.x * delta;
    const nextZ = this.playerPos.z + this.playerVel.y * delta;

    if (allowPastGate && nextZ > this.mazeData.exitWorldPos.z - 4.0 && Math.abs(nextX) < 2.4) {
      this.playerPos.x = Math.max(-2.0, Math.min(2.0, nextX));
      this.playerPos.z = Math.min(this.mazeData.exitWorldPos.z + 6.0, nextZ);
    } else {
      const resolved = resolveCircleCollision(
        this.mazeData.grid,
        this.propColliders,
        nextX,
        nextZ,
        PLAYER_RADIUS
      );
      this.playerPos.x = resolved.x;
      this.playerPos.z = resolved.z;
    }

    // Teammate Reviving Proximity Check in Co-op
    if (!this.isDowned && this.multiplayer.getRole() !== 'none') {
      const nearestDowned = this.multiplayer.getNearestDownedTeammate(
        this.playerPos.x,
        this.playerPos.z,
        2.4
      );
      if (nearestDowned) {
        this.interactPrompt = I18N[this.language].prompts.reviveTeammatePrompt;
        if (this.keys.has('KeyE') || this.isHoldingRevive) {
          this.isReviving = true;
          this.reviveProgress += delta / 3.0;
          this.audio.playReviveProgress(this.reviveProgress);
          if (this.reviveProgress >= 1.0) {
            this.audio.playReviveSuccess();
            this.multiplayer.notifyPlayerRevived(nearestDowned.id);
            this.reviveProgress = 0;
            this.isReviving = false;
          }
        } else {
          this.isReviving = false;
          this.reviveProgress = Math.max(0, this.reviveProgress - delta * 1.5);
        }
      } else if (
        !this.interactTarget &&
        !this.interactGenerator &&
        !this.interactDoor &&
        !this.interactGate
      ) {
        this.isReviving = false;
        this.reviveProgress = 0;
      }
    }

    // Smooth crouch or prone camera height
    const targetEye = this.isDowned ? 0.45 : this.crouching ? CROUCH_EYE_HEIGHT : STAND_EYE_HEIGHT;
    this.currentEyeHeight = THREE.MathUtils.damp(this.currentEyeHeight, targetEye, 11, delta);

    // Peek / Lean
    const targetLean = this.isDowned ? 0 : this.getActiveLeanDirection();
    this.leanFactor = THREE.MathUtils.damp(this.leanFactor, targetLean, 10, delta);
    const desiredLeanX = this.playerPos.x + _right.x * (this.leanFactor * 0.44);
    const desiredLeanZ = this.playerPos.z + _right.z * (this.leanFactor * 0.44);
    const safeLeanPos = resolveCircleCollision(
      this.mazeData.grid,
      this.propColliders,
      desiredLeanX,
      desiredLeanZ,
      PLAYER_RADIUS * 0.72
    );

    // Dynamic FOV: sprint + crouch + Shrinking Brain FOV warping + chase dolly-zoom
    const brainAtrophy = Math.max(0, (100 - this.sanity) / 90);
    const chaseWarp = this.chaseProximity * 10.5;
    const dollyWarp =
      brainAtrophy * 6.5 +
      Math.sin(this.totalRuntime * (1.85 + brainAtrophy * 1.4 + this.chaseProximity * 4.5)) *
        (brainAtrophy * 5.2 + this.chaseProximity * 2.4) +
      Math.sin(this.totalRuntime * 5.4) * (brainAtrophy * 2.1) +
      chaseWarp;
    const targetFov = (isSprinting ? 78 : this.crouching ? 68 : 72) + dollyWarp;
    if (Math.abs(this.camera.fov - targetFov) > 0.04) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 8, delta);
      this.camera.updateProjectionMatrix();
    }

    // Handheld Camera Physics + Eel Micro-Tremor + Chase Panic Shake + Flinch
    const speedMag = Math.hypot(this.playerVel.x, this.playerVel.y);
    let camOffsetX = 0;
    let camOffsetY = 0;
    let camRoll = -this.leanFactor * 0.115;

    if (speedMag > 0.4) {
      const bobFreq = isSprinting ? 13.8 : this.crouching ? 6.4 : 8.8;
      this.bobPhase += delta * bobFreq;
      const stepSin = Math.sin(this.bobPhase);

      if (this.prevStepSin >= 0 && stepSin < 0) {
        this.audio.playFootstep(isSprinting, this.crouching);
      }
      this.prevStepSin = stepSin;

      const ampY = isSprinting ? 0.072 : this.crouching ? 0.02 : 0.038;
      const ampX = isSprinting ? 0.048 : this.crouching ? 0.015 : 0.028;

      camOffsetX = Math.sin(this.bobPhase * 0.5) * ampX;
      camOffsetY = Math.sin(this.bobPhase) * ampY;
      camRoll += Math.sin(this.bobPhase * 0.5) * (isSprinting ? 0.026 : 0.01);

      if (isSprinting) {
        camOffsetX +=
          Math.sin(this.totalRuntime * 27.3) * Math.cos(this.totalRuntime * 19.1) * 0.016;
        camOffsetY += Math.cos(this.totalRuntime * 31.7) * 0.018;
        camRoll += Math.sin(this.totalRuntime * 23.4) * 0.012;
      }
    } else {
      const breathMult = this.exhausted ? 2.1 : 1.0;
      camOffsetX = Math.cos(this.totalRuntime * 0.82) * 0.006 * breathMult;
      camOffsetY = Math.sin(this.totalRuntime * 1.55) * 0.011 * breathMult;
      camRoll += Math.sin(this.totalRuntime * 0.95) * 0.0045 * breathMult;
    }

    // Leviathan Eel Ground Tremor + Active Chase Panic Shake
    const panicShake = Math.max(this.eelTremorIntensity, this.chaseProximity * 0.85);
    if (panicShake > 0.01) {
      camOffsetX += Math.sin(this.totalRuntime * 43.0) * 0.024 * panicShake;
      camOffsetY += Math.cos(this.totalRuntime * 51.0) * 0.022 * panicShake;
      camRoll += Math.sin(this.totalRuntime * 37.0) * 0.014 * panicShake;
    }

    if (this.cameraFlinchTimer > 0) {
      this.cameraFlinchTimer = Math.max(0, this.cameraFlinchTimer - delta);
      const flinchNorm = this.cameraFlinchTimer / 0.25;
      camOffsetY += Math.sin(flinchNorm * Math.PI) * 0.045;
      camRoll += this.cameraFlinchRoll * flinchNorm;
    }

    if (this.cameraInteractDip > 0.001) {
      this.cameraInteractDip = THREE.MathUtils.damp(this.cameraInteractDip, 0, 14, delta);
      camOffsetY -= this.cameraInteractDip * 0.16;
      camRoll += this.cameraInteractDip * 0.06;
    }

    this.camera.position.set(
      safeLeanPos.x + _right.x * camOffsetX,
      this.currentEyeHeight + camOffsetY,
      safeLeanPos.z + _right.z * camOffsetX
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.z = camRoll;

    const inAmbulanceBay = this.ambulanceHideZones.some(
      (z) =>
        this.playerPos.x >= z.minX &&
        this.playerPos.x <= z.maxX &&
        this.playerPos.z >= z.minZ &&
        this.playerPos.z <= z.maxZ
    );
    this.hidingInCover =
      this.crouching &&
      !this.flashlightOn &&
      speedMag < 0.45 &&
      (inAmbulanceBay || isNearCoverProp(this.propColliders, this.playerPos.x, this.playerPos.z));

    if (this.hasFlashlight && this.flashlightOn) {
      const drainRate = this.difficulty === 'nightmare' ? 1.25 : 0.95;
      this.battery = Math.max(0, this.battery - drainRate * delta);
      if (this.battery <= 0.1) {
        this.flashlightOn = false;
        this.audio.playFlashlightClick(false);
        const tPrompts = I18N[this.language].prompts;
        this.setPrompt(
          this.batteriesCount > 0 ? tPrompts.batteryEmptyReload : tPrompts.batteryDepleted,
          2.4
        );
      }
    }

    return { sprinting: isSprinting, moving: speedMag > 0.4, speedMag };
  }

  private updateFirstPersonHands(delta: number, speedMag: number, sprinting: boolean): void {
    // Spring-damped weapon sway driven by look yaw/pitch deltas
    let dYaw = this.camera.rotation.y - this.prevCamYaw;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    const dPitch = this.camera.rotation.x - this.prevCamPitch;
    this.prevCamYaw = this.camera.rotation.y;
    this.prevCamPitch = this.camera.rotation.x;

    this.lookSwayX = THREE.MathUtils.clamp(this.lookSwayX + dYaw * 0.42, -1.2, 1.2);
    this.lookSwayY = THREE.MathUtils.clamp(this.lookSwayY - dPitch * 0.42, -1.2, 1.2);
    this.lookSwayX = THREE.MathUtils.damp(this.lookSwayX, 0, 10, delta);
    this.lookSwayY = THREE.MathUtils.damp(this.lookSwayY, 0, 10, delta);

    if (this.fpInteractTimer > 0) {
      this.fpInteractTimer = Math.max(0, this.fpInteractTimer - delta);
    }
    const interactProgress =
      this.fpInteractTimer > 0 && this.fpInteractDuration > 0
        ? 1 - this.fpInteractTimer / this.fpInteractDuration
        : 0;

    let desiredHeld: FirstPersonHeldKind = 'none';
    if (this.hasFlashlight) desiredHeld = 'flashlight';
    else if (this.flaresCount > 0) desiredHeld = 'flare';
    else if (this.throwablesQueue.length > 0) desiredHeld = this.throwablesQueue[0];

    if (this.fpInteractTimer > 0) {
      if (this.fpInteractKind === 'sedative') desiredHeld = 'sedative';
      else if (this.fpInteractKind === 'throw' && desiredHeld === 'none') desiredHeld = 'bottle';
    }

    if (desiredHeld !== this.fpHeldKind) {
      this.fpEquipAmount = THREE.MathUtils.damp(this.fpEquipAmount, 0, 18, delta);
      if (this.fpEquipAmount < 0.08) {
        this.fpHeldKind = desiredHeld;
      }
    } else {
      this.fpEquipAmount = THREE.MathUtils.damp(this.fpEquipAmount, desiredHeld === 'none' ? 0 : 1, 14, delta);
    }

    const hideForOverlay =
      this.inventoryOpen ||
      this.mapOpenAmount > 0.22 ||
      (this.phase !== 'playing' && this.phase !== 'escaping');

    animateFirstPersonHandsRig(
      this.firstPersonHandsRig,
      this.fpHeldKind,
      this.hasFlashlight && this.flashlightOn,
      this.totalRuntime,
      speedMag,
      sprinting,
      this.crouching,
      this.lookSwayX,
      this.lookSwayY,
      this.fpEquipAmount,
      interactProgress,
      this.fpInteractKind,
      hideForOverlay
    );
  }

  private updateFlashlight(delta: number, playerSprinting: boolean): void {
    this.camera.getWorldDirection(_forward);
    _right.crossVectors(_forward, _up).normalize();

    const swayX = Math.cos(this.bobPhase * 0.5) * 0.024;
    const swayY = Math.sin(this.bobPhase) * 0.018;
    const sprintDrop = playerSprinting ? -0.05 : 0;

    _vec3A
      .copy(this.camera.position)
      .addScaledVector(_right, 0.21 + swayX)
      .addScaledVector(_forward, 0.18);
    _vec3A.y -= 0.16 - swayY - sprintDrop;

    this.flashlightHandPos.lerp(_vec3A, 1 - Math.exp(-13 * delta));
    this.flashlight.position.copy(this.flashlightHandPos);

    const aimLag = playerSprinting ? 6.2 : 8.4;
    this.flashlightAimDir.lerp(_forward, 1 - Math.exp(-aimLag * delta)).normalize();

    _vec3B.copy(this.flashlight.position).addScaledVector(this.flashlightAimDir, 12);
    this.flashlightTarget.position.copy(_vec3B);

    let activeIntensity = 0;
    if (this.hasFlashlight && this.flashlightOn) {
      let sputter = 1.0;
      if (this.battery < 18) {
        sputter = Math.sin(this.totalRuntime * 34) > 0.65 ? 0.25 : 1.0;
      }
      if (this.phantomFlickerTimer > 0) {
        sputter *= Math.sin(this.totalRuntime * 78) > 0 ? 0.08 : 1.35;
      }
      if (this.chaseElectromagnetic > 0.15) {
        const emWave = Math.sin(this.totalRuntime * 52) * Math.cos(this.totalRuntime * 31);
        if (emWave > 0.55 - this.chaseElectromagnetic * 0.4) {
          sputter *= 0.14;
        }
      }
      activeIntensity = 2.4 * sputter;
    }
    this.flashlight.intensity = activeIntensity;

    if (activeIntensity > 0.15) {
      this.volumetricBeam.visible = true;
      this.volumetricBeam.position.copy(this.flashlight.position);
      this.volumetricBeam.lookAt(this.flashlightTarget.position);
      this.volumetricMat.uniforms.uOpacity.value = 0.055 * (activeIntensity / 2.4);
    } else {
      this.volumetricBeam.visible = false;
    }
  }

  private spawnBoneSawSparks(wx: number, wy: number, wz: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const idx = this.sparkCursor % this.sparkCount;
      this.sparkCursor++;
      const ix = idx * 3;
      this.sparkPositions[ix] = wx + (Math.random() - 0.5) * 0.08;
      this.sparkPositions[ix + 1] = Math.max(0.05, wy);
      this.sparkPositions[ix + 2] = wz + (Math.random() - 0.5) * 0.08;
      this.sparkVelocities[ix] = (Math.random() - 0.5) * 2.4;
      this.sparkVelocities[ix + 1] = 1.2 + Math.random() * 2.2;
      this.sparkVelocities[ix + 2] = (Math.random() - 0.5) * 2.4;
      this.sparkLifes[idx] = 0.22 + Math.random() * 0.2;
    }
  }

  private updateParticles(delta: number): void {
    // 1. Beam-Lit Dust Motes (with ceiling fall boost when Eel slithers nearby)
    const u = this.dustMat.uniforms;
    u.uFlashPos.value.copy(this.flashlight.position);
    u.uFlashDir.value.copy(this.flashlightAimDir);
    u.uFlashOn.value = Math.min(1, this.flashlight.intensity / 2.4);

    const posAttr = this.dustGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const count = this.dustOffsets.length / 3;
    const t = this.totalRuntime;

    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      this.dustOffsets[ix] += Math.sin(t * 0.4 + i) * 0.04 * delta;
      this.dustOffsets[ix + 1] +=
        (Math.cos(t * 0.35 + i * 1.3) * 0.03 - this.dustDropBoost * 0.65) * delta;
      this.dustOffsets[ix + 2] += Math.cos(t * 0.42 + i * 0.7) * 0.04 * delta;

      if (this.dustOffsets[ix + 1] > 3.2) this.dustOffsets[ix + 1] = 0.25;
      if (this.dustOffsets[ix + 1] < 0.25) this.dustOffsets[ix + 1] = 3.15;

      arr[ix] = this.playerPos.x + this.dustOffsets[ix];
      arr[ix + 1] = this.dustOffsets[ix + 1];
      arr[ix + 2] = this.playerPos.z + this.dustOffsets[ix + 2];
    }
    posAttr.needsUpdate = true;

    // 2. Nurse Bone-Saw Sparks
    const sPosAttr = this.sparkGeo.getAttribute('position') as THREE.BufferAttribute;
    let activeSparks = false;
    for (let i = 0; i < this.sparkCount; i++) {
      if (this.sparkLifes[i] > 0) {
        activeSparks = true;
        this.sparkLifes[i] -= delta;
        const ix = i * 3;
        this.sparkVelocities[ix + 1] -= 9.5 * delta;
        this.sparkPositions[ix] += this.sparkVelocities[ix] * delta;
        this.sparkPositions[ix + 1] = Math.max(
          0.02,
          this.sparkPositions[ix + 1] + this.sparkVelocities[ix + 1] * delta
        );
        this.sparkPositions[ix + 2] += this.sparkVelocities[ix + 2] * delta;
        if (this.sparkLifes[i] <= 0) {
          this.sparkPositions[ix + 1] = -99;
        }
      }
    }
    if (activeSparks) {
      sPosAttr.needsUpdate = true;
    }
  }

  private updateScavengingAndExit(delta: number): void {
    const tPrompts = I18N[this.language].prompts;
    this.camera.getWorldDirection(_forward);
    let bestTarget: WorldItemInstance | null = null;
    let bestScore = Infinity;

    for (let i = 0; i < this.worldItems.length; i++) {
      const item = this.worldItems[i];
      if (item.collected) continue;

      if (item.kind === 'key' || item.kind === 'master_key') {
        item.floatingPart.rotation.y += delta * 0.85;
      }

      _vec3A.set(item.x, item.y + 0.08, item.z).sub(this.camera.position);
      const dist = _vec3A.length();
      if (dist > 2.4) continue;

      _vec3A.normalize();
      const dot = _vec3A.dot(_forward);
      if (dot > 0.84 && dist < bestScore) {
        bestScore = dist;
        bestTarget = item;
      }
    }

    let bestGen: PowerGeneratorRig | null = null;
    let bestGenDist = Infinity;
    for (let i = 0; i < this.generatorRigs.length; i++) {
      const gen = this.generatorRigs[i];
      if (gen.lit) continue;
      _vec3A.set(gen.x, 1.1, gen.z).sub(this.camera.position);
      const dist = _vec3A.length();
      if (dist > 2.65) continue;
      _vec3A.normalize();
      if (_vec3A.dot(_forward) > 0.72 && dist < bestGenDist) {
        bestGenDist = dist;
        bestGen = gen;
      }
    }

    let bestDoor: DoorInstance | null = null;
    let bestDoorDist = Infinity;
    for (let i = 0; i < this.doors.length; i++) {
      const door = this.doors[i];
      _vec3A.set(door.x, 1.35, door.z).sub(this.camera.position);
      const dist = _vec3A.length();
      if (dist > 2.35) continue;
      _vec3A.normalize();
      if (_vec3A.dot(_forward) > 0.72 && dist < bestDoorDist) {
        bestDoorDist = dist;
        bestDoor = door;
      }
    }

    const exitDist = Math.hypot(
      this.mazeData.exitWorldPos.x - this.playerPos.x,
      this.mazeData.exitWorldPos.z - this.playerPos.z
    );
    _vec3A
      .set(this.mazeData.exitWorldPos.x, 1.4, this.mazeData.exitWorldPos.z)
      .sub(this.camera.position)
      .normalize();
    const lookingAtGate = exitDist < 3.6 && _vec3A.dot(_forward) > 0.62;

    this.interactTarget = null;
    this.interactGenerator = null;
    this.interactDoor = null;
    this.interactGate = false;

    if (bestTarget) {
      this.interactTarget = bestTarget;
      this.interactPrompt = tPrompts.interactLabels[bestTarget.kind];
    } else if (bestGen) {
      this.interactGenerator = bestGen;
      this.interactPrompt = tPrompts.activateGeneratorPrompt(bestGen.index);
    } else if (bestDoor) {
      this.interactDoor = bestDoor;
      this.interactPrompt = bestDoor.isOpen ? tPrompts.closeDoorPrompt : tPrompts.openDoorPrompt;
    } else if (lookingAtGate) {
      this.interactGate = true;
      this.interactPrompt = this.exitUnlocked
        ? tPrompts.openMainGatePrompt
        : tPrompts.elevatorLocked(TOTAL_GENERATORS - this.keysCollected, this.hasMasterKey);
    } else {
      this.interactPrompt = null;
    }

    // Update Thrown Projectiles (Bottles, Erasers & Red Flares)
    for (let i = this.thrownProjectiles.length - 1; i >= 0; i--) {
      const proj = this.thrownProjectiles[i];
      proj.vel.y -= 16.5 * delta;
      proj.pos.addScaledVector(proj.vel, delta);
      proj.mesh.position.copy(proj.pos);
      proj.mesh.rotation.x += delta * 11;
      proj.mesh.rotation.z += delta * 8;

      const resolved = resolveCircleCollision(
        this.mazeData.grid,
        [],
        proj.pos.x,
        proj.pos.z,
        0.16
      );
      const hitWall =
        Math.abs(resolved.x - proj.pos.x) > 0.01 ||
        Math.abs(resolved.z - proj.pos.z) > 0.01;

      if (proj.pos.y <= 0.14 || hitWall) {
        const ix = resolved.x;
        const iz = resolved.z;

        if (proj.kind === 'flare') {
          this.spawnLitFlare(ix, iz);
        } else {
          this.audio.playDistractionImpact(ix, 0.2, iz, proj.kind);
          this.spawnBoneSawSparks(ix, 0.18, iz, proj.kind === 'bottle' ? 14 : 6);
          this.alertEelToSound(ix, iz, 28);
          this.alertNurseToSound(ix, iz, 32, true);
        }

        this.mazeGroup.remove(proj.mesh);
        this.thrownProjectiles.splice(i, 1);
      }
    }

    // Update Active Lit Red Flares (Crimson Light + Sparks + Monster Repulsion)
    for (let i = this.activeLitFlares.length - 1; i >= 0; i--) {
      const flare = this.activeLitFlares[i];
      flare.timer -= delta;
      flare.light.intensity =
        (4.6 + Math.sin(this.totalRuntime * 42 + i * 3.1) * 1.15) *
        Math.min(1, flare.timer * 1.2);
      flare.sparkTimer -= delta;
      if (flare.sparkTimer <= 0) {
        flare.sparkTimer = 0.09;
        this.spawnBoneSawSparks(flare.x, 0.1, flare.z, 2);
      }

      const dEel = Math.hypot(this.eelPos.x - flare.x, this.eelPos.z - flare.z);
      if (dEel < 11.5) {
        if (this.eelFleeTimer <= 0) {
          this.setPrompt(tPrompts.flareRepelled, 2.8);
        }
        this.eelFleeTimer = 6.0;
        this.eelState = 'patrol';
        this.eelAggroFreezeTimer = 0;
        this.eelBurstTimer = 0;
      }

      const dShark = Math.hypot(this.sharkPos.x - flare.x, this.sharkPos.z - flare.z);
      if (dShark < 11.5) {
        if (this.sharkFleeTimer <= 0) {
          this.setPrompt(tPrompts.flareRepelled, 2.8);
        }
        this.sharkFleeTimer = 6.0;
        this.sharkState = 'submerged';
      }

      if (flare.timer <= 0) {
        this.mazeGroup.remove(flare.mesh);
        flare.mesh.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
        this.activeLitFlares.splice(i, 1);
      }
    }

    // Animate Flooded Culvert Water Ripples
    this.textures.culvertWaterNormal.offset.x = (this.totalRuntime * 0.03) % 1;
    this.textures.culvertWaterNormal.offset.y = (this.totalRuntime * 0.022) % 1;

    // Check South Main Gate Direct Walk-Up Escape Sequence
    if (exitDist < 2.3) {
      if (this.exitUnlocked) {
        this.beginEscapeSequence();
      } else {
        this.setPrompt(
          tPrompts.elevatorLocked(TOTAL_GENERATORS - this.keysCollected, this.hasMasterKey),
          1.8
        );
      }
    }
  }

  private updateGeneratorsAndDoors(delta: number): void {
    // 1. Smoothly throw Power Generator Levers
    for (let i = 0; i < this.generatorRigs.length; i++) {
      const gen = this.generatorRigs[i];
      const targetLever = gen.lit ? -0.65 : 0.75;
      gen.leverAngle = THREE.MathUtils.damp(gen.leverAngle, targetLever, 14, delta);
      gen.leverPivot.rotation.x = gen.leverAngle;
    }

    // 2. Smoothly swing Hospital Ward Doors + update collision & LOS + monster door-bashing
    const eelChasing = this.eelState === 'chase' && this.eelFleeTimer <= 0;
    const nurseChasing = this.nurseState === 'chase';

    for (let i = 0; i < this.doors.length; i++) {
      const door = this.doors[i];
      if (door.bashDelay > 0) {
        door.bashDelay = Math.max(0, door.bashDelay - delta);
      }

      // Chasing Nurse or Eel violently bashes closed doors open!
      if (!door.isOpen) {
        const dNurse = nurseChasing ? Math.hypot(this.nursePos.x - door.x, this.nursePos.z - door.z) : 99;
        const dEel = eelChasing ? Math.hypot(this.eelPos.x - door.x, this.eelPos.z - door.z) : 99;
        if (dNurse < 1.65 || dEel < 1.75) {
          door.isOpen = true;
          door.targetAngle = 1.62;
          door.bashDelay = 0.38;
          if (dNurse < 1.65) {
            this.nurseAggroFreezeTimer = Math.max(this.nurseAggroFreezeTimer, 0.35);
          }
          if (dEel < 1.75) {
            this.eelAggroFreezeTimer = Math.max(this.eelAggroFreezeTimer, 0.35);
          }
          this.audio.playDoorBash(door.x, 1.35, door.z);
          this.spawnBoneSawSparks(door.x, 1.25, door.z, 10);
          if (Math.hypot(this.playerPos.x - door.x, this.playerPos.z - door.z) < 12) {
            this.triggerCameraFlinch(Math.random() > 0.5 ? 1 : -1);
          }
        }
      }

      door.currentAngle = THREE.MathUtils.damp(door.currentAngle, door.targetAngle, 10, delta);
      door.doorPivot.rotation.y = door.currentAngle;

      const col = door.doorCollider;
      if (Math.abs(door.currentAngle) > 0.78) {
        col.minX = door.x - 0.05;
        col.maxX = door.x - 0.04;
        col.minZ = door.z - 0.05;
        col.maxZ = door.z - 0.04;
        col.height = 0;
        col.blocksSight = false;
      } else {
        if (door.orientation === 'ns') {
          col.minX = door.x - 0.9;
          col.maxX = door.x + 0.9;
          col.minZ = door.z - 0.11;
          col.maxZ = door.z + 0.11;
        } else {
          col.minX = door.x - 0.11;
          col.maxX = door.x + 0.11;
          col.minZ = door.z - 0.9;
          col.maxZ = door.z + 0.9;
        }
        col.height = 2.68;
        col.blocksSight = Math.abs(door.currentAngle) <= 0.35;
      }
    }
  }

  private alertEelToSound(x: number, z: number, range: number): void {
    const d = Math.hypot(x - this.eelPos.x, z - this.eelPos.z);
    if (d <= range && this.eelState !== 'chase') {
      this.eelState = 'investigate';
      this.eelTarget = { x, z };
      this.eelInvestigateTimer = 6.5;
      this.eelPathTimer = 0;
    }
  }

  private alertNurseToSound(
    x: number,
    z: number,
    range: number,
    triggerHeadSnap: boolean
  ): void {
    const d = Math.hypot(x - this.nursePos.x, z - this.nursePos.z);
    if (d <= range) {
      if (this.nurseState !== 'chase') {
        this.nurseState = 'investigate';
        this.nurseTarget = { x, z };
        this.nurseInvestigateTimer = 7.2;
        this.nursePathTimer = 0;
      }
      if (triggerHeadSnap && this.nurseHeadSnapTimer <= 0) {
        // Snap head 180° toward sound!
        const angleToNoise = Math.atan2(x - this.nursePos.x, z - this.nursePos.z);
        let rel = angleToNoise - this.nurseYaw;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        this.nurseHeadSnapOffset = Math.abs(rel) > Math.PI * 0.45 ? Math.PI : rel;
        this.nurseHeadSnapTimer = 1.15;
        this.audio.playNurseSnap(this.nursePos.x, 1.85, this.nursePos.z);
      }
    }
  }

  private triggerCameraFlinch(rollDir = 1): void {
    this.cameraFlinchTimer = 0.25;
    this.cameraFlinchRoll = rollDir * 0.095;
  }

  private knockNearbyObstacles(x: number, z: number, radius: number, impulse: number): void {
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      const dx = obs.x - x;
      const dz = obs.z - z;
      const d = Math.hypot(dx, dz);
      if (d < radius && d > 0.01) {
        const nx = dx / d;
        const nz = dz / d;
        const justKnocked = !obs.knocked;
        obs.knocked = true;
        obs.vx += nx * impulse;
        obs.vz += nz * impulse;
        obs.vRot += (Math.random() > 0.5 ? 1 : -1) * (3.5 + Math.random() * 3.0);
        if (justKnocked) {
          this.audio.playPropImpact(obs.x, 0.4, obs.z, obs.kind !== 'chair');
        }
      }
    }
  }

  private updateDynamicObstacles(delta: number): void {
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      const speedSq = obs.vx * obs.vx + obs.vz * obs.vz;
      if (speedSq < 0.0005 && Math.abs(obs.vRot) < 0.005 && !obs.knocked) continue;

      if (speedSq > 0.0005 || Math.abs(obs.vRot) > 0.005) {
        const nextX = obs.x + obs.vx * delta;
        const nextZ = obs.z + obs.vz * delta;
        const resolved = resolveCircleCollision(this.mazeData.grid, [], nextX, nextZ, 0.42);
        obs.x = resolved.x;
        obs.z = resolved.z;
        obs.rotY += obs.vRot * delta;
        obs.vx = THREE.MathUtils.damp(obs.vx, 0, 5.2, delta);
        obs.vz = THREE.MathUtils.damp(obs.vz, 0, 5.2, delta);
        obs.vRot = THREE.MathUtils.damp(obs.vRot, 0, 4.8, delta);

        if (obs.colliderIdx >= 0 && this.propColliders[obs.colliderIdx]) {
          const col = this.propColliders[obs.colliderIdx];
          const halfW = (col.maxX - col.minX) * 0.5;
          const halfD = (col.maxZ - col.minZ) * 0.5;
          col.minX = obs.x - halfW;
          col.maxX = obs.x + halfW;
          col.minZ = obs.z - halfD;
          col.maxZ = obs.z + halfD;
        }
      }

      if (obs.knocked && obs.kind === 'iv_stand') {
        obs.tiltX = THREE.MathUtils.damp(obs.tiltX, Math.PI * 0.46, 7.5, delta);
      } else if (obs.knocked && obs.kind === 'chair') {
        obs.tiltZ = THREE.MathUtils.damp(obs.tiltZ, 1.25, 7.5, delta);
      }

      obs.group.position.set(obs.x, 0, obs.z);
      obs.group.rotation.set(obs.tiltX, obs.rotY, obs.tiltZ);
    }
  }

  private pickFlankingPointNear(px: number, pz: number): WorldPoint {
    const base = worldToGrid(px, pz);
    const offsets: [number, number][] = [
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
      [1, 1],
      [-1, -1],
    ];
    for (let k = 0; k < offsets.length; k++) {
      const idx = Math.floor(Math.random() * offsets.length);
      const gx = base.gx + offsets[idx][0];
      const gz = base.gz + offsets[idx][1];
      if (
        gx > 0 &&
        gx < this.mazeData.size - 1 &&
        gz > 0 &&
        gz < this.mazeData.size - 1 &&
        this.mazeData.grid[gz][gx] === 0
      ) {
        return gridToWorld(gx, gz);
      }
    }
    return { x: px, z: pz };
  }

  private updateLeviathanEelAI(delta: number, playerMoving: boolean): number {
    const ex = this.eelPos.x;
    const ez = this.eelPos.z;
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const dist = Math.hypot(px - ex, pz - ez);

    if (this.eelFleeTimer > 0) {
      this.eelFleeTimer = Math.max(0, this.eelFleeTimer - delta);
    }
    if (this.eelAggroFreezeTimer > 0) {
      this.eelAggroFreezeTimer = Math.max(0, this.eelAggroFreezeTimer - delta);
    }
    if (this.eelBurstTimer > 0) {
      this.eelBurstTimer = Math.max(0, this.eelBurstTimer - delta);
    }

    const isFleeing = this.eelFleeTimer > 0;

    const los =
      !isFleeing &&
      dist < 24 &&
      hasLineOfSight(
        this.mazeData.grid,
        this.propColliders,
        ex,
        ez,
        px,
        pz,
        this.crouching,
        this.mazeData.fenceMask
      );

    // Check if player's flashlight hits the Eel
    _vec3A
      .set(ex - this.flashlight.position.x, 1.1 - this.flashlight.position.y, ez - this.flashlight.position.z)
      .normalize();
    const litByFlashlight =
      this.hasFlashlight &&
      this.flashlightOn &&
      los &&
      dist < 21 &&
      _vec3A.dot(this.flashlightAimDir) > 0.91;

    const nightmare = this.difficulty === 'nightmare';
    let sightRange = (this.flashlightOn ? 20 : 12) * (nightmare ? 1.25 : 1.0);
    if (this.crouching && !this.flashlightOn) {
      sightRange = (!playerMoving ? 4.8 : 7.5) * (nightmare ? 1.2 : 1.0);
    }

    if (isFleeing) {
      this.eelState = 'patrol';
      const refFlare = this.activeLitFlares[0];
      const fx = refFlare ? refFlare.x : px;
      const fz = refFlare ? refFlare.z : pz;
      const dF = Math.hypot(ex - fx, ez - fz) || 1;
      this.eelTarget = {
        x: Math.max(-140, Math.min(140, ex + ((ex - fx) / dF) * 28)),
        z: Math.max(-140, Math.min(140, ez + ((ez - fz) / dF) * 28)),
      };
    } else if (!this.hidingInCover && ((los && dist < sightRange) || litByFlashlight)) {
      if (this.eelState !== 'chase') {
        this.audio.playAggroSting('eel');
        this.audio.playEelVocal(ex, 1.5, ez, 0.95);
        this.eelAggroFreezeTimer = 0.4;
        this.eelBurstCooldown = 3.2;
        this.sanity = Math.max(10, this.sanity - 4);
        this.triggerCameraFlinch(1);
      }
      this.eelState = 'chase';
      this.eelTarget = { x: px, z: pz };
      this.eelChaseMemoryTimer =
        (this.crouching && !this.flashlightOn ? 2.4 : 6.0) + (nightmare ? 1.8 : 0);
      this.eelPeekTimer = 0;
    } else if (this.eelState === 'chase') {
      const decayMult = this.crouching && !this.flashlightOn && !playerMoving ? 2.6 : 1.0;
      this.eelChaseMemoryTimer -= delta * decayMult;
      if (this.eelChaseMemoryTimer <= 0 || this.hidingInCover) {
        this.eelState = 'investigate';
        this.eelInvestigateTimer = 5.5;
        this.eelTarget = this.pickFlankingPointNear(px, pz);
      } else if (los) {
        this.eelTarget = { x: px, z: pz };
      }
    } else if (this.eelState === 'investigate') {
      this.eelInvestigateTimer -= delta;
      if (
        this.eelInvestigateTimer <= 0 ||
        Math.hypot(this.eelTarget.x - ex, this.eelTarget.z - ez) < 1.3
      ) {
        this.eelState = 'patrol';
        this.eelTarget =
          this.curfewActive && !this.hidingInCover
            ? this.pickFlankingPointNear(px, pz)
            : this.pickRandomHallwayCell();
      }
    } else {
      // Hallway & Courtyard Patrol + Curfew Sweeps + Periodic Peeking
      if (this.curfewActive && !this.hidingInCover) {
        this.eelPeekTimer = 0;
        if (Math.hypot(this.eelTarget.x - px, this.eelTarget.z - pz) > 22) {
          this.eelTarget = this.pickFlankingPointNear(px, pz);
        }
      } else if (this.eelPeekTimer > 0) {
        this.eelPeekTimer -= delta;
      } else {
        this.eelPeekCooldown -= delta;
        if (this.eelPeekCooldown <= 0 && dist > 6 && dist < 20) {
          this.eelPeekTimer = 2.4;
          this.eelPeekCooldown = 12 + Math.random() * 8;
        }
        const dt = Math.hypot(this.eelTarget.x - ex, this.eelTarget.z - ez);
        if (dt < 1.5) {
          this.eelTarget = this.pickRandomHallwayCell();
        }
      }
    }

    // Periodic Chase Burst Lunge
    if (!isFleeing && this.eelState === 'chase' && this.eelAggroFreezeTimer <= 0) {
      this.eelBurstCooldown -= delta;
      if (this.eelBurstCooldown <= 0 && dist > 2.2) {
        this.eelBurstTimer = 1.2;
        this.eelBurstCooldown = nightmare ? 3.8 : 5.0;
        const burstOccluded = !hasLineOfSight(
          this.mazeData.grid,
          this.propColliders,
          ex,
          ez,
          px,
          pz,
          false,
          this.mazeData.fenceMask
        );
        this.audio.playMonsterBurstLunge('eel', ex, 1.3, ez, burstOccluded);
      }
    }

    this.eelPathTimer -= delta;
    if (this.eelPathTimer <= 0) {
      this.eelPathTimer = this.eelState === 'chase' || isFleeing ? 0.2 : 0.6;
      this.eelNextStep = getNextPathTarget(
        this.mazeData.grid,
        ex,
        ez,
        this.eelTarget.x,
        this.eelTarget.z
      );
    }

    const isPeeking = !isFleeing && this.eelPeekTimer > 0 && this.eelState === 'patrol';
    const isAggroFreezing = !isFleeing && this.eelAggroFreezeTimer > 0;
    const isBursting = !isFleeing && this.eelBurstTimer > 0 && this.eelState === 'chase';
    const speedMult = nightmare ? 1.18 : 1.0;

    let moveSpeed = isFleeing
      ? 5.8
      : (this.eelState === 'chase'
          ? isBursting
            ? 6.45
            : 4.85
          : this.eelState === 'investigate'
            ? 3.4
            : this.curfewActive
              ? 3.15
              : 2.35) * speedMult;
    if (isPeeking || isAggroFreezing) {
      moveSpeed = 0;
    }

    if (moveSpeed > 0.05) {
      const toX = this.eelNextStep.x - ex;
      const toZ = this.eelNextStep.z - ez;
      const toLen = Math.hypot(toX, toZ);
      if (toLen > 0.05) {
        const stepX = ex + (toX / toLen) * moveSpeed * delta;
        const stepZ = ez + (toZ / toLen) * moveSpeed * delta;
        const resolved = resolveCircleCollision(
          this.mazeData.grid,
          this.propColliders,
          stepX,
          stepZ,
          EEL_RADIUS
        );
        this.eelPos.x = resolved.x;
        this.eelPos.z = resolved.z;

        const targetYaw = Math.atan2(toX, toZ);
        let diff = targetYaw - this.eelYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.eelYaw += diff * Math.min(1, delta * 8.0);
      }
      if (this.eelState === 'chase') {
        this.knockNearbyObstacles(this.eelPos.x, this.eelPos.z, 1.55, isBursting ? 6.8 : 4.5);
      }
    }

    this.eelRig.root.position.set(this.eelPos.x, 0, this.eelPos.z);
    this.eelRig.root.rotation.y = this.eelYaw;
    const stepSin = animateLeviathanEel(
      this.eelRig,
      this.totalRuntime,
      moveSpeed,
      this.eelState,
      litByFlashlight,
      isPeeking,
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      isBursting,
      isAggroFreezing
    );

    const eelAudioOccluded =
      !los &&
      !hasLineOfSight(
        this.mazeData.grid,
        this.propColliders,
        this.eelPos.x,
        this.eelPos.z,
        px,
        pz,
        false,
        this.mazeData.fenceMask
      );

    if (!isPeeking && this.prevEelStepSin >= 0 && stepSin < 0) {
      this.audio.playEelSlither(this.eelPos.x, 0.5, this.eelPos.z, dist, eelAudioOccluded);
    }
    this.prevEelStepSin = stepSin;

    this.eelVocalCooldown -= delta;
    if (dist < 18 && this.eelVocalCooldown <= 0) {
      this.audio.playEelVocal(
        this.eelPos.x,
        1.4,
        this.eelPos.z,
        this.eelState === 'chase' ? 0.9 : 0.45,
        eelAudioOccluded
      );
      this.eelVocalCooldown = this.eelState === 'chase' ? 2.6 : 6.0;
    }

    // Camera micro-tremor & falling ceiling dust when Leviathan Eel is near
    const nearEel = Math.max(0, 1 - dist / 15);
    this.eelTremorIntensity = isPeeking ? 0 : nearEel * (this.eelState === 'chase' ? 1.0 : 0.55);
    this.dustDropBoost = this.eelTremorIntensity;

    if (!isFleeing && dist < 1.32 && this.phase === 'playing') {
      this.triggerJumpscare('eel');
    }

    return dist;
  }

  private updateTwistedNurseAI(
    delta: number,
    playerSprinting: boolean,
    playerMoving: boolean
  ): number {
    const nx = this.nursePos.x;
    const nz = this.nursePos.z;
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const dist = Math.hypot(px - nx, pz - nz);

    if (this.nurseAggroFreezeTimer > 0) {
      this.nurseAggroFreezeTimer = Math.max(0, this.nurseAggroFreezeTimer - delta);
    }
    if (this.nurseBurstTimer > 0) {
      this.nurseBurstTimer = Math.max(0, this.nurseBurstTimer - delta);
    }

    if (this.nurseHeadSnapTimer > 0) {
      this.nurseHeadSnapTimer -= delta;
      if (this.nurseHeadSnapTimer <= 0) {
        this.nurseHeadSnapOffset = 0;
      }
    }

    const los =
      dist < 22 &&
      hasLineOfSight(
        this.mazeData.grid,
        this.propColliders,
        nx,
        nz,
        px,
        pz,
        this.crouching,
        this.mazeData.fenceMask
      );

    const nightmare = this.difficulty === 'nightmare';
    let sightRange = (this.flashlightOn ? 19 : 11) * (nightmare ? 1.25 : 1.0);
    if (this.crouching && !this.flashlightOn) {
      sightRange = (!playerMoving ? 4.4 : 7.0) * (nightmare ? 1.2 : 1.0);
    }

    // Nurse has hyper-sensitive hearing to sprinting & footsteps!
    const hearingRange =
      (playerSprinting ? 22 : this.crouching ? 2.2 : 6.5) * (nightmare ? 1.25 : 1.0);

    if (!this.hidingInCover && los && dist < sightRange) {
      if (this.nurseState !== 'chase') {
        this.audio.playAggroSting('nurse');
        this.nurseAggroFreezeTimer = 0.4;
        this.nurseBurstCooldown = 3.0;
        this.sanity = Math.max(10, this.sanity - 4);
        this.triggerCameraFlinch(-1);
      }
      this.nurseState = 'chase';
      this.nurseTarget = { x: px, z: pz };
      this.nurseChaseMemoryTimer =
        (this.crouching && !this.flashlightOn ? 2.2 : 5.5) + (nightmare ? 1.6 : 0);
    } else if (this.nurseState === 'chase') {
      const decayMult = this.crouching && !this.flashlightOn && !playerMoving ? 2.8 : 1.0;
      this.nurseChaseMemoryTimer -= delta * decayMult;
      if (this.nurseChaseMemoryTimer <= 0 || this.hidingInCover) {
        this.nurseState = 'investigate';
        this.nurseInvestigateTimer = 5.5;
        this.nurseTarget = this.pickFlankingPointNear(px, pz);
      } else if (los) {
        this.nurseTarget = { x: px, z: pz };
      }
    } else if (dist < hearingRange && (playerSprinting || playerMoving)) {
      this.alertNurseToSound(px, pz, hearingRange, playerSprinting);
    } else if (this.nurseState === 'investigate') {
      this.nurseInvestigateTimer -= delta;
      if (
        this.nurseInvestigateTimer <= 0 ||
        Math.hypot(this.nurseTarget.x - nx, this.nurseTarget.z - nz) < 1.1
      ) {
        this.nurseState = 'patrol';
        this.nurseTarget =
          this.curfewActive && !this.hidingInCover
            ? this.pickFlankingPointNear(px, pz)
            : this.pickRandomOpenCell();
      }
    } else {
      if (this.curfewActive && !this.hidingInCover && Math.hypot(this.nurseTarget.x - px, this.nurseTarget.z - pz) > 20) {
        this.nurseTarget = this.pickFlankingPointNear(px, pz);
      } else if (Math.hypot(this.nurseTarget.x - nx, this.nurseTarget.z - nz) < 1.3) {
        this.nurseTarget = this.pickRandomOpenCell();
      }
    }

    if (this.nurseState === 'chase' && this.nurseAggroFreezeTimer <= 0) {
      this.nurseBurstCooldown -= delta;
      if (this.nurseBurstCooldown <= 0 && dist > 2.0) {
        this.nurseBurstTimer = 1.2;
        this.nurseBurstCooldown = nightmare ? 3.5 : 4.6;
        const burstOccluded = !hasLineOfSight(
          this.mazeData.grid,
          this.propColliders,
          nx,
          nz,
          px,
          pz,
          false,
          this.mazeData.fenceMask
        );
        this.audio.playMonsterBurstLunge('nurse', nx, 1.5, nz, burstOccluded);
      }
    }

    this.nursePathTimer -= delta;
    if (this.nursePathTimer <= 0) {
      this.nursePathTimer = this.nurseState === 'chase' ? 0.2 : 0.55;
      this.nurseNextStep = getNextPathTarget(
        this.mazeData.grid,
        nx,
        nz,
        this.nurseTarget.x,
        this.nurseTarget.z
      );
    }

    const isAggroFreezing = this.nurseAggroFreezeTimer > 0;
    const isBursting = this.nurseBurstTimer > 0 && this.nurseState === 'chase';
    const speedMult = nightmare ? 1.18 : 1.0;
    let moveSpeed =
      (this.nurseState === 'chase'
        ? isBursting
          ? 6.15
          : 4.55
        : this.nurseState === 'investigate'
          ? 3.45
          : this.curfewActive
            ? 2.85
            : 2.05) * speedMult;
    if (isAggroFreezing) {
      moveSpeed = 0;
    }

    if (moveSpeed > 0.05) {
      const toX = this.nurseNextStep.x - nx;
      const toZ = this.nurseNextStep.z - nz;
      const toLen = Math.hypot(toX, toZ);
      if (toLen > 0.05) {
        const stepX = nx + (toX / toLen) * moveSpeed * delta;
        const stepZ = nz + (toZ / toLen) * moveSpeed * delta;
        const resolved = resolveCircleCollision(
          this.mazeData.grid,
          this.propColliders,
          stepX,
          stepZ,
          NURSE_RADIUS
        );
        this.nursePos.x = resolved.x;
        this.nursePos.z = resolved.z;

        const targetYaw = Math.atan2(toX, toZ);
        let diff = targetYaw - this.nurseYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.nurseYaw += diff * Math.min(1, delta * 9);
      }
      if (this.nurseState === 'chase') {
        this.knockNearbyObstacles(this.nursePos.x, this.nursePos.z, 1.4, isBursting ? 6.2 : 4.0);
      }
    }

    this.nurseRig.root.position.set(this.nursePos.x, 0, this.nursePos.z);
    this.nurseRig.root.rotation.y = this.nurseYaw;
    const stepSin = animateTwistedNurse(
      this.nurseRig,
      this.totalRuntime,
      moveSpeed,
      this.nurseState,
      this.nurseHeadSnapOffset,
      delta,
      isBursting,
      isAggroFreezing
    );

    if (this.prevNurseStepSin >= 0 && stepSin < 0) {
      const nurseOccluded =
        !los &&
        !hasLineOfSight(
          this.mazeData.grid,
          this.propColliders,
          this.nursePos.x,
          this.nursePos.z,
          px,
          pz,
          false,
          this.mazeData.fenceMask
        );
      this.audio.playNurseScrape(this.nursePos.x, 0.15, this.nursePos.z, dist, nurseOccluded);
    }
    this.prevNurseStepSin = stepSin;

    // Emit Bone-Saw Floor Sparks while Nurse drags saw
    this.nurseSparkTimer -= delta;
    if (dist < 22 && this.nurseSparkTimer <= 0) {
      this.nurseRig.sawTipMarker.getWorldPosition(_vec3C);
      if (_vec3C.y < 0.45 && (this.nurseState === 'chase' || Math.random() < 0.45)) {
        this.spawnBoneSawSparks(_vec3C.x, 0.08, _vec3C.z, this.nurseState === 'chase' ? 6 : 3);
      }
      this.nurseSparkTimer = this.nurseState === 'chase' ? 0.14 : 0.45;
    }

    if (dist < 1.15 && this.phase === 'playing') {
      this.triggerJumpscare('nurse');
    }

    return dist;
  }

  private updateCrimsonSharkAI(delta: number): number {
    const sx = this.sharkPos.x;
    const sz = this.sharkPos.z;
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const dist = Math.hypot(px - sx, pz - sz);
    const nightmare = this.difficulty === 'nightmare';
    const inFloodedWater = isFloodedAt(sx, sz, this.mazeData.floodedRects);
    const waterBoost = inFloodedWater ? 1.3 : 1.0;

    if (this.sharkFleeTimer > 0) {
      this.sharkFleeTimer = Math.max(0, this.sharkFleeTimer - delta);
    }
    if (this.sharkCooldown > 0) {
      this.sharkCooldown = Math.max(0, this.sharkCooldown - delta);
    }

    const isFleeing = this.sharkFleeTimer > 0;
    const los =
      !isFleeing &&
      dist < 22 &&
      hasLineOfSight(
        this.mazeData.grid,
        this.propColliders,
        sx,
        sz,
        px,
        pz,
        false,
        this.mazeData.fenceMask
      );

    // Check if player is looking away from Shark (prime ambush!)
    this.camera.getWorldDirection(_forward);
    _forward.y = 0;
    if (_forward.lengthSq() > 1e-5) _forward.normalize();
    _vec3A.set(sx - px, 0, sz - pz);
    if (_vec3A.lengthSq() > 1e-5) _vec3A.normalize();
    const playerLookDot = _vec3A.dot(_forward);

    let pitchAngle = 0;
    let moveSpeed = 0;

    if (isFleeing) {
      this.sharkState = 'submerged';
      this.sharkSubmergeAmount = THREE.MathUtils.damp(this.sharkSubmergeAmount, 1, 9, delta);
      const refFlare = this.activeLitFlares[0];
      const fx = refFlare ? refFlare.x : px;
      const fz = refFlare ? refFlare.z : pz;
      const dF = Math.hypot(sx - fx, sz - fz) || 1;
      this.sharkTarget = {
        x: Math.max(-140, Math.min(140, sx + ((sx - fx) / dF) * 28)),
        z: Math.max(-140, Math.min(140, sz + ((sz - fz) / dF) * 28)),
      };
      moveSpeed = 5.4 * waterBoost;
    } else if (this.sharkState === 'submerged') {
      this.sharkSubmergeAmount = THREE.MathUtils.damp(this.sharkSubmergeAmount, 1, 7, delta);
      moveSpeed =
        (dist < 16 ? 3.25 : this.curfewActive ? 3.45 : 2.55) *
        (nightmare ? 1.15 : 1.0) *
        waterBoost;

      // Stealthily stalk toward player during curfew or when cooldown finishes
      if (!this.hidingInCover && ((this.sharkCooldown <= 0 && dist < 24) || this.curfewActive)) {
        this.sharkTarget = { x: px, z: pz };
      } else if (Math.hypot(this.sharkTarget.x - sx, this.sharkTarget.z - sz) < 1.5) {
        this.sharkTarget = this.pickSharkCell();
      }

      // Trigger violent Breach Ambush when player turns back or gets very close
      const ambushReady =
        !this.hidingInCover &&
        this.sharkCooldown <= 0 &&
        los &&
        ((dist < 9.5 && playerLookDot < 0.35) || dist < 4.4);
      if (ambushReady) {
        this.sharkState = 'breach_windup';
        this.sharkStateTimer = 0.36;
        this.phantomDreadSwell = 0.9;
      }
    } else if (this.sharkState === 'breach_windup') {
      this.sharkStateTimer -= delta;
      this.sharkSubmergeAmount = THREE.MathUtils.damp(this.sharkSubmergeAmount, 0.72, 10, delta);
      pitchAngle = -0.35;
      moveSpeed = 0;
      if (this.sharkStateTimer <= 0) {
        this.sharkState = 'breaching';
        this.sharkStateTimer = nightmare ? 3.8 : 3.2;
        this.sharkTarget = { x: px, z: pz };
        this.audio.playSharkSplashBreach(sx, 0.5, sz);
        this.audio.playAggroSting('shark');
        this.sanity = Math.max(10, this.sanity - 4);
        this.triggerCameraFlinch(Math.random() > 0.5 ? 1 : -1);
      }
    } else if (this.sharkState === 'breaching') {
      this.sharkStateTimer -= delta;
      this.sharkSubmergeAmount = THREE.MathUtils.damp(this.sharkSubmergeAmount, 0, 14, delta);
      pitchAngle = this.sharkStateTimer > 2.6 ? -0.28 : 0.06;
      moveSpeed =
        (this.sharkStateTimer > 2.2 ? 6.05 : 5.25) * (nightmare ? 1.14 : 1.0) * waterBoost;
      this.sharkTarget = { x: px, z: pz };

      if (this.sharkStateTimer <= 0 || this.hidingInCover) {
        this.sharkState = 'submerging';
        this.sharkStateTimer = 0.65;
        this.audio.playSharkSubmerge(sx, 0.2, sz);
      }
    } else {
      // 'submerging'
      this.sharkStateTimer -= delta;
      this.sharkSubmergeAmount = THREE.MathUtils.damp(this.sharkSubmergeAmount, 1, 8, delta);
      pitchAngle = 0.38;
      moveSpeed = 1.8 * waterBoost;
      if (this.sharkStateTimer <= 0) {
        this.sharkState = 'submerged';
        this.sharkCooldown = nightmare ? 5.5 : 7.5;
        this.sharkTarget = this.pickSharkCell();
      }
    }

    this.sharkPathTimer -= delta;
    if (this.sharkPathTimer <= 0) {
      this.sharkPathTimer = this.sharkState === 'breaching' || isFleeing ? 0.16 : 0.5;
      this.sharkNextStep = getNextPathTarget(
        this.mazeData.grid,
        sx,
        sz,
        this.sharkTarget.x,
        this.sharkTarget.z
      );
    }

    if (moveSpeed > 0.05) {
      const toX = this.sharkNextStep.x - sx;
      const toZ = this.sharkNextStep.z - sz;
      const toLen = Math.hypot(toX, toZ);
      if (toLen > 0.05) {
        const stepX = sx + (toX / toLen) * moveSpeed * delta;
        const stepZ = sz + (toZ / toLen) * moveSpeed * delta;
        const resolved = resolveCircleCollision(
          this.mazeData.grid,
          this.propColliders,
          stepX,
          stepZ,
          SHARK_RADIUS
        );
        this.sharkPos.x = resolved.x;
        this.sharkPos.z = resolved.z;

        const targetYaw = Math.atan2(toX, toZ);
        let diff = targetYaw - this.sharkYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.sharkYaw += diff * Math.min(1, delta * 9.5);
      }
      if (this.sharkState === 'breaching') {
        this.knockNearbyObstacles(this.sharkPos.x, this.sharkPos.z, 1.65, 7.2);
      }
    }

    this.sharkRig.root.position.set(this.sharkPos.x, 0, this.sharkPos.z);
    this.sharkRig.root.rotation.y = this.sharkYaw;
    const swimSin = animateCrimsonShark(
      this.sharkRig,
      this.totalRuntime,
      moveSpeed,
      this.sharkSubmergeAmount,
      pitchAngle,
      this.sharkState === 'breaching',
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z
    );

    if (this.sharkState === 'submerged' && this.prevSharkSwimSin >= 0 && swimSin < 0) {
      this.audio.playSharkWaterRipple(this.sharkPos.x, 0.08, this.sharkPos.z, dist, !los);
    }
    this.prevSharkSwimSin = swimSin;

    if (
      !isFleeing &&
      ((this.sharkState === 'breaching' && dist < 1.28 && this.phase === 'playing') ||
        (this.sharkState === 'submerged' && dist < 0.92 && this.phase === 'playing'))
    ) {
      this.triggerJumpscare('shark');
    }

    return dist;
  }

  private updatePsychologicalEvents(
    delta: number,
    minMonsterDist: number,
    playerMoving: boolean
  ): void {
    if (this.phantomFlickerTimer > 0) {
      this.phantomFlickerTimer = Math.max(0, this.phantomFlickerTimer - delta);
    }
    this.phantomDreadSwell = Math.max(0, this.phantomDreadSwell - delta * 0.35);

    this.camera.getWorldDirection(_forward);
    _forward.y = 0;
    if (_forward.lengthSq() > 1e-5) _forward.normalize();
    _right.crossVectors(_forward, _up).normalize();

    const atrophyNorm = Math.max(0, (100 - this.sanity) / 90);

    // A. Peripheral Hallucinations ("Corner-of-the-Eye" Scares — escalate as Brain shrinks)
    if (this.peripheralState === 'idle') {
      this.peripheralCooldown -= delta * (1 + atrophyNorm * 1.45);
      if (
        this.peripheralCooldown <= 0 &&
        this.sanity < 84 &&
        this.chaseProximity < 0.1 &&
        minMonsterDist > 12
      ) {
        this.peripheralSide = Math.random() > 0.5 ? 1 : -1;
        const angleOff = (74 + Math.random() * 10) * (Math.PI / 180) * this.peripheralSide;
        const spawnDist = 3.5 + Math.random() * 1.4;
        const dirX = _forward.x * Math.cos(angleOff) + _right.x * Math.sin(angleOff);
        const dirZ = _forward.z * Math.cos(angleOff) + _right.z * Math.sin(angleOff);
        const gx = this.playerPos.x + dirX * spawnDist;
        const gz = this.playerPos.z + dirZ * spawnDist;
        const cell = worldToGrid(gx, gz);
        if (
          this.mazeData.grid[cell.gz]?.[cell.gx] === 0 &&
          hasLineOfSight(
            this.mazeData.grid,
            this.propColliders,
            this.playerPos.x,
            this.playerPos.z,
            gx,
            gz,
            false
          )
        ) {
          this.peripheralGhostRig.root.position.set(gx, 0, gz);
          this.peripheralGhostRig.root.rotation.y = Math.atan2(
            this.playerPos.x - gx,
            this.playerPos.z - gz
          );
          this.peripheralGhostRig.root.visible = true;
          this.peripheralState = 'watching';
          this.peripheralTimer = 4.5;
        } else {
          this.peripheralCooldown = 5;
        }
      }
    } else if (this.peripheralState === 'watching') {
      this.peripheralTimer -= delta;
      const gx = this.peripheralGhostRig.root.position.x;
      const gz = this.peripheralGhostRig.root.position.z;
      _vec3A.set(gx - this.playerPos.x, 0, gz - this.playerPos.z).normalize();
      const lookDot = _vec3A.dot(_forward);
      animatePeripheralGhost(this.peripheralGhostRig, this.totalRuntime, 0.9);

      if (lookDot > 0.78) {
        this.peripheralState = 'snapping';
        this.peripheralTimer = 0.13;
        this.audio.playPeripheralWhisper(this.peripheralSide);
        this.triggerCameraFlinch(this.peripheralSide);
        this.sanity = Math.max(10, this.sanity - 6);
      } else if (this.peripheralTimer <= 0) {
        this.peripheralGhostRig.root.visible = false;
        this.peripheralState = 'idle';
        this.peripheralCooldown = Math.max(5.5, 16 - atrophyNorm * 9 + Math.random() * 6);
      }
    } else if (this.peripheralState === 'snapping') {
      this.peripheralTimer -= delta;
      animatePeripheralGhost(
        this.peripheralGhostRig,
        this.totalRuntime * 3,
        Math.max(0, this.peripheralTimer / 0.13)
      );
      if (this.peripheralTimer <= 0) {
        this.peripheralGhostRig.root.visible = false;
        this.peripheralState = 'idle';
        this.peripheralCooldown = Math.max(6.5, 19 - atrophyNorm * 10 + Math.random() * 7);
      }
    }

    // B. Auditory Deception (Mimic Footsteps, Door Knocks & Whispering Voices)
    if (this.mimicStepCooldown > 0) this.mimicStepCooldown -= delta;
    if (
      (this.wasPlayerMoving && !playerMoving && this.sanity < 84 || this.sanity < 52) &&
      this.mimicStepCooldown <= 0 &&
      this.chaseProximity < 0.1
    ) {
      this.mimicStepPending = true;
      this.mimicStepTimer = 0.42;
      this.mimicStepCooldown = Math.max(3.8, 12 - atrophyNorm * 7 + Math.random() * 4);
    }
    this.wasPlayerMoving = playerMoving;

    if (this.mimicStepPending) {
      this.mimicStepTimer -= delta;
      if (this.mimicStepTimer <= 0) {
        this.mimicStepPending = false;
        const bx = this.playerPos.x - _forward.x * 2.1 + _right.x * (Math.random() - 0.5) * 0.8;
        const bz = this.playerPos.z - _forward.z * 2.1 + _right.z * (Math.random() - 0.5) * 0.8;
        this.audio.playMimicFootstep(bx, 0.1, bz);
        if (this.sanity < 62 && Math.random() < 0.55) {
          this.audio.playPeripheralWhisper(Math.random() > 0.5 ? 1 : -1);
        }
      }
    }

    this.doorKnockCooldown -= delta;
    if (this.doorKnockCooldown <= 0 && this.chaseProximity < 0.1) {
      this.doorKnockCooldown = Math.max(6, 16 - atrophyNorm * 8 + Math.random() * 8);
      const side = Math.random() > 0.5 ? 1 : -1;
      const kx = this.playerPos.x + _right.x * side * 3.6 - _forward.x * 1.4;
      const kz = this.playerPos.z + _right.z * side * 3.6 - _forward.z * 1.4;
      this.audio.playDoorKnock(kx, 1.45, kz);
    }

    this.phantomHumCooldown -= delta;
    if (this.phantomHumCooldown <= 0 && this.chaseProximity < 0.1 && this.sanity < 88) {
      this.phantomHumCooldown = Math.max(6.5, 21 - atrophyNorm * 12 + Math.random() * 8);
      const ang = Math.random() * Math.PI * 2;
      this.audio.playPhantomHum(
        this.playerPos.x + Math.cos(ang) * 7.5,
        1.5,
        this.playerPos.z + Math.sin(ang) * 7.5
      );
      if (this.sanity < 55) {
        this.audio.playPeripheralWhisper(Math.random() > 0.5 ? 1 : -1);
      }
    }

    // C. Mirror Reflection Scares (Flashlight Sweep)
    for (let i = 0; i < this.mirrors.length; i++) {
      const m = this.mirrors[i];
      if (m.flashTimer > 0) {
        m.flashTimer -= delta;
        if (m.flashTimer <= 0) {
          m.reflectionMesh.visible = false;
          m.reflectionMat.opacity = 0;
        } else {
          m.reflectionMat.opacity = Math.min(0.92, (m.flashTimer / 0.26) * 1.2);
        }
        continue;
      }

      if (!this.hasFlashlight || !this.flashlightOn || this.totalRuntime < m.cooldownUntil) {
        continue;
      }

      const dx = m.x - this.flashlight.position.x;
      const dy = m.y - this.flashlight.position.y;
      const dz = m.z - this.flashlight.position.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > 1.6 && d < 9.5) {
        const toPlayerDot = ((this.playerPos.x - m.x) * m.nx + (this.playerPos.z - m.z) * m.nz) / d;
        if (toPlayerDot > 0.22) {
          _vec3A.set(dx / d, dy / d, dz / d);
          if (_vec3A.dot(this.flashlightAimDir) > 0.89 && Math.random() < 0.45) {
            m.flashTimer = 0.26;
            m.cooldownUntil = this.totalRuntime + 34;
            m.reflectionMesh.visible = true;
            m.reflectionMat.opacity = 0.9;
            this.audio.playMirrorReflectionScare();
            this.triggerCameraFlinch(1);
            this.sanity = Math.max(10, this.sanity - 7);
          }
        }
      }
    }

    // 1. Phantom Sighting ("Don't Look")
    if (this.phantomState === 'idle') {
      this.phantomCooldown -= delta * (1 + atrophyNorm * 1.35);
      if (this.phantomCooldown <= 2.4 && this.phantomCooldown > 0) {
        this.phantomDreadSwell = Math.max(this.phantomDreadSwell, 0.72);
      }
      if (
        this.phantomCooldown <= 0 &&
        this.eelState === 'patrol' &&
        this.nurseState === 'patrol' &&
        minMonsterDist > 15
      ) {
        let spawned = false;
        for (let attempt = 0; attempt < 25; attempt++) {
          const cand = this.pickRandomOpenCell();
          const d = Math.hypot(cand.x - this.playerPos.x, cand.z - this.playerPos.z);
          if (d >= 10 && d <= 17.5) {
            if (
              hasLineOfSight(
                this.mazeData.grid,
                this.propColliders,
                this.playerPos.x,
                this.playerPos.z,
                cand.x,
                cand.z,
                false
              )
            ) {
              this.phantomRig.root.position.set(cand.x, 0, cand.z);
              this.phantomRig.root.rotation.y = Math.atan2(
                this.playerPos.x - cand.x,
                this.playerPos.z - cand.z
              );
              animateTwistedNurse(this.phantomRig, 0.3, 0, 'patrol', 0);
              this.phantomRig.root.visible = true;
              this.phantomState = 'waiting';
              this.phantomWaitTimer = 11.5;
              this.phantomLookTime = 0;
              spawned = true;
              break;
            }
          }
        }
        if (!spawned) this.phantomCooldown = 6;
      }
    } else if (this.phantomState === 'waiting') {
      this.phantomWaitTimer -= delta;
      const px = this.phantomRig.root.position.x;
      const pz = this.phantomRig.root.position.z;
      const distP = Math.hypot(px - this.playerPos.x, pz - this.playerPos.z);
      this.phantomRig.root.rotation.y = Math.atan2(
        this.playerPos.x - px,
        this.playerPos.z - pz
      );

      _vec3A
        .set(px - this.flashlight.position.x, 1.45 - this.flashlight.position.y, pz - this.flashlight.position.z)
        .normalize();
      const litByFlashlight =
        this.hasFlashlight &&
        this.flashlightOn &&
        _vec3A.dot(this.flashlightAimDir) > 0.94 &&
        distP < 22 &&
        hasLineOfSight(
          this.mazeData.grid,
          this.propColliders,
          this.playerPos.x,
          this.playerPos.z,
          px,
          pz,
          false
        );

      if (litByFlashlight) {
        this.phantomLookTime += delta;
        this.phantomDreadSwell = 1.0;
        if (this.phantomLookTime >= 0.09) {
          this.phantomState = 'triggered';
          this.phantomFlickerTimer = 0.38;
          this.phantomWaitTimer = 0.22;
          this.sanity = Math.max(10, this.sanity - 12);
          this.audio.playPhantomSting(px, 1.8, pz);
        }
      } else {
        this.phantomLookTime = Math.max(0, this.phantomLookTime - delta);
      }

      if (this.phantomWaitTimer <= 0 || distP < 3.5) {
        this.phantomRig.root.visible = false;
        this.phantomState = 'idle';
        this.phantomCooldown = Math.max(8, 20 - atrophyNorm * 10 + Math.random() * 10);
      }
    } else if (this.phantomState === 'triggered') {
      this.phantomWaitTimer -= delta;
      animateTwistedNurse(this.phantomRig, this.totalRuntime * 4.5, 5, 'chase', 0.4, delta);
      if (this.phantomWaitTimer <= 0) {
        this.phantomRig.root.visible = false;
        this.phantomState = 'idle';
        this.phantomCooldown = Math.max(9, 22 - atrophyNorm * 11 + Math.random() * 10);
      }
    }

    // 2. Poltergeist Events
    this.poltergeistCooldown -= delta;
    if (this.poltergeistCooldown <= 1.8 && this.poltergeistCooldown > 0) {
      this.phantomDreadSwell = Math.max(this.phantomDreadSwell, 0.55);
    }
    if (this.poltergeistCooldown <= 0) {
      this.triggerRandomPoltergeist();
      this.poltergeistCooldown = 13 + Math.random() * 11;
    }

    for (let i = this.activeLockers.length - 1; i >= 0; i--) {
      const ev = this.activeLockers[i];
      ev.elapsed += delta;
      if (ev.elapsed < 0.22) {
        const t = ev.elapsed / 0.22;
        ev.locker.doorPivot.rotation.y = -THREE.MathUtils.lerp(
          ev.locker.currentAngle,
          0.72,
          t
        );
      } else if (ev.elapsed < 0.31) {
        const t = (ev.elapsed - 0.22) / 0.09;
        ev.locker.doorPivot.rotation.y = -THREE.MathUtils.lerp(0.72, 0.01, t);
      } else {
        ev.locker.doorPivot.rotation.y = -0.02;
        ev.locker.currentAngle = 0.02;
        this.activeLockers.splice(i, 1);
      }
    }

    for (let i = this.activeChairs.length - 1; i >= 0; i--) {
      const ev = this.activeChairs[i];
      ev.elapsed += delta;
      const t = Math.min(1, ev.elapsed / 0.48);
      const ease = 1 - Math.pow(1 - t, 3);
      ev.chair.group.position.x = ev.startX + ev.deltaX * ease;
      ev.chair.group.position.z = ev.startZ + ev.deltaZ * ease;
      ev.chair.group.rotation.y = ev.startRotY + ev.deltaRot * ease;
      ev.chair.x = ev.chair.group.position.x;
      ev.chair.z = ev.chair.group.position.z;
      if (t >= 1) this.activeChairs.splice(i, 1);
    }

    for (let i = this.pendingLightPops.length - 1; i >= 0; i--) {
      const p = this.pendingLightPops[i];
      if (this.totalRuntime >= p.triggerAt) {
        p.fixture.popFlashUntil = this.totalRuntime + 0.06;
        p.fixture.disabledUntil = this.totalRuntime + 9.0;
        this.audio.playLightPop(p.fixture.x, WALL_HEIGHT - 0.2, p.fixture.z);
        this.pendingLightPops.splice(i, 1);
      }
    }
  }

  private triggerRandomPoltergeist(): void {
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const roll = Math.random();

    if (roll < 0.36 && this.lockers.length > 0) {
      let best: LockerInstance | null = null;
      let bestDist = Infinity;
      for (const l of this.lockers) {
        const d = Math.hypot(l.x - px, l.z - pz);
        if (d > 4.2 && d < 17 && d < bestDist) {
          bestDist = d;
          best = l;
        }
      }
      if (best) {
        this.activeLockers.push({ locker: best, elapsed: 0 });
        window.setTimeout(() => {
          if (!this.disposed && this.phase === 'playing') {
            this.audio.playLockerSlam(best.x, 1.0, best.z);
          }
        }, 210);
        return;
      }
    }

    if (roll < 0.7 && this.chairs.length > 0) {
      let best: ChairInstance | null = null;
      let bestDist = Infinity;
      for (const c of this.chairs) {
        const d = Math.hypot(c.x - px, c.z - pz);
        if (d > 4.0 && d < 16 && d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      if (best) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 0.42 + Math.random() * 0.25;
        this.activeChairs.push({
          chair: best,
          startX: best.x,
          startZ: best.z,
          startRotY: best.group.rotation.y,
          deltaX: Math.cos(ang) * dist,
          deltaZ: Math.sin(ang) * dist,
          deltaRot: (Math.random() - 0.5) * 1.1,
          elapsed: 0,
        });
        this.audio.playChairScrape(best.x, 0.35, best.z);
        return;
      }
    }

    const nearbyFixtures = this.lightFixtures
      .map((f) => ({ f, d: Math.hypot(f.x - px, f.z - pz) }))
      .filter((item) => item.d >= 2 && item.d <= 18 && item.f.disabledUntil < this.totalRuntime)
      .sort((a, b) => a.d - b.d)
      .slice(0, 4);

    if (nearbyFixtures.length >= 2) {
      nearbyFixtures.forEach((item, idx) => {
        this.pendingLightPops.push({
          fixture: item.f,
          triggerAt: this.totalRuntime + idx * 0.2,
        });
      });
    }
  }

  private triggerJumpscare(killer: KillerKind): void {
    this.phase = 'jumpscare';
    this.killedBy = killer;
    this.jumpscareTimer = 2.5;
    this.jumpscareOriginPos.copy(this.camera.position);
    this.jumpscareStartYaw = this.camera.rotation.y;
    this.jumpscareStartPitch = this.camera.rotation.x;
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.phantomRig.root.visible = false;
    this.peripheralGhostRig.root.visible = false;
    this.inventoryOpen = false;
    this.audio.setInventoryMuffled(false);
    this.interactPrompt = null;
    this.flashlight.intensity = 0;
    this.volumetricBeam.visible = false;

    // Stage 1: Instant dead silence before audio assault hits at +0.4s
    this.audio.silenceForJumpscare();
    if (killer === 'eel') {
      this.audio.playEelJumpscare();
    } else if (killer === 'shark') {
      this.audio.playSharkJumpscare();
    } else {
      this.audio.playNurseJumpscare();
    }
    this.emitHud();
  }

  private updateJumpscare(delta: number): void {
    this.jumpscareTimer -= delta;
    const progress = Math.max(0, 2.5 - this.jumpscareTimer); // 0.0 -> 2.5

    // Direction camera is turning toward
    this.camera.getWorldDirection(_forward);
    _forward.y = 0;
    if (_forward.lengthSq() < 1e-6) _forward.set(0, 0, -1);
    _forward.normalize();

    if (progress < 0.4) {
      // STAGE 1 (0.0s - 0.4s): Sudden Dead Silence + Camera Lurches Down + Wet Hands Grab Lens!
      const t = progress / 0.4;
      this.grabHandsRig.root.visible = true;
      this.grabHandsRig.leftHand.position.set(
        -0.25 + (Math.random() - 0.5) * 0.025,
        THREE.MathUtils.lerp(-0.42, -0.17, t) + (Math.random() - 0.5) * 0.03,
        -0.42
      );
      this.grabHandsRig.rightHand.position.set(
        0.25 + (Math.random() - 0.5) * 0.025,
        THREE.MathUtils.lerp(-0.42, -0.17, t) + (Math.random() - 0.5) * 0.03,
        -0.42
      );

      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.x = THREE.MathUtils.lerp(this.jumpscareStartPitch, -0.32, t);
      this.camera.rotation.y = this.jumpscareStartYaw + Math.sin(t * Math.PI) * 0.24;
      this.camera.rotation.z = (Math.random() - 0.5) * 0.08;
      this.jumpscareLight.intensity = 0;
    } else {
      // STAGE 2 (0.4s - 1.8s) & STAGE 3 (1.8s - 2.5s): Creature Rockets Into Lens
      this.grabHandsRig.root.visible = progress < 1.1;
      const shakeAmp = progress > 1.8 ? 0.16 : 0.095;
      const shakeX = (Math.random() - 0.5) * shakeAmp;
      const shakeY = (Math.random() - 0.5) * shakeAmp;

      const lungeT = Math.min(1, (progress - 0.4) / 0.18);
      const faceDist = THREE.MathUtils.lerp(2.2, 0.88, lungeT);

      this.camera.position.set(
        this.jumpscareOriginPos.x + shakeX,
        STAND_EYE_HEIGHT + shakeY,
        this.jumpscareOriginPos.z
      );

      if (this.killedBy === 'eel') {
        this.jumpscareLight.color.setHex(0xfff1dc);
        this.eelRig.root.position.set(
          this.jumpscareOriginPos.x + _forward.x * faceDist,
          0.95,
          this.jumpscareOriginPos.z + _forward.z * faceDist
        );
        this.eelRig.root.rotation.y = Math.atan2(-_forward.x, -_forward.z);
        animateLeviathanEel(
          this.eelRig,
          this.totalRuntime * 2.2,
          8.0,
          'chase',
          true,
          false,
          this.camera.position.x,
          this.camera.position.y,
          this.camera.position.z
        );
        this.camera.lookAt(
          this.eelRig.root.position.x,
          STAND_EYE_HEIGHT + 0.08 + shakeY,
          this.eelRig.root.position.z
        );
      } else if (this.killedBy === 'shark') {
        // Crimson Shark erupts vertically out of the floor straight into the camera!
        this.jumpscareLight.color.setHex(0xdc2626);
        const eruptY = THREE.MathUtils.lerp(-0.65, 0.56, lungeT);
        this.sharkRig.root.position.set(
          this.jumpscareOriginPos.x + _forward.x * (faceDist + 0.35),
          eruptY,
          this.jumpscareOriginPos.z + _forward.z * (faceDist + 0.35)
        );
        this.sharkRig.root.rotation.y = Math.atan2(-_forward.x, -_forward.z);
        animateCrimsonShark(
          this.sharkRig,
          this.totalRuntime * 2.5,
          8.5,
          0,
          -0.25,
          true,
          this.camera.position.x,
          this.camera.position.y,
          this.camera.position.z
        );
        this.camera.lookAt(
          this.sharkRig.root.position.x,
          STAND_EYE_HEIGHT - 0.1 + shakeY,
          this.sharkRig.root.position.z
        );
      } else {
        this.jumpscareLight.color.setHex(0xfff1dc);
        this.nurseRig.root.position.set(
          this.jumpscareOriginPos.x + _forward.x * (faceDist - 0.08),
          -0.28,
          this.jumpscareOriginPos.z + _forward.z * (faceDist - 0.08)
        );
        this.nurseRig.root.rotation.y = Math.atan2(-_forward.x, -_forward.z);
        animateTwistedNurse(
          this.nurseRig,
          this.totalRuntime * 2.1,
          7.0,
          'chase',
          Math.sin(this.totalRuntime * 48) * 0.45,
          delta
        );
        this.camera.lookAt(
          this.nurseRig.root.position.x,
          1.9 + shakeY,
          this.nurseRig.root.position.z
        );
      }

      this.camera.rotation.z += (Math.random() - 0.5) * (progress > 1.8 ? 0.24 : 0.12);

      // Dropped flashlight strobes violently from below across monster's face
      this.jumpscareLight.position.set(
        this.camera.position.x + _forward.x * 0.42,
        STAND_EYE_HEIGHT - 0.52,
        this.camera.position.z + _forward.z * 0.42
      );
      if (progress < 1.8) {
        this.jumpscareLight.intensity = Math.random() > 0.28 ? 9.5 : 1.8;
      } else {
        // Stage 3: Fierce strobe & crimson overload before black cut
        this.jumpscareLight.intensity = Math.sin(this.totalRuntime * 85) > 0 ? 15.0 : 0.6;
      }
    }

    if (this.jumpscareTimer <= 0) {
      this.grabHandsRig.root.visible = false;
      this.jumpscareLight.intensity = 0;
      this.phase = 'gameover';
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.audio.updateAmbience(false, 1, 0, false, false, false, 0, 100);
      this.emitHud();
    }
  }

  private getCombinedEntityState(): { minDistance: number; activeState: EntityAlertState } {
    const eelDist = Math.hypot(
      this.playerPos.x - this.eelPos.x,
      this.playerPos.z - this.eelPos.z
    );
    const nurseDist = Math.hypot(
      this.playerPos.x - this.nursePos.x,
      this.playerPos.z - this.nursePos.z
    );
    const sharkDist = Math.hypot(
      this.playerPos.x - this.sharkPos.x,
      this.playerPos.z - this.sharkPos.z
    );
    const minDistance = Math.min(eelDist, nurseDist, sharkDist);
    let activeState: EntityAlertState = 'patrol';
    if (
      this.eelState === 'chase' ||
      this.nurseState === 'chase' ||
      this.sharkState === 'breaching'
    ) {
      activeState = 'chase';
    } else if (
      this.eelState === 'investigate' ||
      this.nurseState === 'investigate' ||
      this.sharkState === 'breach_windup'
    ) {
      activeState = 'investigate';
    }
    return { minDistance, activeState };
  }

  private getDistortionLevel(minDistance: number, activeState: EntityAlertState): number {
    if (this.phase === 'jumpscare') return 1;
    if (this.phase !== 'playing') return 0.08;
    const proximity = Math.max(0, 1 - minDistance / 20);
    const chaseBoost = activeState === 'chase' ? 0.25 : 0;
    const phantomBoost = this.phantomFlickerTimer > 0 ? 0.45 : 0;
    return Math.min(1, 0.06 + proximity * 0.8 + chaseBoost * proximity + phantomBoost);
  }

  private emitHud(): void {
    const { minDistance, activeState } = this.getCombinedEntityState();
    let bottlesCount = 0;
    let erasersCount = 0;
    for (let i = 0; i < this.throwablesQueue.length; i++) {
      if (this.throwablesQueue[i] === 'bottle') bottlesCount++;
      else erasersCount++;
    }

    this.onHudUpdate({
      phase: this.phase,
      language: this.language,
      difficulty: this.difficulty,
      graphicsQuality: this.graphicsQuality,
      transitionFade: this.transitionFade,
      escapeWhiteFade: this.escapeWhiteFade,
      itemsCollectedCount: this.collectedItemIds.size,
      elapsedSeconds: this.elapsedSeconds,
      hasFlashlight: this.hasFlashlight,
      flashlightOn: this.flashlightOn,
      battery: this.battery,
      batteriesCount: this.batteriesCount,
      sedativesCount: this.sedativesCount,
      stamina: this.stamina,
      exhausted: this.exhausted,
      crouching: this.crouching,
      hidingInCover: this.hidingInCover,
      leanDirection: this.getActiveLeanDirection(),
      fusesCollected: this.keysCollected,
      totalFuses: TOTAL_KEYS,
      generatorsLit: this.keysCollected,
      totalGenerators: TOTAL_GENERATORS,
      hasMap: this.hasMap,
      hasMasterKey: this.hasMasterKey,
      flaresCount: this.flaresCount,
      bottlesCount,
      erasersCount,
      throwablesCount: this.throwablesQueue.length,
      activeThrowableKind: this.throwablesQueue[0] ?? 'bottle',
      inventoryOpen: this.inventoryOpen,
      mapOpen: this.mapOpen,
      curfewActive: this.curfewActive,
      curfewRemaining: Math.max(0, this.curfewTimer),
      currentZone: this.currentZone,
      hasSavedGame: this.cachedSavedMeta.exists,
      savedGeneratorsLit: this.cachedSavedMeta.generatorsLit,
      savedElapsedSeconds: this.cachedSavedMeta.elapsedSeconds,
      interactPrompt: this.interactPrompt,
      exitUnlocked: this.exitUnlocked,
      entityDistance: minDistance,
      entityState: activeState,
      distortionLevel: this.getDistortionLevel(minDistance, activeState),
      sanity: this.sanity,
      killedBy: this.killedBy,
      promptMessage: this.promptMessage,
      bestTimeSeconds: this.bestTimeSeconds,
      muted: this.audio.isMuted(),
      sensitivity: this.sensitivity,
      isTouchDevice: this.isTouchDevice,
      touchControlsActive: this.isTouchControlsActive(),
      rayTracing: this.rayTracing,
      coopLobbyOpen: this.coopLobbyOpen,
      isMultiplayer: this.multiplayer.getRole() !== 'none',
      roomCode: this.multiplayer.getRoomCode(),
      coopMembers: this.multiplayer.getMembers(),
      isDowned: this.isDowned,
      downedTimer: this.downedTimer,
      reviveProgress: this.reviveProgress,
      isReviving: this.isReviving,
      proximityVoiceActive: this.multiplayer.isVoiceChatActive(),
    });
  }

  private syncAudioListener(): void {
    this.camera.getWorldDirection(_forward);
    _camUp.set(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
    this.audio.updateListener(
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      _forward.x,
      _forward.y,
      _forward.z,
      _camUp.x,
      _camUp.y,
      _camUp.z
    );
  }

  private tick = (): void => {
    if (this.disposed || this.contextLost) return;
    if (this.orientationPaused) {
      this.clock.getDelta();
      return;
    }

    const delta = Math.min(this.clock.getDelta(), 0.05);
    this.totalRuntime += delta;

    // Smooth per-frame volumetric atmosphere & exposure interpolation across zones
    this.ambientLight.intensity = THREE.MathUtils.damp(
      this.ambientLight.intensity,
      this.targetAmbientIntensity,
      2.4,
      delta
    );
    this.hemiLight.intensity = THREE.MathUtils.damp(
      this.hemiLight.intensity,
      this.targetHemiIntensity,
      2.4,
      delta
    );
    this.renderer.toneMappingExposure = THREE.MathUtils.damp(
      this.renderer.toneMappingExposure,
      this.targetExposure,
      2.8,
      delta
    );
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = THREE.MathUtils.damp(
        this.scene.fog.density,
        this.targetFogDensity,
        2.2,
        delta
      );
      const colorLerp = 1 - Math.exp(-2.2 * delta);
      this.scene.fog.color.lerp(this.targetFogColor, colorLerp);
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.lerp(this.targetFogColor, colorLerp);
      }
    }

    let postDistortion = 0.06;
    let postPanic = 0;
    let dangerPulse = 0;

    if (this.phase === 'menu' || this.phase === 'starting') {
      const isStarting = this.phase === 'starting';
      if (isStarting) {
        this.transitionTimer += delta;
        this.transitionFade = Math.min(1, this.transitionTimer / 1.05);
      } else {
        this.transitionFade = 0;
      }

      // Live Real-Time 3D Hospital Corridor Diorama
      const t = this.totalRuntime;
      const forwardPush = isStarting ? this.transitionTimer * 2.25 : 0;
      const camX = -0.34 + Math.sin(t * 0.42) * 0.048;
      const camY = 1.52 + Math.sin(t * 1.15) * 0.018;
      const camZ = -34.2 + Math.cos(t * 0.36) * 0.042 + forwardPush;

      this.playerPos.set(camX, STAND_EYE_HEIGHT, camZ);
      this.updateChunkStreaming();
      this.camera.position.set(camX, camY, camZ);
      this.camera.rotation.set(
        -0.025 + Math.cos(t * 0.85) * 0.009,
        Math.PI + Math.sin(t * 0.21) * 0.032,
        Math.sin(t * 0.55) * 0.011,
        'YXZ'
      );

      if (isStarting) {
        const targetFov = THREE.MathUtils.lerp(72, 65, this.transitionFade);
        if (Math.abs(this.camera.fov - targetFov) > 0.05) {
          this.camera.fov = targetFov;
          this.camera.updateProjectionMatrix();
        }
      }

      // 1. Twisted Nurse Silhouette twitching in the far doorway shadows (~15m down corridor)
      this.nurseRig.root.position.set(1.55, 0, -18.8);
      this.nurseRig.root.rotation.y = Math.PI - 0.36;
      const nurseTwitch =
        Math.sin(t * 17.3) > 0.94 ? (Math.sin(t * 43) > 0 ? 0.58 : -0.46) : Math.sin(t * 2.4) * 0.09;
      animateTwistedNurse(this.nurseRig, t * 0.65, 0.2, 'patrol', nurseTwitch, delta);

      // 2. Giant Human-Headed Eel slowly slithering across far intersection every 16s
      const cycle = t % 16.0;
      if (cycle >= 3.2 && cycle <= 9.2) {
        const p = (cycle - 3.2) / 6.0;
        const eelX = THREE.MathUtils.lerp(-7.8, 7.8, p);
        this.eelRig.root.position.set(eelX, 0, -25.2);
        this.eelRig.root.rotation.y = Math.PI / 2;
        const flickerReveal = p > 0.26 && p < 0.72;
        animateLeviathanEel(
          this.eelRig,
          t,
          2.6,
          'patrol',
          flickerReveal,
          false,
          camX,
          camY,
          camZ
        );
        // Brief overhead fluorescent/lightning strobe revealing its pale corpse face
        if (flickerReveal) {
          this.jumpscareLight.position.set(eelX * 0.45, 3.05, -24.5);
          this.jumpscareLight.color.setHex(0xd8f3ff);
          this.jumpscareLight.intensity = Math.sin(t * 48) > 0.15 ? 3.8 : 0.45;
          postDistortion = 0.24;
        } else {
          this.jumpscareLight.intensity = 0;
        }
      } else {
        this.eelRig.root.position.set(-14.5, 0, -25.2);
        this.jumpscareLight.intensity = 0;
      }

      // 3. Submerged Crimson Shark fin gliding briefly across the far diorama hall
      if (cycle >= 10.5 && cycle <= 15.0) {
        const sp = (cycle - 10.5) / 4.5;
        const sharkX = THREE.MathUtils.lerp(6.8, -6.8, sp);
        this.sharkRig.root.position.set(sharkX, 0, -21.8);
        this.sharkRig.root.rotation.y = -Math.PI / 2;
        animateCrimsonShark(this.sharkRig, t, 2.4, 1.0, 0, false, camX, camY, camZ);
      } else {
        this.sharkRig.root.position.set(16.0, 0, -21.8);
      }

      this.flashlight.intensity = 0;
      this.volumetricBeam.visible = false;
      this.paperMapRig.root.visible = false;
      this.firstPersonHandsRig.root.visible = false;
      this.updateNearestCeilingLights(t);
      this.updateParticles(delta);
      this.audio.updateMenuAmbience(this.phase === 'menu');

      if (isStarting) {
        this.hudSyncTimer += delta;
        if (this.hudSyncTimer >= 0.03) {
          this.hudSyncTimer = 0;
          this.emitHud();
        }
        if (this.transitionTimer >= 1.15) {
          this.jumpscareLight.color.setHex(0xfff1dc);
          this.jumpscareLight.intensity = 0;
          this.beginGameplayImmediate();
        }
      }
    } else if (this.phase === 'playing' && this.inventoryOpen) {
      // Freeze active simulation behind blurred AAA fullscreen inventory
      this.paperMapRig.root.visible = false;
      this.firstPersonHandsRig.root.visible = false;
      this.updateNearestCeilingLights(this.totalRuntime);
      this.updateParticles(delta * 0.25);
      this.syncAudioListener();
      const isOutdoor = this.currentZone === 'courtyard' || this.currentZone === 'gate';
      this.audio.updateAmbience(true, 1, 0, false, false, false, 0, this.sanity, 0, isOutdoor);

      const sanityStress = Math.max(0, 1 - this.sanity / 100);
      postDistortion = 0.08 + sanityStress * 0.25;
      postPanic = sanityStress * 0.35;
      dangerPulse = 0;

      this.hudSyncTimer += delta;
      if (this.hudSyncTimer >= 0.08) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
    } else if (this.phase === 'playing') {
      this.elapsedSeconds += delta;

      if (this.wakeFadeTimer > 0) {
        this.wakeFadeTimer = Math.max(0, this.wakeFadeTimer - delta);
        this.transitionFade = this.wakeFadeTimer / 0.55;
      } else {
        this.transitionFade = 0;
      }

      if (this.promptTimer > 0) {
        this.promptTimer -= delta;
        if (this.promptTimer <= 0) {
          this.promptMessage = null;
        }
      }

      // Curfew PA Broadcast Cycle ("Giờ Giới Nghiêm")
      if (!this.curfewActive) {
        this.curfewCooldown -= delta;
        if (this.curfewCooldown <= 0) {
          this.curfewActive = true;
          this.curfewTimer = 60.0;
          this.sanity = Math.max(10, this.sanity - 8);
          this.audio.playCurfewPaBroadcast();
          this.setPrompt(I18N[this.language].prompts.curfewAlert, 5.8);
          this.redrawPaperMap();
        }
      } else {
        this.curfewTimer -= delta;
        if (this.curfewTimer <= 0) {
          this.curfewActive = false;
          this.curfewCooldown = this.difficulty === 'nightmare' ? 120 : 155;
          this.setPrompt(I18N[this.language].prompts.curfewEnded, 4.2);
          this.redrawPaperMap();
        }
      }

      const { sprinting, moving, speedMag } = this.updatePlayer(delta);
      this.updateChunkStreaming();

      const nextZone = getZoneAtWorld(this.playerPos.x, this.playerPos.z);
      if (nextZone !== this.currentZone) {
        this.currentZone = nextZone;
        this.applyDifficultyAtmosphere();
        this.setPrompt(I18N[this.language].prompts.zoneNames[nextZone], 3.0);
      }

      // Physical 3D Paper Map Raise/Lower + Live Player Position Update
      const mapTarget = this.mapOpen ? 1 : 0;
      this.mapOpenAmount = THREE.MathUtils.damp(this.mapOpenAmount, mapTarget, 12, delta);
      if (this.mapOpen) {
        this.mapRedrawTimer -= delta;
        if (this.mapRedrawTimer <= 0) {
          this.mapRedrawTimer = 0.45;
          this.redrawPaperMap();
        }
      }
      animatePaperMapRig(this.paperMapRig, this.mapOpenAmount, this.totalRuntime, moving);
      this.updateFirstPersonHands(delta, speedMag, sprinting);

      this.updateFlashlight(delta, sprinting);
      this.currentFlicker = this.updateNearestCeilingLights(this.totalRuntime);
      this.updateScavengingAndExit(delta);
      this.updateGeneratorsAndDoors(delta);
      this.updateDynamicObstacles(delta);

      const eelDist = this.updateLeviathanEelAI(delta, moving);
      const nurseDist = this.updateTwistedNurseAI(delta, sprinting, moving);
      const sharkDist = this.updateCrimsonSharkAI(delta);
      const minMonsterDist = Math.min(eelDist, nurseDist, sharkDist);

      let minChaseDist = Infinity;
      if (this.eelState === 'chase') minChaseDist = Math.min(minChaseDist, eelDist);
      if (this.nurseState === 'chase') minChaseDist = Math.min(minChaseDist, nurseDist);
      if (this.sharkState === 'breaching') minChaseDist = Math.min(minChaseDist, sharkDist);

      const isChasing = minChaseDist < Infinity;
      this.chaseProximity = isChasing ? Math.max(0, 1 - minChaseDist / 18) : 0;
      this.chaseElectromagnetic = isChasing ? Math.max(0, 1 - minChaseDist / 12) : 0;

      if (this.monsterGrazeCooldown > 0) {
        this.monsterGrazeCooldown = Math.max(0, this.monsterGrazeCooldown - delta);
      }
      if (isChasing && minChaseDist < 2.6 && this.monsterGrazeCooldown <= 0) {
        this.monsterGrazeCooldown = 2.6;
        this.sanity = Math.max(10, this.sanity - 7);
      }

      this.updateParticles(delta);
      this.updatePsychologicalEvents(delta, minMonsterDist, moving);
      this.syncAudioListener();

      const proximityIntensity = Math.max(0, 1 - minMonsterDist / 22);

      // Safe warm light pool check (active light fixtures, lit generators, or burning flares)
      let nearWarmLightPool = false;
      for (let i = 0; i < this.lightFixtures.length; i++) {
        const f = this.lightFixtures[i];
        if (this.totalRuntime < f.disabledUntil) continue;
        const dx = this.playerPos.x - f.x;
        const dz = this.playerPos.z - f.z;
        if (dx * dx + dz * dz <= 20.25) {
          nearWarmLightPool = true;
          break;
        }
      }
      if (!nearWarmLightPool) {
        for (let i = 0; i < this.generatorRigs.length; i++) {
          const gen = this.generatorRigs[i];
          if (!gen.lit) continue;
          const dx = this.playerPos.x - gen.x;
          const dz = this.playerPos.z - gen.z;
          if (dx * dx + dz * dz <= 36) {
            nearWarmLightPool = true;
            break;
          }
        }
      }
      if (!nearWarmLightPool) {
        for (let i = 0; i < this.activeLitFlares.length; i++) {
          const flare = this.activeLitFlares[i];
          const dx = this.playerPos.x - flare.x;
          const dz = this.playerPos.z - flare.z;
          if (dx * dx + dz * dz <= 49) {
            nearWarmLightPool = true;
            break;
          }
        }
      }

      // Shrinking Brain Integrity (100% down to 10%)
      if (nearWarmLightPool && !isChasing && minMonsterDist > 12) {
        this.sanity = Math.min(100, this.sanity + 1.65 * delta);
      } else {
        const darknessDrain = !this.flashlightOn && !nearWarmLightPool ? 0.95 : 0;
        const chaseDrain = proximityIntensity * 4.8 + (isChasing ? 1.4 : 0);
        const curfewDrain = this.curfewActive && !this.hidingInCover ? 0.75 : 0;
        const totalDrain = darknessDrain + chaseDrain + curfewDrain;
        if (totalDrain > 0) {
          this.sanity = Math.max(10, this.sanity - totalDrain * delta);
        } else if (!isChasing && minMonsterDist > 16) {
          this.sanity = Math.min(100, this.sanity + 0.45 * delta);
        }
      }

      const isOutdoor = this.currentZone === 'courtyard' || this.currentZone === 'gate';
      this.audio.updateAmbience(
        true,
        this.currentFlicker,
        proximityIntensity,
        isChasing,
        this.exhausted,
        this.stamina < 22,
        this.phantomDreadSwell,
        this.sanity,
        this.chaseProximity,
        isOutdoor
      );

      const activeState: EntityAlertState = isChasing
        ? 'chase'
        : this.eelState === 'investigate' ||
            this.nurseState === 'investigate' ||
            this.sharkState === 'breach_windup'
          ? 'investigate'
          : 'patrol';
      postDistortion = this.getDistortionLevel(minMonsterDist, activeState);
      const sanityStress = Math.max(0, 1 - this.sanity / 100);
      postPanic = Math.min(
        1,
        (sprinting ? 0.32 : 0) +
          (this.exhausted ? 0.42 : 0) +
          sanityStress * 0.55 +
          proximityIntensity * 0.45
      );
      dangerPulse = isChasing
        ? Math.max(0.2, postDistortion * 0.75)
        : this.phantomFlickerTimer > 0
          ? 0.6
          : 0;

      // Periodic 10s background Auto-Save
      this.autoSaveTimer += delta;
      if (this.autoSaveTimer >= 10) {
        this.autoSaveTimer = 0;
        this.saveProgress();
      }

      this.hudSyncTimer += delta;
      if (this.wakeFadeTimer > 0 || this.hudSyncTimer >= 0.06) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
    } else if (this.phase === 'escaping') {
      this.escapeTimer += delta;
      this.elapsedSeconds += delta;

      // Swing heavy iron gate leaves wide open into the night mist
      if (this.mainGateRig) {
        this.mainGateRig.gateLeftPivot.rotation.y = THREE.MathUtils.damp(
          this.mainGateRig.gateLeftPivot.rotation.y,
          -Math.PI * 0.56,
          4.6,
          delta
        );
        this.mainGateRig.gateRightPivot.rotation.y = THREE.MathUtils.damp(
          this.mainGateRig.gateRightPivot.rotation.y,
          Math.PI * 0.56,
          4.6,
          delta
        );
      }

      const { sprinting, speedMag } = this.updatePlayer(delta, true);
      this.updateChunkStreaming();
      this.paperMapRig.root.visible = false;
      this.updateFirstPersonHands(delta, speedMag, sprinting);
      this.updateFlashlight(delta, sprinting);
      this.currentFlicker = this.updateNearestCeilingLights(this.totalRuntime);
      this.updateGeneratorsAndDoors(delta);
      this.updateParticles(delta);

      // Advance pursuing monsters behind player without jumpscaring during finale
      const eelDist = this.updateLeviathanEelAI(delta, true);
      const nurseDist = this.updateTwistedNurseAI(delta, sprinting, true);
      const sharkDist = this.updateCrimsonSharkAI(delta);
      const minMonsterDist = Math.min(eelDist, nurseDist, sharkDist);
      this.chaseProximity = Math.max(0.25, 1 - minMonsterDist / 20);

      this.syncAudioListener();
      this.audio.updateAmbience(
        true,
        this.currentFlicker,
        Math.max(0.35, 1 - minMonsterDist / 22),
        true,
        false,
        false,
        0.5,
        this.sanity,
        this.chaseProximity,
        true
      );

      postDistortion = 0.25 + this.chaseProximity * 0.35;
      postPanic = 0.45 + this.chaseProximity * 0.35;
      dangerPulse = 0.35;

      const crossedThreshold = this.playerPos.z > this.mazeData.exitWorldPos.z + 2.4;
      if (crossedThreshold || this.escapeTimer > 3.2) {
        this.escapeWhiteFade = Math.min(1, this.escapeWhiteFade + delta * 1.15);
      }

      this.hudSyncTimer += delta;
      if (this.hudSyncTimer >= 0.03) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }

      if (this.escapeWhiteFade >= 0.995 || this.escapeTimer >= 5.2) {
        this.completeEscape();
      }
    } else if (this.phase === 'paused') {
      this.audio.updateAmbience(false, 1, 0, false, false, false, 0, 100);
    } else if (this.phase === 'jumpscare') {
      this.paperMapRig.root.visible = false;
      this.firstPersonHandsRig.root.visible = false;
      this.updateJumpscare(delta);
      const progress = Math.max(0, 2.5 - this.jumpscareTimer);
      postDistortion = progress < 0.4 ? 0.35 : progress > 1.8 ? 1.8 : 1.0;
      postPanic = progress < 0.4 ? 0.4 : 1.0;
      dangerPulse = progress < 0.4 ? 0.0 : progress > 1.8 ? 1.0 : 0.75;

      this.hudSyncTimer += delta;
      if (this.hudSyncTimer >= 0.05) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed || this.contextLost) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public dispose(forceContextLoss = false): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    clearTimeout(this.contextLostTimer);

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDownBound);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenuBound);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChangeBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound
    );

    this.controls.dispose();
    this.postProcessor?.dispose();
    this.envRenderTarget?.dispose();
    this.volumetricBeam.geometry.dispose();
    this.volumetricMat.dispose();
    this.dustGeo.dispose();
    this.dustMat.dispose();
    this.sparkGeo.dispose();
    this.sparkMat.dispose();
    this.clearMazeGroup();
    this.itemBuilder.dispose();
    this.eelRig.dispose();
    this.nurseRig.dispose();
    this.sharkRig.dispose();
    this.phantomRig.dispose();
    this.peripheralGhostRig.dispose();
    this.grabHandsRig.dispose();
    this.paperMapRig.dispose();
    this.firstPersonHandsRig.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (forceContextLoss) {
      this.renderer.forceContextLoss();
    }

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
