'use client';

import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { I18N } from '@/lib/game/i18n';
import { Language } from '@/lib/game/types';

interface StudioIntroProps {
  language?: Language;
  onTriggerAudio: (fromGesture: boolean) => void;
  onComplete: () => void;
}

type IntroPhase = 'black' | 'reveal' | 'fadeout';

export default function StudioIntro({
  language = 'vi',
  onTriggerAudio,
  onComplete,
}: StudioIntroProps) {
  const t = I18N[language].intro;
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>('black');
  const [skipped, setSkipped] = useState(false);
  const skippedRef = useRef(false);
  const completedRef = useRef(false);
  const audioCallbackRef = useRef(onTriggerAudio);
  const completeCallbackRef = useRef(onComplete);

  useEffect(() => {
    audioCallbackRef.current = onTriggerAudio;
    completeCallbackRef.current = onComplete;
  }, [onTriggerAudio, onComplete]);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    completeCallbackRef.current();
  }, []);

  useEffect(() => {
    const revealTimer = window.setTimeout(() => {
      if (skippedRef.current) return;
      setPhase('reveal');
      audioCallbackRef.current(false);
    }, 500);

    const fadeTimer = window.setTimeout(() => {
      if (skippedRef.current) return;
      setPhase('fadeout');
    }, 3000);

    const doneTimer = window.setTimeout(() => {
      if (skippedRef.current) return;
      finishIntro();
    }, 3500);

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [finishIntro]);

  const handleSkip = useCallback(() => {
    if (skippedRef.current || completedRef.current) return;
    skippedRef.current = true;
    setSkipped(true);
    audioCallbackRef.current(true);
    setPhase('fadeout');
    window.setTimeout(finishIntro, prefersReducedMotion ? 160 : 340);
  }, [finishIntro, prefersReducedMotion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleSkip]);

  const showLogo = phase === 'reveal' || phase === 'fadeout';

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label="WebGLBros studio intro. Click, tap, or press Space, Enter, or Escape to skip."
      onPointerDown={handleSkip}
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === 'fadeout' ? 0 : 1 }}
      transition={{
        duration: phase === 'fadeout' ? (skipped ? 0.34 : 0.5) : 0.2,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#000000] px-6 select-none cursor-pointer focus:outline-none"
      style={{ touchAction: 'manipulation' }}
    >
      {/* Subtle atmospheric crimson/cyan vignette over pure #000000 */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(153, 27, 27, 0.08) 0%, rgba(12, 18, 26, 0.05) 36%, rgba(0, 0, 0, 0) 68%)',
        }}
      />

      {/* Faint 35mm film grain texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-[-6%] opacity-[0.08] mix-blend-screen studio-film-grain"
      />

      {/* Centered Studio Wordmark */}
      {showLogo && (
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 0, scale: 1 }
              : { opacity: 0, scale: 0.96 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1, scale: 1 }
              : { opacity: 1, scale: 1.02 }
          }
          transition={{
            opacity: { duration: 0.85, ease: [0.16, 1, 0.3, 1] },
            scale: { duration: 2.5, ease: 'linear' },
          }}
          className="relative z-10 flex flex-col items-center text-center"
        >
          <div className="studio-light-flicker studio-chromatic-shimmer">
            <span className="font-sans text-4xl sm:text-6xl md:text-7xl font-bold tracking-[-0.02em] leading-none">
              <span className="text-[#e2e8f0]">WebGL</span>
              <span className="text-[#991b1b] studio-bros-edge">Bros</span>
            </span>
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 sm:mt-5 font-mono text-[11px] sm:text-xs font-medium uppercase tracking-[0.35em] pl-[0.35em] text-[#64748b]"
          >
            {t.presents}
          </motion.p>
        </motion.div>
      )}

      {/* Subtle Bottom Gesture Hint */}
      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: phase === 'reveal' ? 0.52 : 0 }}
        transition={{ duration: 0.6 }}
        className="pointer-events-none fixed bottom-7 sm:bottom-10 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.28em] pl-[0.28em] text-[#64748b] whitespace-nowrap"
      >
        {t.skipHint}
      </motion.span>
    </motion.div>
  );
}
