'use client';

import {
  BatteryCharging,
  Eraser,
  Flame,
  Flashlight,
  Hand,
  KeyRound,
  RotateCw,
  Wine,
} from 'lucide-react';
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
  onUseSlot: (slot: 1 | 2 | 3 | 4 | 5) => void;
}

/**
 * Theatrical Zero-HUD overlay:
 * - Only a tiny center dot during play (shows a translucent hand icon when aiming at an item within 2m).
 * - Minimalist dark-glass Inventory Drawer slides up briefly on Tab / 1-5 / swipe-up and auto-hides after 2s.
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

  const t = I18N[hud.language].hud;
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

          {/* Brief unboxed contextual prompt */}
          {hud.promptMessage && (
            <p className="mb-14 font-mono text-xs sm:text-sm tracking-[0.12em] text-[#e6f3f6]/90 text-center uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] max-w-md">
              {hud.promptMessage}
            </p>
          )}

          {hud.touchControlsActive && isPortraitMobile && !hud.inventoryOpen && (
            <div className="mt-2 flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#d8f3ff]/65 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              <RotateCw className="w-3 h-3 text-cyan-300" aria-hidden="true" />
              <span>{t.rotateLandscape}</span>
            </div>
          )}

          {/* Minimalist Dark-Glass Bottom Inventory Drawer (Auto-hides after 2s) */}
          <div
            className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[96vw] transition-all duration-200 ease-out ${
              hud.inventoryOpen
                ? 'translate-y-0 opacity-100 pointer-events-auto'
                : 'translate-y-6 opacity-0 pointer-events-none'
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-2 bg-[rgba(7,11,16,0.9)] border border-[#d8f3ff]/20 shadow-[0_8px_24px_rgba(0,0,0,0.65)] overflow-x-auto">
              {/* Slot 1: Đèn Pin Cũ */}
              <button
                type="button"
                onClick={() => onUseSlot(1)}
                className={`min-w-[76px] sm:min-w-[96px] px-2 sm:px-2.5 py-1.5 border flex flex-col items-center gap-0.5 font-mono text-[10px] transition-colors cursor-pointer shrink-0 ${
                  hud.hasFlashlight
                    ? hud.flashlightOn
                      ? 'border-amber-300/60 bg-amber-300/12 text-amber-100'
                      : 'border-[#d8f3ff]/25 bg-[#0c131a]/80 text-[#d8f3ff]/80'
                    : 'border-[#d8f3ff]/10 bg-[#080d12]/60 text-[#d8f3ff]/30'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-[#88c8d8]/65">1</span>
                  <Flashlight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="tabular-nums">
                    {hud.hasFlashlight ? `${Math.round(hud.battery)}%` : t.emptySlot}
                  </span>
                </div>
                <span className="text-[8.5px] sm:text-[9.5px] opacity-80 whitespace-nowrap">
                  {t.itemNames.flashlight}
                </span>
              </button>

              {/* Slot 2: Pin Kiềm */}
              <button
                type="button"
                onClick={() => onUseSlot(2)}
                className={`min-w-[70px] sm:min-w-[88px] px-2 sm:px-2.5 py-1.5 border flex flex-col items-center gap-0.5 font-mono text-[10px] transition-colors cursor-pointer shrink-0 ${
                  hud.batteriesCount > 0
                    ? 'border-[#d8f3ff]/25 bg-[#0c131a]/80 text-[#d8f3ff]/90'
                    : 'border-[#d8f3ff]/10 bg-[#080d12]/60 text-[#d8f3ff]/30'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-[#88c8d8]/65">2</span>
                  <BatteryCharging className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="tabular-nums">x{hud.batteriesCount}</span>
                </div>
                <span className="text-[8.5px] sm:text-[9.5px] opacity-80 whitespace-nowrap">
                  {t.itemNames.battery}
                </span>
              </button>

              {/* Slot 3: Máy Phát & Chìa Khóa Tổng */}
              <button
                type="button"
                onClick={() => onUseSlot(3)}
                className={`min-w-[104px] sm:min-w-[130px] px-2 sm:px-2.5 py-1.5 border flex flex-col items-center gap-0.5 font-mono text-[10px] transition-colors cursor-pointer shrink-0 ${
                  hud.hasMasterKey || hud.generatorsLit > 0
                    ? 'border-cyan-300/45 bg-cyan-400/10 text-cyan-100'
                    : 'border-[#d8f3ff]/10 bg-[#080d12]/60 text-[#d8f3ff]/40'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-[#88c8d8]/65">3</span>
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="tabular-nums">
                    {hud.generatorsLit}/{hud.totalGenerators} · {hud.hasMasterKey ? 'K✓' : 'K—'}
                  </span>
                </div>
                <span className="text-[8.5px] sm:text-[9.5px] opacity-80 whitespace-nowrap">
                  {t.itemNames.masterKey}
                </span>
              </button>

              {/* Slot 4: Chai Thủy Tinh / Giẻ Lau Bảng */}
              <button
                type="button"
                onClick={() => onUseSlot(4)}
                className={`min-w-[82px] sm:min-w-[104px] px-2 sm:px-2.5 py-1.5 border flex flex-col items-center gap-0.5 font-mono text-[10px] transition-colors cursor-pointer shrink-0 ${
                  hud.throwablesCount > 0
                    ? 'border-emerald-300/45 bg-emerald-400/10 text-emerald-100'
                    : 'border-[#d8f3ff]/10 bg-[#080d12]/60 text-[#d8f3ff]/30'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-[#88c8d8]/65">4</span>
                  {hud.activeThrowableKind === 'eraser' ? (
                    <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Wine className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span className="tabular-nums">x{hud.throwablesCount}</span>
                </div>
                <span className="text-[8.5px] sm:text-[9.5px] opacity-80 whitespace-nowrap">
                  {hud.activeThrowableKind === 'eraser'
                    ? t.itemNames.eraser
                    : t.itemNames.bottle}
                </span>
              </button>

              {/* Slot 5: Pháo Sáng Đỏ */}
              <button
                type="button"
                onClick={() => onUseSlot(5)}
                className={`min-w-[82px] sm:min-w-[104px] px-2 sm:px-2.5 py-1.5 border flex flex-col items-center gap-0.5 font-mono text-[10px] transition-colors cursor-pointer shrink-0 ${
                  hud.flaresCount > 0
                    ? 'border-red-400/55 bg-red-500/15 text-red-100'
                    : 'border-[#d8f3ff]/10 bg-[#080d12]/60 text-[#d8f3ff]/30'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-[#88c8d8]/65">5</span>
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="tabular-nums">x{hud.flaresCount}</span>
                </div>
                <span className="text-[8.5px] sm:text-[9.5px] opacity-80 whitespace-nowrap">
                  {t.itemNames.flare}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
