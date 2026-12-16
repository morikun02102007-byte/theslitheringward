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

      {hud.phase === 'playing' && (hud.piranhaFrenzy || hud.piranhaBiteIntensity > 0.04 || hud.bleeding) && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-200"
          style={{
            opacity: hud.piranhaFrenzy
              ? Math.min(0.95, 0.45 + hud.piranhaBiteIntensity * 0.5)
              : 0.32,
          }}
        >
          <div className="absolute inset-x-0 bottom-0 h-[36vh] bg-[radial-gradient(ellipse_at_50%_100%,rgba(165,10,18,0.62)_0%,rgba(110,4,10,0.34)_52%,transparent_82%)]" />
          {hud.piranhaFrenzy && (
            <>
              <div className="absolute bottom-[4%] left-[12%] w-24 h-24 rounded-full bg-[radial-gradient(circle,rgba(190,14,22,0.8)_0%,transparent_70%)]" />
              <div className="absolute bottom-[6%] right-[14%] w-28 h-24 rounded-full bg-[radial-gradient(circle,rgba(180,10,20,0.78)_0%,transparent_70%)]" />
              <div className="absolute bottom-[2%] left-[44%] w-32 h-20 rounded-full bg-[radial-gradient(circle,rgba(160,8,16,0.72)_0%,transparent_72%)]" />
            </>
          )}
        </div>
      )}

      {hud.phase === 'jumpscare' && hud.killedBy === 'centipede' && (
        <div
          aria-hidden="true"
          className="centipede-blood-splatter pointer-events-none fixed inset-0 z-20"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(120,8,12,0.12)_18%,rgba(95,4,8,0.58)_68%,rgba(35,0,2,0.88)_100%)]" />
          <div className="absolute top-[10%] left-[12%] w-40 h-48 rounded-full bg-[radial-gradient(circle,rgba(148,12,16,0.9)_0%,rgba(96,5,8,0.75)_45%,transparent_72%)] blur-[1px]" />
          <div className="absolute top-[16%] right-[10%] w-48 h-44 rounded-full bg-[radial-gradient(circle,rgba(136,10,14,0.88)_0%,rgba(88,4,8,0.68)_48%,transparent_74%)] blur-[1px]" />
          <div className="absolute bottom-[14%] left-[18%] w-52 h-40 rounded-full bg-[radial-gradient(circle,rgba(125,8,12,0.85)_0%,rgba(74,3,6,0.62)_50%,transparent_74%)] blur-[1px]" />
          <div className="absolute bottom-[18%] right-[16%] w-44 h-44 rounded-full bg-[radial-gradient(circle,rgba(142,10,14,0.86)_0%,rgba(82,4,8,0.64)_48%,transparent_72%)] blur-[1px]" />
          <div className="absolute top-0 left-[22%] w-3 h-[42vh] bg-gradient-to-b from-[#6f060a]/90 via-[#960c12]/75 to-transparent rounded-b-full" />
          <div className="absolute top-0 left-[68%] w-2.5 h-[52vh] bg-gradient-to-b from-[#7a070b]/90 via-[#a10d14]/70 to-transparent rounded-b-full" />
          <div className="absolute top-0 right-[18%] w-4 h-[35vh] bg-gradient-to-b from-[#5d0407]/90 via-[#88080c]/75 to-transparent rounded-b-full" />
        </div>
      )}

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
