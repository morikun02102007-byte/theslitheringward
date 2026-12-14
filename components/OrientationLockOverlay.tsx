'use client';

import { Smartphone } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { I18N } from '@/lib/game/i18n';
import { Language } from '@/lib/game/types';

interface OrientationLockOverlayProps {
  language?: Language;
  visible: boolean;
}

export default function OrientationLockOverlay({
  language = 'vi',
  visible,
}: OrientationLockOverlayProps) {
  const prefersReducedMotion = useReducedMotion();

  if (!visible) return null;

  const t = I18N[language].orientation;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="orientation-lock-title"
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#000000] px-6 text-center select-none"
      style={{ touchAction: 'none' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(153, 27, 27, 0.14) 0%, rgba(0, 0, 0, 0) 64%)',
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-[-6%] opacity-[0.06] mix-blend-screen studio-film-grain"
      />

      <div className="relative z-10 flex max-w-sm flex-col items-center gap-5">
        <div className="flex h-20 w-20 items-center justify-center border border-[#991b1b]/55 bg-[#0a0404]/85">
          <motion.div
            animate={
              prefersReducedMotion
                ? { rotate: -90 }
                : { rotate: [0, 0, -90, -90, 0] }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : {
                    duration: 2.4,
                    repeat: Infinity,
                    times: [0, 0.2, 0.55, 0.85, 1],
                    ease: [0.16, 1, 0.3, 1],
                  }
            }
            className="text-[#e2e8f0]"
          >
            <Smartphone className="h-9 w-9 stroke-[1.75]" aria-hidden="true" />
          </motion.div>
        </div>

        <div className="space-y-2.5">
          <h2
            id="orientation-lock-title"
            className="font-display text-xl sm:text-2xl font-bold tracking-[0.08em] text-[#e2e8f0] uppercase text-balance"
          >
            {t.title}
          </h2>
          <p className="font-sans text-sm leading-relaxed text-[#94a3b8] text-pretty">
            {t.subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}
