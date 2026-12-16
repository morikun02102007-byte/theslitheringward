'use client';

import {
  AlertTriangle,
  BookOpen,
  DoorOpen,
  Gamepad2,
  Headphones,
  Home,
  Languages,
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
import { I18N } from '@/lib/game/i18n';
import { HudSnapshot } from '@/lib/game/types';
import { formatTimecode } from './VhsHud';

interface GameOverlaysProps {
  hud: HudSnapshot;
  onStart: () => void;
  onContinue: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnMenu: () => void;
  onToggleMute: () => void;
  onToggleLanguage: () => void;
  onToggleTouchControls: (enabled: boolean) => void;
  onSensitivityChange: (value: number) => void;
  onCycleDifficulty: () => void;
  onCycleGraphics: () => void;
  onUnlockMenuAudio: () => void;
  onUiHover: () => void;
}

export default function GameOverlays({
  hud,
  onStart,
  onContinue,
  onResume,
  onRestart,
  onReturnMenu,
  onToggleMute,
  onToggleLanguage,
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

  const t = I18N[hud.language];
  const isMenuOrStarting = hud.phase === 'menu' || hud.phase === 'starting';

  return (
    <div
      onPointerDown={() => {
        if (isMenuOrStarting) onUnlockMenuAudio();
      }}
      onKeyDown={() => {
        if (isMenuOrStarting) onUnlockMenuAudio();
      }}
      className={`fixed inset-0 z-20 overflow-y-auto ${
        isMenuOrStarting
          ? 'flex flex-col justify-between p-3 sm:p-6 lg:p-10 bg-gradient-to-r from-[#040709]/95 via-[#040709]/65 to-transparent'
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
          className={`relative w-full min-h-full flex flex-col justify-between gap-2 sm:gap-5 ${
            hud.phase === 'starting' ? 'pointer-events-none' : ''
          }`}
        >
          {/* Top Bar: Archive Tag (Left) + Headphones, Language [VN/EN], & Audio (Right) */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 shrink-0">
            <div className="space-y-0.5">
              <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.22em] text-[#8ab4c2]/80 uppercase vhs-menu-flicker">
                {t.menu.archiveTag}
              </div>
              {hud.bestTimeSeconds !== null && (
                <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.18em] text-emerald-400/90 tabular-nums uppercase">
                  {t.menu.fastestEscape} · {formatTimecode(hud.bestTimeSeconds)}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <div className="hidden md:flex items-center gap-2 font-mono text-[10px] lg:text-[11px] tracking-[0.16em] text-[#d8e6ea]/75 uppercase mr-1">
                <Headphones className="w-3.5 h-3.5 text-amber-400/85 shrink-0" aria-hidden="true" />
                <span>{t.menu.headphones}</span>
              </div>

              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={onToggleLanguage}
                className="min-h-[36px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 bg-[#090e12]/65 hover:bg-[#0f171d]/85 border border-[#d8f3ff]/18 hover:border-cyan-300/45 text-[#d8e6ea] font-mono text-[10px] sm:text-[11px] tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                aria-label="Switch language VN / EN"
              >
                <Languages className="w-3.5 h-3.5 text-cyan-300/85" aria-hidden="true" />
                <span>
                  <span className={hud.language === 'vi' ? 'text-amber-300 font-semibold' : 'opacity-50'}>
                    VN
                  </span>
                  <span className="mx-1 opacity-40">/</span>
                  <span className={hud.language === 'en' ? 'text-amber-300 font-semibold' : 'opacity-50'}>
                    EN
                  </span>
                </span>
              </button>

              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={onToggleMute}
                className="min-h-[36px] sm:min-h-[40px] inline-flex items-center gap-2 px-2.5 sm:px-3 py-1 bg-[#090e12]/65 hover:bg-[#0f171d]/85 border border-[#d8f3ff]/18 hover:border-[#d8f3ff]/45 text-[#d8e6ea] font-mono text-[10px] sm:text-[11px] tracking-[0.15em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                aria-label={hud.muted ? t.menu.audioOff : t.menu.audioOn}
              >
                {hud.muted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-red-400" aria-hidden="true" />
                    <span className="text-red-300">{t.menu.audioOff}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-amber-300/90" aria-hidden="true" />
                    <span>{t.menu.audioOn}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Left-Aligned Title & Horror Menu Stack */}
          <div className="my-auto max-w-2xl space-y-2 sm:space-y-4 py-1 sm:py-3">
            <div className="space-y-0.5 sm:space-y-1">
              <h1 className="font-display text-[clamp(1.75rem,4.2vw,3.75rem)] font-bold tracking-[0.04em] leading-[0.98] text-[#ebeef0] uppercase horror-title-glitch text-balance">
                {t.menu.mainTitle}
              </h1>
              <div className="font-mono text-[9px] sm:text-[11px] tracking-[0.26em] text-[#8ab4c2]/75 uppercase">
                {t.menu.subTitleTag}
              </div>
              <p className="font-mono text-[10px] sm:text-xs tracking-[0.16em] text-[#b4c8ce]/85 uppercase">
                {t.menu.tagline}
              </p>
            </div>

            {hud.touchControlsActive && isPortraitMobile && (
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 bg-[#0b1316]/85 border border-amber-400/30 font-mono text-[10px] sm:text-[11px] tracking-wider text-amber-200/90">
                <RotateCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.menu.portraitHint}</span>
              </div>
            )}

            <nav aria-label="Menu chính" className="flex flex-col items-start gap-1 sm:gap-2 w-full max-w-md">
              {/* 0. TIẾP TỤC / CONTINUE (if auto-save exists) */}
              {hud.hasSavedGame && (
                <button
                  type="button"
                  onMouseEnter={onUiHover}
                  onClick={onContinue}
                  className="group relative w-full min-h-[44px] sm:min-h-[52px] flex items-center justify-between gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 bg-[#091512]/72 hover:bg-[#0e221b]/88 border border-emerald-400/35 hover:border-emerald-300/75 text-left transition-all duration-150 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 sm:gap-3">
                    <span className="w-2.5 group-hover:w-4 h-[2px] bg-emerald-400 transition-all duration-150" />
                    <span className="flex flex-col">
                      <span className="font-display text-lg sm:text-2xl font-bold tracking-[0.12em] text-emerald-100 group-hover:text-white uppercase">
                        {t.menu.continueGame}
                      </span>
                      <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.14em] text-emerald-300/80 uppercase">
                        {t.menu.savedProgress(
                          hud.savedGeneratorsLit,
                          hud.totalGenerators,
                          formatTimecode(hud.savedElapsedSeconds)
                        )}
                      </span>
                    </span>
                  </span>
                  <Play
                    className="w-4 h-4 text-emerald-300/85 group-hover:text-emerald-200 group-hover:translate-x-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </button>
              )}

              {/* 1. CHƠI MỚI / NEW GAME */}
              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={onStart}
                className="group relative w-full min-h-[42px] sm:min-h-[48px] flex items-center justify-between px-3.5 sm:px-4 py-2 sm:py-2.5 bg-[#090e12]/55 hover:bg-[#1a0a0c]/75 border border-[#d8f3ff]/12 hover:border-red-500/55 text-left transition-all duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-2.5 sm:gap-3">
                  <span className="w-2.5 group-hover:w-4 h-[2px] bg-red-500 transition-all duration-150" />
                  <span className="font-display text-lg sm:text-2xl font-bold tracking-[0.12em] text-[#f0f3f4] group-hover:text-white uppercase">
                    {t.menu.newGame}
                  </span>
                </span>
                <Play
                  className="w-4 h-4 text-red-400/80 group-hover:text-red-400 group-hover:translate-x-0.5 transition-all shrink-0"
                  aria-hidden="true"
                />
              </button>

              {/* 2. ĐỘ KHÓ / DIFFICULTY */}
              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={onCycleDifficulty}
                className="group relative w-full min-h-[38px] sm:min-h-[44px] flex items-center justify-between gap-3 px-3.5 sm:px-4 py-1.5 sm:py-2 bg-[#090e12]/48 hover:bg-[#12191e]/75 border border-[#d8f3ff]/10 hover:border-amber-400/45 text-left transition-all duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-2.5 sm:gap-3">
                  <span className="w-0 group-hover:w-3.5 h-[2px] bg-amber-400 transition-all duration-150" />
                  <span className="font-mono text-xs sm:text-sm tracking-[0.16em] text-[#d6e4e8]/90 group-hover:text-white uppercase whitespace-nowrap">
                    {t.menu.difficulty}
                  </span>
                </span>
                <span
                  className={`font-mono text-xs tracking-[0.14em] font-semibold whitespace-nowrap ${
                    hud.difficulty === 'nightmare' ? 'text-red-400' : 'text-amber-300/90'
                  }`}
                >
                  {t.menu.difficultyLabels[hud.difficulty]}
                </span>
              </button>

              {/* 3. ĐỒ HỌA / GRAPHICS & RAY TRACING */}
              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={onCycleGraphics}
                className="group relative w-full min-h-[38px] sm:min-h-[44px] flex items-center justify-between gap-3 px-3.5 sm:px-4 py-1.5 sm:py-2 bg-[#090e12]/48 hover:bg-[#12191e]/75 border border-[#d8f3ff]/10 hover:border-amber-400/45 text-left transition-all duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-2.5 sm:gap-3">
                  <span className="w-0 group-hover:w-3.5 h-[2px] bg-amber-400 transition-all duration-150" />
                  <span className="font-mono text-xs sm:text-sm tracking-[0.16em] text-[#d6e4e8]/90 group-hover:text-white uppercase whitespace-nowrap">
                    {t.menu.graphics} / RT
                  </span>
                </span>
                <span className="font-mono text-xs tracking-[0.12em] text-[#98d5e4] whitespace-nowrap">
                  {hud.graphicsQuality === 'ultra'
                    ? 'RAY TRACING: BẬT'
                    : hud.graphicsQuality === 'balanced'
                      ? 'CÂN BẰNG (RT TẮT)'
                      : 'MƯỢT (RT TẮT)'}
                </span>
              </button>

              {/* 4. HƯỚNG DẪN SINH TỒN / SURVIVAL GUIDE */}
              <button
                type="button"
                onMouseEnter={onUiHover}
                onClick={() => {
                  onUnlockMenuAudio();
                  setGuideOpen(true);
                }}
                className="group relative w-full min-h-[38px] sm:min-h-[44px] flex items-center justify-between gap-3 px-3.5 sm:px-4 py-1.5 sm:py-2 bg-[#090e12]/48 hover:bg-[#12191e]/75 border border-[#d8f3ff]/10 hover:border-amber-400/45 text-left transition-all duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-2.5 sm:gap-3">
                  <span className="w-0 group-hover:w-3.5 h-[2px] bg-amber-400 transition-all duration-150" />
                  <span className="font-mono text-xs sm:text-sm tracking-[0.16em] text-[#d6e4e8]/90 group-hover:text-white uppercase">
                    {t.menu.guide}
                  </span>
                </span>
                <BookOpen
                  className="w-4 h-4 text-[#9cb8c0]/70 group-hover:text-amber-300 transition-colors shrink-0"
                  aria-hidden="true"
                />
              </button>
            </nav>
          </div>

          {/* Bottom Bar: Mobile Headphones note + Objective + Quick Touch Mode toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 pt-1 border-t border-[#d8f3ff]/10 sm:border-0">
            <div className="flex md:hidden items-center gap-2 font-mono text-[9px] sm:text-[10px] tracking-[0.14em] text-[#d8e6ea]/75 uppercase">
              <Headphones className="w-3.5 h-3.5 text-amber-400/85 shrink-0" aria-hidden="true" />
              <span>{t.menu.headphones}</span>
            </div>

            <p className="hidden md:block font-mono text-[10px] sm:text-[11px] tracking-[0.16em] text-[#8fa7ae]/70 uppercase">
              {hud.difficulty === 'nightmare' ? t.menu.nightmareObjective : t.menu.normalObjective}
            </p>

            <button
              type="button"
              onMouseEnter={onUiHover}
              onClick={() => onToggleTouchControls(!hud.touchControlsActive)}
              className={`min-h-[34px] sm:min-h-[38px] inline-flex items-center gap-2 px-2.5 sm:px-3 py-1 border font-mono text-[10px] sm:text-[11px] tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                hud.touchControlsActive
                  ? 'border-amber-300/45 bg-[#0d161a]/75 text-amber-200'
                  : 'border-[#d8f3ff]/14 bg-[#090e12]/55 hover:border-[#d8f3ff]/35 text-[#b9ccd2]/80'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{hud.touchControlsActive ? t.menu.touchOn : t.menu.touchOff}</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* HƯỚNG DẪN SINH TỒN / SURVIVAL GUIDE MODAL */}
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
                  <div className="font-mono text-[11px] tracking-[0.22em] text-red-400/90 uppercase">
                    {t.guide.kicker}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-[#eef4f6] uppercase">
                    {t.guide.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-[#d8f3ff]/20 hover:border-[#d8f3ff]/50 text-[#d8e6ea] cursor-pointer"
                  aria-label={t.guide.close}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-3 px-4 py-3 bg-[#1a0a0c]/75 border border-red-500/35 font-mono text-xs tracking-[0.14em] text-red-200 uppercase">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                <span>{t.guide.zeroHudWarning}</span>
              </div>

              <p className="text-sm text-[#cde0e5]/85 leading-relaxed">{t.guide.story}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* PC Controls */}
                <div className="border border-[#d8f3ff]/12 bg-[#070b0d] p-4 space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs tracking-[0.16em] text-[#9be2f2] uppercase">
                    <Monitor className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.guide.pcTitle}</span>
                  </div>
                  <dl className="space-y-1.5 font-mono text-xs">
                    {t.guide.pcControls.map(([key, action]) => (
                      <div key={key} className="flex justify-between gap-2">
                        <dt className="text-[#e8f4f7] whitespace-nowrap">{key}</dt>
                        <dd className="text-[#9eb5bc] text-right">{action}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {/* Mobile Touch Controls */}
                <div className="border border-[#d8f3ff]/12 bg-[#070b0d] p-4 space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs tracking-[0.16em] text-amber-300/90 uppercase">
                    <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.guide.mobileTitle}</span>
                  </div>
                  <dl className="space-y-1.5 font-mono text-xs">
                    {t.guide.mobileControls.map(([gesture, action]) => (
                      <div key={gesture} className="flex justify-between gap-2">
                        <dt className="text-[#e8f4f7] whitespace-nowrap">{gesture}</dt>
                        <dd className="text-[#9eb5bc] text-right">{action}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#d8f3ff]/12">
                <button
                  type="button"
                  onClick={() => onToggleTouchControls(!hud.touchControlsActive)}
                  className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 border border-[#d8f3ff]/20 hover:border-[#d8f3ff]/45 font-mono text-xs text-[#d8f3ff] cursor-pointer whitespace-nowrap"
                >
                  <Gamepad2 className="w-4 h-4 text-[#9be2f2]" aria-hidden="true" />
                  <span>
                    {t.guide.touchToggleLabel}:{' '}
                    {hud.touchControlsActive ? t.guide.enabled : t.guide.disabled}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="min-h-[40px] px-6 py-2 bg-[#d8e8ec] hover:bg-white text-[#070b0d] font-mono text-xs font-semibold tracking-[0.18em] uppercase cursor-pointer whitespace-nowrap"
                >
                  {t.guide.close}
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
              <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.pause.headerTitle}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatTimecode(hud.elapsedSeconds)}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-[#e8f6f9] uppercase">
              {t.pause.title}
            </h2>
            <p className="text-sm text-[#cde2e6]/75">
              {t.pause.keysLabel}: {hud.generatorsLit} / {hud.totalGenerators} ·{' '}
              {t.hud.itemNames.masterKey}: {hud.hasMasterKey ? '✓' : '—'} ·{' '}
              <span className={hud.difficulty === 'nightmare' ? 'text-red-400' : 'text-amber-300'}>
                {t.menu.difficultyLabels[hud.difficulty]}
              </span>
            </p>
          </div>

          <div className="space-y-3 border-y border-[#d8f3ff]/12 py-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between font-mono text-xs text-[#d8f3ff]/80">
                <label htmlFor="mouse-sens">{t.pause.sensitivityLabel}</label>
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
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 border border-[#d8f3ff]/15 hover:border-[#d8f3ff]/35 font-mono text-xs text-[#d8f3ff] transition-colors cursor-pointer whitespace-nowrap"
              >
                {hud.muted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                    <span className="text-red-400">{t.pause.audioOff}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-[#9be2f2] shrink-0" aria-hidden="true" />
                    <span className="text-[#9be2f2]">{t.pause.audioOn}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleTouchControls(!hud.touchControlsActive)}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 border border-[#d8f3ff]/15 hover:border-[#d8f3ff]/35 font-mono text-xs text-[#d8f3ff] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Gamepad2 className="w-4 h-4 text-[#9be2f2] shrink-0" aria-hidden="true" />
                <span>
                  {t.pause.touchLabel}: {hud.touchControlsActive ? t.mobile.on : t.mobile.off}
                </span>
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
              <span>{t.pause.resume}</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#d8f3ff]/20 hover:border-[#d8f3ff]/45 text-[#d8f3ff] font-mono text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.pause.restart}</span>
              </button>
              <button
                type="button"
                onClick={onReturnMenu}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#d8f3ff]/20 hover:border-[#d8f3ff]/45 text-[#d8f3ff] font-mono text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.pause.mainMenu}</span>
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
              <Skull className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.gameover.tag}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-red-100 uppercase">
              {t.gameover.title}
            </h2>
            <p className="text-sm text-red-200/75">
              {hud.killedBy === 'eel'
                ? t.gameover.killedByEel
                : hud.killedBy === 'shark'
                  ? t.gameover.killedByShark
                  : t.gameover.killedByCentipede}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 font-mono text-xs border-y border-red-500/20 py-4">
            <div>
              <div className="text-red-300/60">{t.gameover.survivalTime}</div>
              <div className="mt-1 text-base font-semibold tabular-nums text-red-100">
                {formatTimecode(hud.elapsedSeconds)}
              </div>
            </div>
            <div>
              <div className="text-red-300/60">{t.gameover.keysCollected}</div>
              <div className="mt-1 text-base font-semibold tabular-nums text-red-100">
                {hud.generatorsLit} / {hud.totalGenerators} · {hud.hasMasterKey ? 'K✓' : 'K—'}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onRestart}
              className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-red-600 hover:bg-red-500 text-white font-mono text-xs font-semibold tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap uppercase"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>{t.gameover.retry}</span>
            </button>
            <button
              type="button"
              onClick={onReturnMenu}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 border border-red-400/30 hover:border-red-400/60 text-red-100 font-mono text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>{t.gameover.menu}</span>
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
              <DoorOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.victory.tag}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-emerald-50 uppercase">
              {t.victory.title}
            </h2>
            <p className="text-sm text-emerald-100/80">{t.victory.subtitle}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 font-mono text-xs border-y border-emerald-500/20 py-4">
            <div>
              <div className="text-emerald-300/65">{t.victory.escapeTime}</div>
              <div className="mt-1 text-base font-semibold tabular-nums text-emerald-100">
                {formatTimecode(hud.elapsedSeconds)}
              </div>
            </div>
            <div>
              <div className="text-emerald-300/65">{t.victory.bestTime}</div>
              <div className="mt-1 text-base font-semibold tabular-nums text-emerald-300">
                {hud.bestTimeSeconds !== null ? formatTimecode(hud.bestTimeSeconds) : '--:--:--'}
              </div>
            </div>
            <div>
              <div className="text-emerald-300/65">{t.victory.brainRemaining}</div>
              <div className="mt-1 text-base font-semibold tabular-nums text-emerald-100">
                {Math.round(hud.sanity)}%
              </div>
            </div>
            <div>
              <div className="text-emerald-300/65">{t.victory.itemsFound}</div>
              <div className="mt-1 text-base font-semibold tabular-nums text-emerald-100">
                {hud.itemsCollectedCount}
              </div>
            </div>
          </div>

          <p className="font-mono text-[11px] tracking-[0.14em] text-emerald-300/60 text-center uppercase">
            {t.victory.creditsLine}
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onRestart}
              className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-[#051208] font-mono text-xs font-semibold tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap uppercase"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>{t.victory.playAgain}</span>
            </button>
            <button
              type="button"
              onClick={onReturnMenu}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 border border-emerald-400/30 hover:border-emerald-400/60 text-emerald-100 font-mono text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>{t.victory.menu}</span>
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
