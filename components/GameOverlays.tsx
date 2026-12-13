'use client';

import {
  AlertTriangle,
  BookOpen,
  DoorOpen,
  Gamepad2,
  Headphones,
  Home,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Skull,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { DifficultyMode, GraphicsQuality, HudSnapshot } from '@/lib/game/types';
import { formatTimecode } from './VhsHud';

interface GameOverlaysProps {
  hud: HudSnapshot;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnMenu: () => void;
  onToggleMute: () => void;
  onToggleTouchControls: (enabled: boolean) => void;
  onSensitivityChange: (value: number) => void;
  onCycleDifficulty: () => void;
  onCycleGraphics: () => void;
  onUnlockMenuAudio: () => void;
  onUiHover: () => void;
}

const GRAPHICS_LABEL: Record<GraphicsQuality, string> = {
  performance: 'PERFORMANCE',
  balanced: 'BALANCED',
  ultra: 'UE5 ULTRA',
};

const DIFFICULTY_LABEL: Record<DifficultyMode, string> = {
  normal: 'NORMAL',
  nightmare: 'NIGHTMARE',
};

export default function GameOverlays({
  hud,
  onStart,
  onResume,
  onRestart,
  onReturnMenu,
  onToggleMute,
  onToggleTouchControls,
  onSensitivityChange,
  onCycleDifficulty,
  onCycleGraphics,
  onUnlockMenuAudio,
  onUiHover,
}: GameOverlaysProps) {
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    const check = () => {
      setIsPortraitMobile(window.innerWidth < 640 && window.innerHeight > window.innerWidth);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Unmount ALL menu & overlay DOM when gameplay or jumpscare runs (100% Zero-HUD)
  if (hud.phase === 'playing' || hud.phase === 'jumpscare') {
    return null;
  }

  const isMenuOrStarting = hud.phase === 'menu' || hud.phase === 'starting';

  return (
    <div
      onPointerDown={() => {
        if (isMenuOrStarting) onUnlockMenuAudio();
      }}
      onKeyDown={() => {
        if (isMenuOrStarting) onUnlockMenuAudio();
      }}
      className={`fixed inset-0 z-20 ${
        isMenuOrStarting
          ? 'flex flex-col justify-between p-5 sm:p-10 lg:p-14 bg-gradient-to-r from-[#040709]/92 via-[#040709]/52 to-transparent'
          : 'flex items-center justify-center p-4 sm:p-8 bg-[#050809]/84 backdrop-blur-[2px]'
      }`}
      style={{ touchAction: 'auto' }}
    >
      {/* 1. AAA LIVE-3D HORROR MAIN MENU */}
      {isMenuOrStarting && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: hud.phase === 'starting' ? 0 : 1 }}
          transition={{ duration: hud.phase === 'starting' ? 0.55 : 0.4, ease: [0.16, 1, 0.3, 1] }}
          className={`relative w-full h-full flex flex-col justify-between ${
            hud.phase === 'starting' ? 'pointer-events-none' : ''
          }`}
        >
          {/* Top Bar: Archive Tag (Left) + Audio & Headphones Marker (Right) */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="font-mono text-[11px] tracking-[0.26em] text-[#8ab4c2]/75 uppercase vhs-menu-flicker">
                FOUND FOOTAGE RECORDING · LEVEL WARD 09
              </div>
              {hud.bestTimeSeconds !== null && (
                <div className="font-mono text-[11px] tracking-[0.2em] text-emerald-400/90 tabular-nums uppercase">
                  FASTEST ESCAPE · {formatTimecode(hud.bestTimeSeconds)}
                </div>
              )}
            </div>

            <div className="flex items-center gap-4 sm:gap-5">
              <div className="hidden sm:flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-[#d8e6ea]/70 uppercase">
                <Headphones className="w-3.5 h-3.5 text-amber-400/85" aria-hidden="true" />
                <span>HEADPHONES RECOMMENDED</span>
              </div>

              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={onToggleMute}
                className="min-h-[40px] inline-flex items-center gap-2 px-3 py-1.5 bg-[#090e12]/60 hover:bg-[#0f171d]/80 border border-[#d8f3ff]/15 hover:border-[#d8f3ff]/40 text-[#d8e6ea] font-mono text-[11px] tracking-[0.18em] transition-colors cursor-pointer"
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              >
                {hud.muted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-red-400" aria-hidden="true" />
                    <span className="text-red-300">MUTED</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-amber-300/90" aria-hidden="true" />
                    <span>AUDIO</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Left-Aligned Title & Horror Menu Stack */}
          <div className="my-auto max-w-xl space-y-8 sm:space-y-10 py-6">
            <div className="space-y-2.5">
              <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-[0.06em] leading-[0.94] text-[#ebeef0] uppercase horror-title-glitch text-balance">
                THE SLITHERING WARD
              </h1>
              <p className="font-mono text-xs sm:text-sm tracking-[0.28em] text-[#b4c8ce]/80 uppercase">
                STAY QUIET • DON&apos;T LOOK DOWN
              </p>
            </div>

            {hud.touchControlsActive && isPortraitMobile && (
              <div className="inline-flex items-center gap-2 px-3 py-2 bg-[#0b1316]/85 border border-amber-400/30 font-mono text-[11px] tracking-wider text-amber-200/90">
                <RotateCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>LANDSCAPE RECOMMENDED FOR DUAL-THUMB PLAY</span>
              </div>
            )}

            <nav aria-label="Main Menu" className="flex flex-col items-start gap-1.5 sm:gap-2">
              {/* 1. NEW GAME */}
              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={onStart}
                className="group relative w-full max-w-sm min-h-[48px] flex items-center justify-between px-4 py-3 bg-[#090e12]/55 hover:bg-[#1a0a0c]/70 border border-[#d8f3ff]/12 hover:border-red-500/55 text-left transition-all duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <span className="w-2.5 group-hover:w-5 h-[2px] bg-red-500 transition-all duration-150" />
                  <span className="font-display text-xl sm:text-2xl font-bold tracking-[0.14em] text-[#f0f3f4] group-hover:text-white uppercase">
                    NEW GAME
                  </span>
                </span>
                <Play
                  className="w-4 h-4 text-red-400/80 group-hover:text-red-400 group-hover:translate-x-0.5 transition-all"
                  aria-hidden="true"
                />
              </button>

              {/* 2. DIFFICULTY */}
              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={onCycleDifficulty}
                className="group relative w-full max-w-sm min-h-[46px] flex items-center justify-between px-4 py-2.5 bg-[#090e12]/48 hover:bg-[#12191e]/75 border border-[#d8f3ff]/10 hover:border-amber-400/45 text-left transition-all duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <span className="w-0 group-hover:w-4 h-[2px] bg-amber-400 transition-all duration-150" />
                  <span className="font-mono text-xs sm:text-sm tracking-[0.2em] text-[#d6e4e8]/90 group-hover:text-white uppercase">
                    DIFFICULTY
                  </span>
                </span>
                <span
                  className={`font-mono text-xs tracking-[0.18em] font-semibold ${
                    hud.difficulty === 'nightmare' ? 'text-red-400' : 'text-amber-300/90'
                  }`}
                >
                  {DIFFICULTY_LABEL[hud.difficulty]}
                </span>
              </button>

              {/* 3. GRAPHICS */}
              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={onCycleGraphics}
                className="group relative w-full max-w-sm min-h-[46px] flex items-center justify-between px-4 py-2.5 bg-[#090e12]/48 hover:bg-[#12191e]/75 border border-[#d8f3ff]/10 hover:border-amber-400/45 text-left transition-all duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <span className="w-0 group-hover:w-4 h-[2px] bg-amber-400 transition-all duration-150" />
                  <span className="font-mono text-xs sm:text-sm tracking-[0.2em] text-[#d6e4e8]/90 group-hover:text-white uppercase">
                    GRAPHICS
                  </span>
                </span>
                <span className="font-mono text-xs tracking-[0.16em] text-[#98d5e4]">
                  {GRAPHICS_LABEL[hud.graphicsQuality]}
                </span>
              </button>

              {/* 4. CONTROLS / SURVIVAL GUIDE */}
              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={() => {
                  onUnlockMenuAudio();
                  setGuideOpen(true);
                }}
                className="group relative w-full max-w-sm min-h-[46px] flex items-center justify-between px-4 py-2.5 bg-[#090e12]/48 hover:bg-[#12191e]/75 border border-[#d8f3ff]/10 hover:border-amber-400/45 text-left transition-all duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <span className="w-0 group-hover:w-4 h-[2px] bg-amber-400 transition-all duration-150" />
                  <span className="font-mono text-xs sm:text-sm tracking-[0.2em] text-[#d6e4e8]/90 group-hover:text-white uppercase">
                    CONTROLS &amp; SURVIVAL GUIDE
                  </span>
                </span>
                <BookOpen
                  className="w-4 h-4 text-[#9cb8c0]/70 group-hover:text-amber-300 transition-colors"
                  aria-hidden="true"
                />
              </button>
            </nav>
          </div>

          {/* Bottom Bar: Mobile Headphones note + Quick Touch Mode toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex sm:hidden items-center gap-2 font-mono text-[10px] tracking-[0.18em] text-[#d8e6ea]/75 uppercase">
              <Headphones className="w-3.5 h-3.5 text-amber-400/85" aria-hidden="true" />
              <span>HEADPHONES RECOMMENDED</span>
            </div>

            <p className="hidden sm:block font-mono text-[11px] tracking-[0.18em] text-[#8fa7ae]/65 uppercase">
              {hud.difficulty === 'nightmare'
                ? 'NIGHTMARE · SCARCE BATTERIES · HYPER-AGGRESSIVE HUNTERS'
                : 'RECOVER 5 KEYS & TAPES · REACH THE SOUTH ELEVATOR'}
            </p>

            <button
              type="button"
              onMouseEnter={onUiHover}
              onClick={() => onToggleTouchControls(!hud.touchControlsActive)}
              className={`min-h-[38px] inline-flex items-center gap-2 px-3 py-1.5 border font-mono text-[11px] tracking-[0.16em] transition-colors cursor-pointer ${
                hud.touchControlsActive
                  ? 'border-amber-300/45 bg-[#0d161a]/75 text-amber-200'
                  : 'border-[#d8f3ff]/14 bg-[#090e12]/55 hover:border-[#d8f3ff]/35 text-[#b9ccd2]/80'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>TOUCH {hud.touchControlsActive ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* CONTROLS / SURVIVAL GUIDE MODAL */}
      <AnimatePresence>
        {isMenuOrStarting && guideOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setGuideOpen(false)}
            className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[88dvh] overflow-y-auto bg-[#0a0f12] border border-[#d8f3ff]/20 p-5 sm:p-8 space-y-6"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#d8f3ff]/12 pb-4">
                <div className="space-y-1">
                  <div className="font-mono text-[11px] tracking-[0.24em] text-red-400/90 uppercase">
                    SURVIVAL BRIEFING
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-[#eef4f6] uppercase">
                    THE SLITHERING WARD
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-[#d8f3ff]/20 hover:border-[#d8f3ff]/50 text-[#d8e6ea] cursor-pointer"
                  aria-label="Close survival guide"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-3 px-4 py-3 bg-[#1a0a0c]/75 border border-red-500/35 font-mono text-xs tracking-[0.18em] text-red-200 uppercase">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                <span>NO HUD. LISTEN TO YOUR SURROUNDINGS.</span>
              </div>

              <p className="text-sm text-[#cde0e5]/80 leading-relaxed">
                You awaken empty-handed inside the Reception Lobby. Search the desk for a flashlight,
                collect 5 Old Keys &amp; Cassette Tapes across the wards, and throw Glass Bottles or
                Erasers to lure away the Leviathan Eel and Twisted Nurse before reaching the South
                Elevator.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* PC Controls */}
                <div className="border border-[#d8f3ff]/12 bg-[#070b0d] p-4 space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-[#9be2f2] uppercase">
                    <Monitor className="w-4 h-4" aria-hidden="true" />
                    <span>PC KEYBOARD &amp; MOUSE</span>
                  </div>
                  <dl className="space-y-1.5 font-mono text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">W A S D</dt>
                      <dd className="text-[#9eb5bc]">Move</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">SHIFT</dt>
                      <dd className="text-[#9eb5bc]">Sprint (Draws Nurse)</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">C</dt>
                      <dd className="text-[#9eb5bc]">Crouch / Hide Behind Cover</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">F</dt>
                      <dd className="text-[#9eb5bc]">Flashlight Toggle</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">E / LEFT CLICK</dt>
                      <dd className="text-[#9eb5bc]">Pick Up / Q-E Peek</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">G / RIGHT CLICK</dt>
                      <dd className="text-[#9eb5bc]">Throw Distraction</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">TAB / 1–4</dt>
                      <dd className="text-[#9eb5bc]">Bag &amp; Battery Reload</dd>
                    </div>
                  </dl>
                </div>

                {/* Mobile Touch Controls */}
                <div className="border border-[#d8f3ff]/12 bg-[#070b0d] p-4 space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-amber-300/90 uppercase">
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                    <span>MOBILE TOUCH GESTURES</span>
                  </div>
                  <dl className="space-y-1.5 font-mono text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">LEFT THUMB</dt>
                      <dd className="text-[#9eb5bc]">Move &amp; Outer-Ring Sprint</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">RIGHT DRAG</dt>
                      <dd className="text-[#9eb5bc]">Look Around</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">DOUBLE TAP</dt>
                      <dd className="text-[#9eb5bc]">Flashlight Toggle</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">TWO-FINGER TAP</dt>
                      <dd className="text-[#9eb5bc]">Crouch / Hide</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">SWIPE UP BAG</dt>
                      <dd className="text-[#9eb5bc]">Inventory &amp; Battery</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#e8f4f7]">CENTER / EDGES</dt>
                      <dd className="text-[#9eb5bc]">Pick Up / Lean Peek</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#d8f3ff]/12">
                <button
                  type="button"
                  onClick={() => onToggleTouchControls(!hud.touchControlsActive)}
                  className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 border border-[#d8f3ff]/20 hover:border-[#d8f3ff]/45 font-mono text-xs text-[#d8f3ff] cursor-pointer"
                >
                  <Gamepad2 className="w-4 h-4 text-[#9be2f2]" aria-hidden="true" />
                  <span>TOUCH CONTROLS: {hud.touchControlsActive ? 'ENABLED' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="min-h-[40px] px-6 py-2 bg-[#d8e8ec] hover:bg-white text-[#070b0d] font-mono text-xs font-semibold tracking-[0.18em] uppercase cursor-pointer"
                >
                  CLOSE
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. PAUSE SCREEN */}
      {hud.phase === 'paused' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#0b1013]/95 border border-[#88c8d8]/25 p-5 sm:p-8 space-y-5"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-xs text-[#88c8d8]/80">
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              <span>THE SLITHERING WARD</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatTimecode(hud.elapsedSeconds)}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-[#e8f6f9] uppercase">
              Playback Paused
            </h2>
            <p className="text-sm text-[#cde2e6]/70">
              Keys &amp; Tapes recovered: {hud.fusesCollected} / {hud.totalFuses} ·{' '}
              <span className={hud.difficulty === 'nightmare' ? 'text-red-400' : 'text-amber-300'}>
                {DIFFICULTY_LABEL[hud.difficulty]}
              </span>
            </p>
          </div>

          <div className="space-y-3 border-y border-[#d8f3ff]/12 py-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between font-mono text-xs text-[#d8f3ff]/80">
                <label htmlFor="mouse-sens">LOOK SENSITIVITY</label>
                <span className="tabular-nums text-[#9be2f2]">{hud.sensitivity.toFixed(1)}x</span>
              </div>
              <input
                id="mouse-sens"
                type="range"
                min={0.4}
                max={2.0}
                step={0.1}
                value={hud.sensitivity}
                onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
                className="w-full accent-[#9be2f2] cursor-pointer h-6"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onToggleMute}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 border border-[#d8f3ff]/15 hover:border-[#d8f3ff]/35 font-mono text-xs text-[#d8f3ff] transition-colors cursor-pointer"
              >
                {hud.muted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-red-400" aria-hidden="true" />
                    <span className="text-red-400">MUTED</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-[#9be2f2]" aria-hidden="true" />
                    <span className="text-[#9be2f2]">AUDIO ON</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleTouchControls(!hud.touchControlsActive)}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 border border-[#d8f3ff]/15 hover:border-[#d8f3ff]/35 font-mono text-xs text-[#d8f3ff] transition-colors cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4 text-[#9be2f2]" aria-hidden="true" />
                <span>TOUCH {hud.touchControlsActive ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#9be2f2] hover:bg-[#b8ecf7] text-[#091214] font-mono font-semibold text-sm tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap uppercase"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>RESUME</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#d8f3ff]/20 hover:border-[#d8f3ff]/45 text-[#d8f3ff] font-mono text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>RESTART</span>
              </button>
              <button
                type="button"
                onClick={onReturnMenu}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#d8f3ff]/20 hover:border-[#d8f3ff]/45 text-[#d8f3ff] font-mono text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span>MAIN MENU</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* 3. GAME OVER */}
      {hud.phase === 'gameover' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#160b0b]/95 border border-red-500/40 p-5 sm:p-8 space-y-5"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs text-red-400">
              <Skull className="w-4 h-4" aria-hidden="true" />
              <span>THE SLITHERING WARD · TAPE RECOVERED</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-red-100 uppercase">
              Lost in The Ward
            </h2>
            <p className="text-sm text-red-200/70">
              {hud.killedBy === 'eel'
                ? 'The Leviathan Eel coiled around you and dragged you into the dark corridor.'
                : 'The Twisted Nurse silenced you with her surgical bone-saw before you could escape.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 font-mono text-xs border-y border-red-500/20 py-4">
            <div>
              <div className="text-red-300/60">SURVIVAL TIME</div>
              <div className="mt-1 text-base font-semibold tabular-nums text-red-100">
                {formatTimecode(hud.elapsedSeconds)}
              </div>
            </div>
            <div>
              <div className="text-red-300/60">KEYS COLLECTED</div>
              <div className="mt-1 text-base font-semibold tabular-nums text-red-100">
                {hud.fusesCollected} / {hud.totalFuses}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onRestart}
              className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-red-600 hover:bg-red-500 text-white font-mono text-xs font-semibold tracking-[0.18em] transition-colors cursor-pointer whitespace-nowrap uppercase"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>TRY AGAIN</span>
            </button>
            <button
              type="button"
              onClick={onReturnMenu}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 border border-red-400/30 hover:border-red-400/60 text-red-100 font-mono text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>MENU</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* 4. VICTORY SCREEN */}
      {hud.phase === 'escaped' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#0b130d]/95 border border-emerald-500/40 p-5 sm:p-8 space-y-5"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
              <DoorOpen className="w-4 h-4" aria-hidden="true" />
              <span>THE SLITHERING WARD · ESCAPE CONFIRMED</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-emerald-50 uppercase">
              Escaped The Ward
            </h2>
            <p className="text-sm text-emerald-100/75">
              All 5 Old Keys &amp; Tapes verified. You escaped the abandoned hospital wing alive.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 font-mono text-xs border-y border-emerald-500/20 py-4">
            <div>
              <div className="text-emerald-300/65">ESCAPE TIME</div>
              <div className="mt-1 text-base font-semibold tabular-nums text-emerald-100">
                {formatTimecode(hud.elapsedSeconds)}
              </div>
            </div>
            <div>
              <div className="text-emerald-300/65">BEST TIME</div>
              <div className="mt-1 text-base font-semibold tabular-nums text-emerald-300">
                {hud.bestTimeSeconds !== null ? formatTimecode(hud.bestTimeSeconds) : '--:--:--'}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onRestart}
              className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-[#051208] font-mono text-xs font-semibold tracking-[0.18em] transition-colors cursor-pointer whitespace-nowrap uppercase"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>PLAY AGAIN</span>
            </button>
            <button
              type="button"
              onClick={onReturnMenu}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 border border-emerald-400/30 hover:border-emerald-400/60 text-emerald-100 font-mono text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>MENU</span>
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
