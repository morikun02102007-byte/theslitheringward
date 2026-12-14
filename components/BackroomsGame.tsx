'use client';

import { AlertTriangle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackroomsEngine } from '@/lib/game/engine';
import { HudSnapshot } from '@/lib/game/types';
import GameOverlays from './GameOverlays';
import InventoryOverlay, { UsableInventoryKind } from './InventoryOverlay';
import MobileControls from './MobileControls';
import OrientationLockOverlay from './OrientationLockOverlay';
import StudioIntro from './StudioIntro';
import VhsHud from './VhsHud';

const INITIAL_HUD: HudSnapshot = {
  phase: 'menu',
  language: 'vi',
  difficulty: 'normal',
  graphicsQuality: 'ultra',
  transitionFade: 0,
  escapeWhiteFade: 0,
  elapsedSeconds: 0,
  hasFlashlight: false,
  flashlightOn: false,
  battery: 100,
  batteriesCount: 0,
  sedativesCount: 0,
  stamina: 100,
  exhausted: false,
  crouching: false,
  hidingInCover: false,
  leanDirection: 0,
  fusesCollected: 0,
  totalFuses: 3,
  generatorsLit: 0,
  totalGenerators: 3,
  hasMap: false,
  hasMasterKey: false,
  flaresCount: 0,
  bottlesCount: 0,
  erasersCount: 0,
  throwablesCount: 0,
  activeThrowableKind: 'bottle',
  inventoryOpen: false,
  mapOpen: false,
  curfewActive: false,
  curfewRemaining: 0,
  currentZone: 'hospital',
  hasSavedGame: false,
  savedGeneratorsLit: 0,
  savedElapsedSeconds: 0,
  interactPrompt: null,
  exitUnlocked: false,
  entityDistance: 50,
  entityState: 'patrol',
  distortionLevel: 0.08,
  sanity: 100,
  killedBy: null,
  promptMessage: null,
  bestTimeSeconds: null,
  muted: false,
  sensitivity: 1.0,
  isTouchDevice: false,
  touchControlsActive: false,
  itemsCollectedCount: 0,
  rayTracing: false,
  coopLobbyOpen: false,
  isMultiplayer: false,
  roomCode: null,
  coopMembers: [],
  isDowned: false,
  downedTimer: 0,
  reviveProgress: 0,
  isReviving: false,
  proximityVoiceActive: false,
};

export default function BackroomsGame() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BackroomsEngine | null>(null);
  const isInitializedRef = useRef(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const [orientationLocked, setOrientationLocked] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const evaluateOrientation = () => {
      const hasTouch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        Boolean(window.matchMedia?.('(pointer: coarse)').matches);
      const isMobileOrTabletUa =
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isCoarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
      const isMobileOrTablet =
        isMobileOrTabletUa ||
        isCoarsePointer ||
        (hasTouch && Math.max(window.innerWidth, window.innerHeight) <= 1366);

      const orientationType = window.screen?.orientation?.type ?? '';
      const isPortrait =
        window.innerHeight > window.innerWidth ||
        (orientationType.startsWith('portrait') && window.innerHeight >= window.innerWidth);

      setOrientationLocked(isMobileOrTablet && isPortrait);
    };

    evaluateOrientation();
    window.addEventListener('resize', evaluateOrientation);
    window.addEventListener('orientationchange', evaluateOrientation);
    window.screen?.orientation?.addEventListener?.('change', evaluateOrientation);

    return () => {
      window.removeEventListener('resize', evaluateOrientation);
      window.removeEventListener('orientationchange', evaluateOrientation);
      window.screen?.orientation?.removeEventListener?.('change', evaluateOrientation);
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setOrientationPaused(orientationLocked);
  }, [orientationLocked]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mount = canvasMountRef.current;
    if (!mount || isInitializedRef.current) return;

    isInitializedRef.current = true;
    let engine: BackroomsEngine | null = null;
    try {
      engine = new BackroomsEngine(
        mount,
        (snapshot) => setHud(snapshot),
        (errMsg) => setWebglError(errMsg)
      );
      engineRef.current = engine;
    } catch (err) {
      isInitializedRef.current = false;
      const msg =
        err instanceof Error
          ? err.message
          : 'WebGL is unavailable on this browser or device.';
      queueMicrotask(() => setWebglError(msg));
    }

    return () => {
      isInitializedRef.current = false;
      engineRef.current = null;
      engine?.dispose(true);
    };
  }, []);

  const handleCanvasClick = useCallback(() => {
    if (
      (hud.phase === 'playing' || hud.phase === 'escaping') &&
      !hud.touchControlsActive &&
      !hud.inventoryOpen
    ) {
      engineRef.current?.lockPointer();
    }
  }, [hud.inventoryOpen, hud.phase, hud.touchControlsActive]);

  const handleTouchMove = useCallback((x: number, y: number, sprinting: boolean) => {
    engineRef.current?.setTouchMove(x, y, sprinting);
  }, []);

  const handleTouchLook = useCallback((dx: number, dy: number) => {
    engineRef.current?.applyTouchLook(dx, dy);
  }, []);

  const handleTouchLean = useCallback((dir: -1 | 0 | 1) => {
    engineRef.current?.setTouchLean(dir);
  }, []);

  const handleToggleFlashlight = useCallback(() => {
    engineRef.current?.toggleFlashlight();
  }, []);

  const handleToggleCrouch = useCallback(() => {
    engineRef.current?.toggleCrouch();
  }, []);

  const handleInteract = useCallback(() => {
    engineRef.current?.interact();
  }, []);

  const handleThrow = useCallback(() => {
    engineRef.current?.throwDistraction();
  }, []);

  const handleToggleMap = useCallback(() => {
    engineRef.current?.toggleMap();
  }, []);

  const handleThrowFlare = useCallback(() => {
    engineRef.current?.throwFlare();
  }, []);

  const handleOpenInventory = useCallback(() => {
    engineRef.current?.openInventory();
  }, []);

  const handleCloseInventory = useCallback(() => {
    engineRef.current?.closeInventory();
  }, []);

  const handleUseInventoryItem = useCallback((kind: UsableInventoryKind) => {
    engineRef.current?.useInventoryItem(kind);
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  const handleIntroAudio = useCallback((fromGesture: boolean) => {
    if (fromGesture) {
      engineRef.current?.unlockAndPlayStudioIntro();
    } else {
      engineRef.current?.playStudioIntroIfUnlocked();
    }
  }, []);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  if (webglError) {
    return (
      <main className="w-screen h-screen bg-[#090d0c] text-[#d8f3ff] flex items-center justify-center p-6">
        <div className="max-w-md border border-red-500/35 bg-[#0e1513] p-6 space-y-3">
          <div className="flex items-center gap-2 font-mono text-xs text-red-400">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            <span>KHỞI TẠO ĐỒ HỌA THẤT BẠI</span>
          </div>
          <h1 className="font-display text-2xl font-bold">Không hỗ trợ WebGL</h1>
          <p className="text-sm text-[#d8f3ff]/75">{webglError}</p>
        </div>
      </main>
    );
  }

  return (
    <main
      className="relative w-screen h-[100dvh] overflow-hidden bg-[#090d0c]"
      style={{ touchAction: 'none' }}
    >
      <div
        ref={canvasMountRef}
        onClick={handleCanvasClick}
        className={`fixed inset-0 z-0 w-full h-full ${
          hud.touchControlsActive ? '' : 'cursor-crosshair'
        }`}
        style={{ touchAction: 'none' }}
      />

      <VhsHud hud={hud} />

      <InventoryOverlay
        hud={hud}
        onClose={handleCloseInventory}
        onUseItem={handleUseInventoryItem}
      />

      {hud.touchControlsActive &&
        (hud.phase === 'playing' || hud.phase === 'escaping') &&
        !hud.inventoryOpen && (
        <MobileControls
          language={hud.language}
          hasFlashlight={hud.hasFlashlight}
          flashlightOn={hud.flashlightOn}
          crouching={hud.crouching}
          mapOpen={hud.mapOpen}
          battery={hud.battery}
          leanDirection={hud.leanDirection}
          interactPrompt={hud.interactPrompt}
          throwablesCount={hud.throwablesCount}
          flaresCount={hud.flaresCount}
          onMove={handleTouchMove}
          onLook={handleTouchLook}
          onLean={handleTouchLean}
          onToggleFlashlight={handleToggleFlashlight}
          onToggleCrouch={handleToggleCrouch}
          onToggleMap={handleToggleMap}
          onInteract={handleInteract}
          onThrow={handleThrow}
          onThrowFlare={handleThrowFlare}
          onOpenInventory={handleOpenInventory}
          onPause={handlePause}
        />
      )}

      <GameOverlays
        hud={hud}
        onStart={() => engineRef.current?.startNewGame()}
        onContinue={() => engineRef.current?.continueSavedGame()}
        onResume={() => engineRef.current?.resumeGame()}
        onRestart={() => engineRef.current?.startNewGame()}
        onReturnMenu={() => engineRef.current?.returnToMenu()}
        onToggleMute={() => engineRef.current?.toggleMute()}
        onToggleLanguage={() => engineRef.current?.toggleLanguage()}
        onToggleTouchControls={(enabled) => engineRef.current?.setTouchControlsEnabled(enabled)}
        onSensitivityChange={(v) => engineRef.current?.setSensitivity(v)}
        onCycleDifficulty={() => engineRef.current?.cycleDifficulty()}
        onCycleGraphics={() => engineRef.current?.cycleGraphicsQuality()}
        onUnlockMenuAudio={() => engineRef.current?.unlockMenuAudio()}
        onUiHover={() => engineRef.current?.playUiHover()}
      />

      {hud.transitionFade > 0.005 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black pointer-events-none"
          style={{ opacity: Math.min(1, Math.max(0, hud.transitionFade)) }}
        />
      )}

      {hud.escapeWhiteFade > 0.005 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-[#f4f7f9] pointer-events-none"
          style={{ opacity: Math.min(1, Math.max(0, hud.escapeWhiteFade)) }}
        />
      )}

      {showIntro && (
        <StudioIntro
          language={hud.language}
          paused={orientationLocked}
          onTriggerAudio={handleIntroAudio}
          onComplete={handleIntroComplete}
        />
      )}

      <OrientationLockOverlay language={hud.language} visible={orientationLocked} />
    </main>
  );
}
