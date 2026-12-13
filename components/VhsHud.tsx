'use client';

import {
  BatteryCharging,
  Eraser,
  Flashlight,
  Hand,
  KeyRound,
  RotateCw,
  Wine,
} from 'lucide-react';
import { useEffect, useState } from 'react';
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
  onUseSlot: (slot: 1 | 2 | 3 | 4) => void;
}

/**
 * Theatrical Zero-HUD overlay:
 * - Only a tiny center dot during play (shows a translucent hand icon when aiming at an item within 2m).
 * - Minimalist dark-glass Inventory Drawer slides up briefly on Tab / 1-4 / swipe-up and auto-hides after 2s.
 */
export default function VhsHud({ hud, onUseSlot }: VhsHudProps) {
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

  const isPlaying = hud.phase === 'playing';
  const highDanger = hud.distortionLevel > 0.58;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      <div className="vhs-scanlines absolute inset-0 opacity-28" />

      {isPlaying && (
        <div
          className={`relative w-full h-full flex flex-col items-center justify-end pb-10 sm:pb-12 px-6 ${
            highDanger ? 'vhs-tracking-jitter' : ''
          }`}
        >
          {/* Minimalist Center Reticle Dot + Interact Hand Icon */}
          <div className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none">
            {hud.interactPrompt ? (
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-full bg-[rgba(8,14,20,0.68)] border border-[#d8f3ff]/45 flex items-center justify-center text-[#e8f6f9]">
                  <Hand className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="px-2.5 py-0.5 bg-[rgba(8,14,20,0.72)] border border-[#d8f3ff]/20 font-mono text-[10px] tracking-[0.16em] text-[#e8f6f9] uppercase">
                  {hud.touchControlsActive ? `TAP · ${hud.interactPrompt}` : `E / CLICK · ${hud.interactPrompt}`}
                </div>
              </div>
            ) : (
              <div className="w-1 h-1 rounded-full bg-[#e8f6f9]/40" />
            )}
          </div>

          {/* Brief unboxed contextual prompt */}
          {hud.promptMessage && (
            <p className="mb-14 font-mono text-xs sm:text-sm tracking-[0.14em] text-[#e6f3f6]/90 text-center uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] max-w-md">
              {hud.promptMessage}
            </p>
          )}

          {hud.touchControlsActive && isPortraitMobile && !hud.inventoryOpen && (
            <div className="mt-2 flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#d8f3ff]/65 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              <RotateCw className="w-3 h-3 text-cyan-300" aria-hidden="true" />
              <span>Rotate to landscape for wider view</span>
            </div>
          )}

          {/* Minimalist Dark-Glass Bottom Inventory Drawer (Auto-hides after 2s) */}
          <div
            className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 transition-all duration-200 ease-out ${
              hud.inventoryOpen
                ? 'translate-y-0 opacity-100 pointer-events-auto'
                : 'translate-y-6 opacity-0 pointer-events-none'
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 bg-[rgba(7,11,16,0.88)] border border-[#d8f3ff]/20 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
              {/* Slot 1: Flashlight */}
              <button
                type="button"
                onClick={() => onUseSlot(1)}
                className={`min-w-[66px] px-2.5 py-1.5 border flex flex-col items-center gap-1 font-mono text-[10px] transition-colors cursor-pointer ${
                  hud.hasFlashlight
                    ? hud.flashlightOn
                      ? 'border-amber-300/60 bg-amber-300/12 text-amber-100'
                      : 'border-[#d8f3ff]/25 bg-[#0c131a]/80 text-[#d8f3ff]/80'
                    : 'border-[#d8f3ff]/10 bg-[#080d12]/60 text-[#d8f3ff]/30'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-[#88c8d8]/65">1</span>
                  <Flashlight className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
                <span className="tabular-nums">
                  {hud.hasFlashlight ? `${Math.round(hud.battery)}%` : 'NONE'}
                </span>
              </button>

              {/* Slot 2: Batteries */}
              <button
                type="button"
                onClick={() => onUseSlot(2)}
                className={`min-w-[66px] px-2.5 py-1.5 border flex flex-col items-center gap-1 font-mono text-[10px] transition-colors cursor-pointer ${
                  hud.batteriesCount > 0
                    ? 'border-[#d8f3ff]/25 bg-[#0c131a]/80 text-[#d8f3ff]/90'
                    : 'border-[#d8f3ff]/10 bg-[#080d12]/60 text-[#d8f3ff]/30'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-[#88c8d8]/65">2</span>
                  <BatteryCharging className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
                <span className="tabular-nums">x{hud.batteriesCount}</span>
              </button>

              {/* Slot 3: Keys & Tapes */}
              <button
                type="button"
                onClick={() => onUseSlot(3)}
                className={`min-w-[66px] px-2.5 py-1.5 border flex flex-col items-center gap-1 font-mono text-[10px] transition-colors cursor-pointer ${
                  hud.fusesCollected > 0
                    ? 'border-cyan-300/45 bg-cyan-400/10 text-cyan-100'
                    : 'border-[#d8f3ff]/10 bg-[#080d12]/60 text-[#d8f3ff]/40'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-[#88c8d8]/65">3</span>
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
                <span className="tabular-nums">
                  {hud.fusesCollected}/{hud.totalFuses}
                </span>
              </button>

              {/* Slot 4: Throwables (Bottle / Eraser) */}
              <button
                type="button"
                onClick={() => onUseSlot(4)}
                className={`min-w-[66px] px-2.5 py-1.5 border flex flex-col items-center gap-1 font-mono text-[10px] transition-colors cursor-pointer ${
                  hud.throwablesCount > 0
                    ? 'border-emerald-300/45 bg-emerald-400/10 text-emerald-100'
                    : 'border-[#d8f3ff]/10 bg-[#080d12]/60 text-[#d8f3ff]/30'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-[#88c8d8]/65">4</span>
                  {hud.activeThrowableKind === 'eraser' ? (
                    <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Wine className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </div>
                <span className="tabular-nums">x{hud.throwablesCount}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
