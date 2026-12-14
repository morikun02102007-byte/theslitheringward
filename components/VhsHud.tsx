'use client';

import { Hand, RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { I18N } from '@/lib/game/i18n';
import { HudSnapshot } from '@/lib/game/types';

export function formatTimecode(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface VhsHudProps {
  hud: HudSnapshot;
}

/**
 * Theatrical Zero-HUD overlay:
 * - Only a tiny center dot during play (shows a translucent hand icon when aiming at an item within 2m).
 * - Inventory is handled strictly via the fullscreen AAA darkroom overlay (Tab / I / Bag icon).
 */
export default function VhsHud({ hud }: VhsHudProps) {
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      setIsPortraitMobile(
        window.innerWidth < 640 && window.innerHeight > window.innerWidth
      );
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  const t = I18N[hud.language].hud;
  const isPlaying = hud.phase === 'playing';
  const showHudOverlay = (isPlaying || hud.phase === 'escaping') && !hud.inventoryOpen;
  const highDanger = hud.distortionLevel > 0.58;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      <div className="vhs-vignette absolute inset-0 opacity-75" />
      <div className="studio-film-grain absolute inset-[-4%] opacity-[0.045]" />
      <div className="vhs-scanlines absolute inset-0 opacity-28" />

      {showHudOverlay && (
        <div
          className={`relative w-full h-full flex flex-col items-center justify-end pb-10 sm:pb-12 px-6 ${
            highDanger ? 'vhs-tracking-jitter' : ''
          }`}
        >
          {/* Minimalist Center Reticle Dot + Interact Hand Icon */}
          {isPlaying && (
            <div className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none">
              {hud.interactPrompt ? (
                <div className="flex flex-col items-center gap-1.5">
                  <div className="w-8 h-8 rounded-full bg-[rgba(8,14,20,0.68)] border border-[#d8f3ff]/45 flex items-center justify-center text-[#e8f6f9]">
                    <Hand className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="px-2.5 py-0.5 bg-[rgba(8,14,20,0.72)] border border-[#d8f3ff]/20 font-mono text-[10px] tracking-[0.14em] text-[#e8f6f9] uppercase whitespace-nowrap">
                    {hud.touchControlsActive
                      ? `${t.tapPrefix} · ${hud.interactPrompt}`
                      : `${t.clickPrefix} · ${hud.interactPrompt}`}
                  </div>
                </div>
              ) : (
                <div className="w-1 h-1 rounded-full bg-[#e8f6f9]/40" />
              )}
            </div>
          )}

          {/* Brief unboxed contextual prompt */}
          {hud.promptMessage && (
            <p className="mb-10 font-mono text-xs sm:text-sm tracking-[0.12em] text-[#e6f3f6]/90 text-center uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] max-w-md">
              {hud.promptMessage}
            </p>
          )}

          {hud.touchControlsActive && isPortraitMobile && (
            <div className="mt-2 flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#d8f3ff]/65 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              <RotateCw className="w-3 h-3 text-cyan-300" aria-hidden="true" />
              <span>{t.rotateLandscape}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
