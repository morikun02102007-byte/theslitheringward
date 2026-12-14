export type GamePhase =
  | 'menu'
  | 'starting'
  | 'playing'
  | 'paused'
  | 'jumpscare'
  | 'gameover'
  | 'escaped';

export type DifficultyMode = 'normal' | 'nightmare';

export type GraphicsQuality = 'performance' | 'balanced' | 'ultra';

export type Language = 'vi' | 'en';

export type EntityAlertState = 'patrol' | 'investigate' | 'chase';

export type KillerKind = 'eel' | 'nurse' | 'shark';

export type WorldItemKind = 'flashlight' | 'battery' | 'key' | 'bottle' | 'eraser';

export interface HudSnapshot {
  phase: GamePhase;
  language: Language;
  difficulty: DifficultyMode;
  graphicsQuality: GraphicsQuality;
  transitionFade: number;
  elapsedSeconds: number;
  hasFlashlight: boolean;
  flashlightOn: boolean;
  battery: number;
  batteriesCount: number;
  stamina: number;
  exhausted: boolean;
  crouching: boolean;
  hidingInCover: boolean;
  leanDirection: -1 | 0 | 1;
  fusesCollected: number;
  totalFuses: number;
  throwablesCount: number;
  activeThrowableKind: 'bottle' | 'eraser';
  inventoryOpen: boolean;
  interactPrompt: string | null;
  exitUnlocked: boolean;
  entityDistance: number;
  entityState: EntityAlertState;
  distortionLevel: number;
  sanity: number;
  killedBy: KillerKind | null;
  promptMessage: string | null;
  bestTimeSeconds: number | null;
  muted: boolean;
  sensitivity: number;
  isTouchDevice: boolean;
  touchControlsActive: boolean;
}

export interface GridCoord {
  gx: number;
  gz: number;
}

export interface WorldPoint {
  x: number;
  z: number;
}

export interface PropCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  blocksSight: boolean;
}
