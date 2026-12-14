export type DifficultyMode = 'normal' | 'nightmare';
export type GraphicsQuality = 'performance' | 'balanced' | 'ultra';
export type Language = 'vi' | 'en';
export type ZoneId = 'hospital' | 'culvert' | 'courtyard' | 'gate';

export type GamePhase =
  | 'menu'
  | 'starting'
  | 'playing'
  | 'paused'
  | 'escaping'
  | 'jumpscare'
  | 'gameover'
  | 'escaped';

export type EntityAlertState = 'patrol' | 'investigate' | 'chase';

export type MonsterType = 'eel' | 'nurse' | 'shark';
export type KillerKind = MonsterType;

export interface WorldPoint {
  x: number;
  z: number;
}

export type WorldItemKind =
  | 'flashlight'
  | 'battery'
  | 'key'
  | 'master_key'
  | 'map'
  | 'sedative'
  | 'flare'
  | 'bottle'
  | 'eraser';

export interface PropCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  blocksSight: boolean;
  isDoor?: boolean;
  isSoftCover?: boolean;
}

export interface LobbyMember {
  id: string;
  name: string;
  isHost: boolean;
  isReady: boolean;
  isDowned?: boolean;
}

export interface RemotePlayerSync {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  crouching: boolean;
  sprinting: boolean;
  flashlightOn: boolean;
  heldKind: string;
  isDowned: boolean;
  downedTimer: number;
  voiceActive: boolean;
}

export interface GeneratorPlacement {
  index: number;
  x: number;
  z: number;
  zone: ZoneId;
  lit: boolean;
}

export interface OpenWorldSaveData {
  version: 1;
  seed: number;
  difficulty: DifficultyMode;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  playerCrouching: boolean;
  hasFlashlight: boolean;
  flashlightOn: boolean;
  battery: number;
  batteriesCount: number;
  sedativesCount: number;
  flaresCount: number;
  throwablesQueue: ('bottle' | 'eraser')[];
  hasMap: boolean;
  hasMasterKey: boolean;
  generatorsLit: [boolean, boolean, boolean];
  collectedItemIds: string[];
  elapsedSeconds: number;
  sanity: number;
  savedAt: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  language: Language;
  difficulty: DifficultyMode;
  graphicsQuality: GraphicsQuality;
  rayTracing: boolean;
  transitionFade: number;
  escapeWhiteFade: number;
  itemsCollectedCount: number;
  elapsedSeconds: number;
  hasFlashlight: boolean;
  flashlightOn: boolean;
  battery: number;
  batteriesCount: number;
  sedativesCount: number;
  stamina: number;
  exhausted: boolean;
  crouching: boolean;
  hidingInCover: boolean;
  leanDirection: -1 | 0 | 1;
  fusesCollected: number;
  totalFuses: number;
  generatorsLit: number;
  totalGenerators: number;
  hasMap: boolean;
  hasMasterKey: boolean;
  flaresCount: number;
  bottlesCount: number;
  erasersCount: number;
  throwablesCount: number;
  activeThrowableKind: 'bottle' | 'eraser';
  inventoryOpen: boolean;
  mapOpen: boolean;
  curfewActive: boolean;
  curfewRemaining: number;
  currentZone: ZoneId;
  hasSavedGame: boolean;
  savedGeneratorsLit: number;
  savedElapsedSeconds: number;
  interactPrompt: string | null;
  exitUnlocked: boolean;
  entityDistance: number;
  entityState: EntityAlertState;
  distortionLevel: number;
  sanity: number;
  killedBy: MonsterType | null;
  promptMessage: string | null;
  bestTimeSeconds: number | null;
  muted: boolean;
  sensitivity: number;
  isTouchDevice: boolean;
  touchControlsActive: boolean;
  // Multiplayer & Co-op
  coopLobbyOpen: boolean;
  isMultiplayer: boolean;
  roomCode: string | null;
  coopMembers: LobbyMember[];
  isDowned: boolean;
  downedTimer: number;
  reviveProgress: number;
  isReviving: boolean;
  proximityVoiceActive: boolean;
}
