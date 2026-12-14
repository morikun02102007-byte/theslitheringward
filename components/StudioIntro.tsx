'use client';

import { Headphones } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { I18N } from '@/lib/game/i18n';
import { Language } from '@/lib/game/types';

interface StudioIntroProps {
  language?: Language;
  paused?: boolean;
  onTriggerAudio: (fromGesture: boolean) => void;
  onComplete: () => void;
}

const STAGE1_END_MS = 6500;
const STAGE2_SKIP_READY_MS = 8000; // 6500ms + 1500ms
const STAGE2_FADEOUT_START_MS = 11400;
const TOTAL_DURATION_MS = 12000;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Simulates an overhead fluorescent tube flickering to life in a pitch-black corridor (1.0s -> 3.0s).
 */
function getFluorescentFlicker(progress: number): number {
  const u = clamp01(progress);
  if (u < 0.05) return (u / 0.05) * 0.52;
  if (u < 0.1) return 0.06;
  if (u < 0.22) return 0.04;
  if (u < 0.27) return 0.84;
  if (u < 0.33) return 0.14;
  if (u < 0.39) return 0.92;
  if (u < 0.45) return 0.38;
  if (u < 0.54) return 0.48 + ((u - 0.45) / 0.09) * 0.38;
  if (u < 0.66) return 0.86;
  if (u < 0.71) return 0.68;
  if (u < 0.8) return 0.72 + ((u - 0.71) / 0.09) * 0.26;
  return 0.96 + ((u - 0.8) / 0.2) * 0.04;
}

export default function StudioIntro({
  language = 'vi',
  paused = false,
  onTriggerAudio,
  onComplete,
}: StudioIntroProps) {
  const t = I18N[language].intro;
  const prefersReducedMotion = useReducedMotion();
  const [elapsedMs, setElapsedMs] = useState(0);

  const elapsedRef = useRef(0);
  const completedRef = useRef(false);
  const audioTriggeredRef = useRef(false);
  const pausedRef = useRef(paused);
  const audioCallbackRef = useRef(onTriggerAudio);
  const completeCallbackRef = useRef(onComplete);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    audioCallbackRef.current = onTriggerAudio;
    completeCallbackRef.current = onComplete;
  }, [onTriggerAudio, onComplete]);

  const finishSequence = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    completeCallbackRef.current();
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTs: number | null = null;

    const loop = (now: number) => {
      if (completedRef.current) return;

      if (pausedRef.current) {
        lastTs = now;
        rafId = window.requestAnimationFrame(loop);
        return;
      }

      if (lastTs === null) {
        lastTs = now;
      }
      const dt = Math.min(80, Math.max(0, now - lastTs));
      lastTs = now;

      const nextElapsed = Math.min(TOTAL_DURATION_MS, elapsedRef.current + dt);
      elapsedRef.current = nextElapsed;
      setElapsedMs(nextElapsed);

      if (nextElapsed >= 1000 && !audioTriggeredRef.current) {
        audioTriggeredRef.current = true;
        audioCallbackRef.current(false);
      }

      if (nextElapsed >= TOTAL_DURATION_MS) {
        finishSequence();
        return;
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [finishSequence]);

  const handleAdvanceOrSkip = useCallback(() => {
    if (pausedRef.current || completedRef.current) return;

    audioTriggeredRef.current = true;
    audioCallbackRef.current(true);

    const cur = elapsedRef.current;
    if (cur < STAGE1_END_MS) {
      // Stage 1 skip: jump cleanly to Stage 2 (18+ Violence & Headphones Advisory)
      elapsedRef.current = STAGE1_END_MS;
      setElapsedMs(STAGE1_END_MS);
      return;
    }

    // Stage 2 skip: allow skipping into the Main Menu after 1.5s dwell
    if (cur >= STAGE2_SKIP_READY_MS && cur < STAGE2_FADEOUT_START_MS) {
      elapsedRef.current = STAGE2_FADEOUT_START_MS;
      setElapsedMs(STAGE2_FADEOUT_START_MS);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        if (pausedRef.current) return;
        e.preventDefault();
        e.stopPropagation();
        handleAdvanceOrSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleAdvanceOrSkip]);

  const sec = elapsedMs / 1000;
  const inStage1 = elapsedMs < STAGE1_END_MS;
  const inStage2 = elapsedMs >= STAGE1_END_MS;

  // Stage 1 timeline (0.0s - 6.5s)
  let stage1LogoOpacity = 0;
  let stage1Brightness = 1;
  let stage1SubtitleOpacity = 0;
  let stage1Scale = 1;

  if (sec >= 1.0 && sec < 3.0) {
    const p = (sec - 1.0) / 2.0;
    const flicker = prefersReducedMotion ? easeOutCubic(p) : getFluorescentFlicker(p);
    stage1LogoOpacity = flicker;
    stage1Brightness = 0.72 + flicker * 0.34;
    stage1SubtitleOpacity = sec >= 2.25 ? easeOutCubic((sec - 2.25) / 0.75) * 0.92 : 0;
  } else if (sec >= 3.0 && sec < 5.2) {
    const microShimmer = prefersReducedMotion ? 1 : 0.96 + Math.sin(sec * 23) * 0.03;
    stage1LogoOpacity = microShimmer;
    stage1Brightness = 1.02;
    stage1SubtitleOpacity = 1;
  } else if (sec >= 5.2 && sec < 6.5) {
    const fadeOut = 1 - clamp01((sec - 5.2) / 1.3);
    const easedFade = fadeOut * fadeOut;
    stage1LogoOpacity = easedFade;
    stage1Brightness = 0.65 + easedFade * 0.35;
    stage1SubtitleOpacity = easedFade;
  }

  if (!prefersReducedMotion && sec >= 1.0) {
    const zoomP = clamp01((sec - 1.0) / 4.2);
    stage1Scale = 0.94 + zoomP * 0.1; // 0.94 -> 1.04
  }

  // Stage 2 timeline (6.5s - 12.0s)
  const advSec = Math.max(0, sec - 6.5);
  let advisoryOpacity = 0;
  if (inStage2) {
    if (advSec < 0.95) {
      advisoryOpacity = easeOutCubic(advSec / 0.95);
    } else if (advSec < 4.35) {
      advisoryOpacity = 1;
    } else if (advSec < 4.95) {
      advisoryOpacity = 1 - clamp01((advSec - 4.35) / 0.6);
    } else {
      advisoryOpacity = 0;
    }
  }

  // Master pitch-black curtain fades out cleanly into the 3D Main Menu over the final 0.6s (11.4s -> 12.0s)
  const backdropOpacity =
    elapsedMs >= STAGE2_FADEOUT_START_MS
      ? 1 - clamp01((elapsedMs - STAGE2_FADEOUT_START_MS) / (TOTAL_DURATION_MS - STAGE2_FADEOUT_START_MS))
      : 1;

  const showSkipHint =
    (inStage1 && sec >= 1.6 && sec < 5.2) ||
    (inStage2 && elapsedMs >= STAGE2_SKIP_READY_MS && elapsedMs < STAGE2_FADEOUT_START_MS);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={
        inStage1
          ? 'WebGLBros studio intro. Click, tap, or press Space or Enter to skip to advisory.'
          : '18+ horror advisory. Click, tap, or press Space or Enter to continue.'
      }
      onPointerDown={handleAdvanceOrSkip}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#000000] px-6 select-none cursor-pointer focus:outline-none"
      style={{
        opacity: backdropOpacity,
        touchAction: 'manipulation',
      }}
    >
      {/* Subtle overhead fluorescent cone + crimson vignette over pure #000000 */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background: inStage1
            ? `radial-gradient(ellipse at 50% 42%, rgba(203, 224, 240, ${
                0.08 * stage1LogoOpacity
              }) 0%, rgba(153, 27, 27, ${0.09 * stage1LogoOpacity}) 34%, rgba(0, 0, 0, 0) 68%)`
            : `radial-gradient(circle at 50% 48%, rgba(153, 27, 27, ${
                0.11 * advisoryOpacity
              }) 0%, rgba(12, 18, 26, ${0.05 * advisoryOpacity}) 38%, rgba(0, 0, 0, 0) 70%)`,
        }}
      />

      {/* Faint 35mm film grain texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-[-6%] opacity-[0.085] mix-blend-screen studio-film-grain"
      />

      {/* STAGE 1: WebGLBros Extended Studio Reveal (0.0s - 6.5s) */}
      {inStage1 && (
        <div
          className="relative z-10 flex flex-col items-center text-center will-change-transform"
          style={{
            opacity: stage1LogoOpacity,
            transform: `scale(${stage1Scale.toFixed(4)})`,
            filter: `brightness(${stage1Brightness.toFixed(3)})`,
          }}
        >
          <div className="studio-chromatic-shimmer">
            <span className="font-sans text-4xl sm:text-6xl md:text-7xl font-bold tracking-[-0.02em] leading-none">
              <span className="text-[#e2e8f0]">WebGL</span>
              <span className="text-[#991b1b] studio-bros-edge">Bros</span>
            </span>
          </div>

          <p
            style={{ opacity: stage1SubtitleOpacity }}
            className="mt-4 sm:mt-5 font-mono text-[11px] sm:text-xs font-medium uppercase tracking-[0.35em] pl-[0.35em] text-[#64748b]"
          >
            {t.presents}
          </p>
        </div>
      )}

      {/* STAGE 2: Theatrical 18+ Violence & Headphones Advisory (6.5s - 12.0s) */}
      {inStage2 && (
        <div
          className="relative z-10 flex max-w-2xl flex-col items-center text-center space-y-6"
          style={{ opacity: advisoryOpacity }}
        >
          <div className="flex flex-col items-center gap-3.5">
            <span className="inline-flex items-center justify-center border border-[#991b1b] bg-[#190404]/80 px-3 py-1 font-mono text-xs font-semibold tracking-[0.22em] text-[#ef4444]">
              [ {t.advisoryBadge} ]
            </span>
            <h2 className="font-sans text-lg sm:text-2xl font-bold tracking-[0.06em] text-[#e2e8f0] uppercase text-balance">
              {t.advisoryTitle}
            </h2>
          </div>

          <p className="font-sans text-sm sm:text-base leading-relaxed text-[#94a3b8] text-pretty">
            {t.advisoryBody}
          </p>

          <div className="w-24 h-px bg-[#991b1b]/55" aria-hidden="true" />

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 text-[#cbd5e1]">
            <Headphones className="h-5 w-5 text-[#dc2626] shrink-0" aria-hidden="true" />
            <span className="font-sans text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase">
              {t.advisoryHeadphones}
            </span>
          </div>
        </div>
      )}

      {/* Subtle Bottom Gesture Hint */}
      <span
        style={{ opacity: showSkipHint ? 0.55 : 0 }}
        className="pointer-events-none fixed bottom-6 sm:bottom-9 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.26em] pl-[0.26em] text-[#64748b] whitespace-nowrap transition-opacity duration-300"
      >
        {inStage1 ? t.skipHint : t.advisorySkipHint}
      </span>
    </div>
  );
}
