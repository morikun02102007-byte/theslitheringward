'use client';

import {
  ArrowDownToLine,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flashlight,
  Hand,
  Pause,
  Send,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { I18N } from '@/lib/game/i18n';
import { Language } from '@/lib/game/types';

interface MobileControlsProps {
  language: Language;
  hasFlashlight: boolean;
  flashlightOn: boolean;
  crouching: boolean;
  battery: number;
  leanDirection: -1 | 0 | 1;
  interactPrompt: string | null;
  throwablesCount: number;
  onMove: (x: number, y: number, sprinting: boolean) => void;
  onLook: (dx: number, dy: number) => void;
  onLean: (dir: -1 | 0 | 1) => void;
  onToggleFlashlight: () => void;
  onToggleCrouch: () => void;
  onInteract: () => void;
  onThrow: () => void;
  onOpenInventory: () => void;
  onPause: () => void;
}

const JOYSTICK_RADIUS = 58;
const KNOB_MAX_TRAVEL = 42;
const SPRINT_THRESHOLD = 0.8;

export default function MobileControls({
  language,
  hasFlashlight,
  flashlightOn,
  crouching,
  battery,
  leanDirection,
  interactPrompt,
  throwablesCount,
  onMove,
  onLook,
  onLean,
  onToggleFlashlight,
  onToggleCrouch,
  onInteract,
  onThrow,
  onOpenInventory,
  onPause,
}: MobileControlsProps) {
  const t = I18N[language].mobile;
  const joystickRef = useRef<HTMLDivElement | null>(null);
  const joyTouchIdRef = useRef<number | null>(null);
  const joyMouseDownRef = useRef(false);

  const lookTouchIdRef = useRef<number | null>(null);
  const lookLastPosRef = useRef<{ x: number; y: number } | null>(null);
  const lookMouseDownRef = useRef(false);

  const swipeStartYRef = useRef<number | null>(null);
  const lastRightTapRef = useRef<number>(0);
  const rightTapStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isSprinting, setIsSprinting] = useState(false);

  const updateJoystickFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const el = joystickRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const rawDx = clientX - centerX;
      const rawDy = clientY - centerY;
      const dist = Math.hypot(rawDx, rawDy);

      const clampedDist = Math.min(dist, KNOB_MAX_TRAVEL);
      const angle = Math.atan2(rawDy, rawDx);

      const kx = Math.cos(angle) * clampedDist;
      const ky = Math.sin(angle) * clampedDist;
      setKnobOffset({ x: kx, y: ky });

      const normRatio = Math.min(1, dist / KNOB_MAX_TRAVEL);
      const sprinting = normRatio >= SPRINT_THRESHOLD && !crouching;
      setIsSprinting(sprinting);

      const nx = kx / KNOB_MAX_TRAVEL;
      const ny = -(ky / KNOB_MAX_TRAVEL);
      onMove(nx, ny, sprinting);
    },
    [crouching, onMove]
  );

  const resetJoystick = useCallback(() => {
    joyTouchIdRef.current = null;
    joyMouseDownRef.current = false;
    setKnobOffset({ x: 0, y: 0 });
    setIsSprinting(false);
    onMove(0, 0, false);
  }, [onMove]);

  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      if (joyMouseDownRef.current) {
        updateJoystickFromClient(e.clientX, e.clientY);
      }
      if (lookMouseDownRef.current && lookLastPosRef.current) {
        const dx = e.clientX - lookLastPosRef.current.x;
        const dy = e.clientY - lookLastPosRef.current.y;
        lookLastPosRef.current = { x: e.clientX, y: e.clientY };
        onLook(dx, dy);
      }
    };

    const handleWindowMouseUp = () => {
      if (joyMouseDownRef.current) {
        resetJoystick();
      }
      if (lookMouseDownRef.current) {
        lookMouseDownRef.current = false;
        lookLastPosRef.current = null;
      }
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [onLook, resetJoystick, updateJoystickFromClient]);

  useEffect(() => {
    return () => {
      onMove(0, 0, false);
      onLean(0);
    };
  }, [onLean, onMove]);

  const handleJoyTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (joyTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    joyTouchIdRef.current = touch.identifier;
    updateJoystickFromClient(touch.clientX, touch.clientY);
  };

  const handleJoyTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (joyTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchIdRef.current) {
        updateJoystickFromClient(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleJoyTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (joyTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchIdRef.current) {
        resetJoystick();
        break;
      }
    }
  };

  const handleLookTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.touches.length === 2 && e.changedTouches.length >= 1) {
      // Two-finger tap on look zone toggles crouch/hide
      onToggleCrouch();
      return;
    }
    if (lookTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    lookTouchIdRef.current = touch.identifier;
    lookLastPosRef.current = { x: touch.clientX, y: touch.clientY };
    rightTapStartRef.current = { x: touch.clientX, y: touch.clientY, time: performance.now() };
  };

  const handleLookTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (lookTouchIdRef.current === null || !lookLastPosRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchIdRef.current) {
        const dx = t.clientX - lookLastPosRef.current.x;
        const dy = t.clientY - lookLastPosRef.current.y;
        lookLastPosRef.current = { x: t.clientX, y: t.clientY };
        onLook(dx, dy);
        break;
      }
    }
  };

  const handleLookTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (lookTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchIdRef.current) {
        if (rightTapStartRef.current) {
          const moved = Math.hypot(
            t.clientX - rightTapStartRef.current.x,
            t.clientY - rightTapStartRef.current.y
          );
          const dur = performance.now() - rightTapStartRef.current.time;
          if (moved < 14 && dur < 260) {
            const now = performance.now();
            if (now - lastRightTapRef.current < 320) {
              onToggleFlashlight();
              lastRightTapRef.current = 0;
            } else {
              lastRightTapRef.current = now;
            }
          }
          rightTapStartRef.current = null;
        }
        lookTouchIdRef.current = null;
        lookLastPosRef.current = null;
        break;
      }
    }
  };

  const lowBattery = battery < 22;

  return (
    <div
      className="fixed inset-0 z-[15] pointer-events-none select-none"
      style={{ touchAction: 'none' }}
    >
      {/* Right Half Touch-Drag Look Surface */}
      <div
        onTouchStart={handleLookTouchStart}
        onTouchMove={handleLookTouchMove}
        onTouchEnd={handleLookTouchEnd}
        onTouchCancel={handleLookTouchEnd}
        onMouseDown={(e) => {
          lookMouseDownRef.current = true;
          lookLastPosRef.current = { x: e.clientX, y: e.clientY };
        }}
        className="pointer-events-auto fixed inset-y-0 right-0 w-1/2"
        style={{ touchAction: 'none' }}
        aria-label="Camera look drag area"
      />

      {/* Center-Screen Tap to Pick Up / Interact when looking at an item */}
      {interactPrompt && (
        <button
          type="button"
          onTouchStart={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onInteract();
          }}
          onClick={(e) => {
            e.stopPropagation();
            onInteract();
          }}
          className="pointer-events-auto fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 min-w-[68px] min-h-[68px] rounded-full bg-[rgba(9,16,22,0.55)] border border-[#d8f3ff]/45 text-[#e8f6f9] flex items-center justify-center cursor-pointer"
          style={{ touchAction: 'manipulation' }}
          aria-label={`Pick up ${interactPrompt}`}
        >
          <Hand className="w-6 h-6" aria-hidden="true" />
        </button>
      )}

      {/* Bottom Swipe-Up / Tap Handle to reveal Inventory Drawer */}
      <button
        type="button"
        onTouchStart={(e) => {
          e.stopPropagation();
          const t = e.changedTouches[0];
          if (t) swipeStartYRef.current = t.clientY;
        }}
        onTouchEnd={(e) => {
          e.stopPropagation();
          const t = e.changedTouches[0];
          if (t && swipeStartYRef.current !== null && swipeStartYRef.current - t.clientY > 12) {
            onOpenInventory();
          } else {
            onOpenInventory();
          }
          swipeStartYRef.current = null;
        }}
        onClick={(e) => {
          e.stopPropagation();
          onOpenInventory();
        }}
        className="pointer-events-auto fixed bottom-1.5 left-1/2 -translate-x-1/2 min-w-[88px] min-h-[44px] flex items-center justify-center gap-1 px-3 text-[#d8f3ff]/55 hover:text-[#d8f3ff]/90 font-mono text-[10px] tracking-widest cursor-pointer"
        style={{ touchAction: 'manipulation' }}
        aria-label="Open inventory drawer"
      >
        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="whitespace-nowrap">{t.bag}</span>
      </button>

      {/* Screen-Edge Peek / Lean Left Zone */}
      <button
        type="button"
        onTouchStart={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onLean(-1);
        }}
        onTouchEnd={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onLean(0);
        }}
        onTouchCancel={() => onLean(0)}
        onMouseDown={(e) => {
          e.stopPropagation();
          onLean(-1);
        }}
        onMouseUp={() => onLean(0)}
        onMouseLeave={() => {
          if (leanDirection === -1) onLean(0);
        }}
        className={`pointer-events-auto fixed left-1 top-1/2 -translate-y-1/2 w-11 h-24 min-w-[44px] min-h-[44px] flex items-center justify-center border transition-colors cursor-pointer ${
          leanDirection === -1
            ? 'bg-cyan-400/20 border-cyan-300/65 text-cyan-200'
            : 'bg-[#090d0c]/35 border-[#d8f3ff]/15 text-[#d8f3ff]/55'
        }`}
        style={{ touchAction: 'none' }}
        aria-label="Peek left"
      >
        <ChevronLeft className="w-5 h-5" aria-hidden="true" />
      </button>

      {/* Screen-Edge Peek / Lean Right Zone */}
      <button
        type="button"
        onTouchStart={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onLean(1);
        }}
        onTouchEnd={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onLean(0);
        }}
        onTouchCancel={() => onLean(0)}
        onMouseDown={(e) => {
          e.stopPropagation();
          onLean(1);
        }}
        onMouseUp={() => onLean(0)}
        onMouseLeave={() => {
          if (leanDirection === 1) onLean(0);
        }}
        className={`pointer-events-auto fixed right-1 top-1/2 -translate-y-1/2 w-11 h-24 min-w-[44px] min-h-[44px] flex items-center justify-center border transition-colors cursor-pointer ${
          leanDirection === 1
            ? 'bg-cyan-400/20 border-cyan-300/65 text-cyan-200'
            : 'bg-[#090d0c]/35 border-[#d8f3ff]/15 text-[#d8f3ff]/55'
        }`}
        style={{ touchAction: 'none' }}
        aria-label="Peek right"
      >
        <ChevronRight className="w-5 h-5" aria-hidden="true" />
      </button>

      {/* Left Thumb Virtual Joystick */}
      <div
        ref={joystickRef}
        onTouchStart={handleJoyTouchStart}
        onTouchMove={handleJoyTouchMove}
        onTouchEnd={handleJoyTouchEnd}
        onTouchCancel={handleJoyTouchEnd}
        onMouseDown={(e) => {
          e.stopPropagation();
          joyMouseDownRef.current = true;
          updateJoystickFromClient(e.clientX, e.clientY);
        }}
        className={`pointer-events-auto fixed bottom-5 left-5 sm:bottom-7 sm:left-7 rounded-full flex items-center justify-center transition-colors ${
          isSprinting
            ? 'bg-cyan-400/15 border-2 border-cyan-300/75'
            : 'bg-[#090d0c]/45 border border-[#d8f3ff]/25'
        }`}
        style={{
          width: JOYSTICK_RADIUS * 2,
          height: JOYSTICK_RADIUS * 2,
          touchAction: 'none',
        }}
        aria-label="Movement virtual joystick"
      >
        <div
          className={`absolute rounded-full border border-dashed pointer-events-none ${
            isSprinting ? 'border-cyan-300/65' : 'border-[#d8f3ff]/15'
          }`}
          style={{
            width: JOYSTICK_RADIUS * 2 * SPRINT_THRESHOLD,
            height: JOYSTICK_RADIUS * 2 * SPRINT_THRESHOLD,
          }}
        />

        <div className="absolute top-2 w-0.5 h-2 bg-[#d8f3ff]/25 pointer-events-none" />
        <div className="absolute bottom-2 w-0.5 h-2 bg-[#d8f3ff]/25 pointer-events-none" />
        <div className="absolute left-2 h-0.5 w-2 bg-[#d8f3ff]/25 pointer-events-none" />
        <div className="absolute right-2 h-0.5 w-2 bg-[#d8f3ff]/25 pointer-events-none" />

        <div
          className={`w-12 h-12 rounded-full border pointer-events-none ${
            isSprinting
              ? 'bg-cyan-300/35 border-cyan-100/75'
              : 'bg-[#d8f3ff]/15 border-[#d8f3ff]/50'
          }`}
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        />
      </div>

      {/* Top-Right Pause Button */}
      <button
        type="button"
        onTouchStart={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onPause();
        }}
        className="pointer-events-auto fixed top-3 right-3 sm:top-5 sm:right-5 min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center bg-[#090d0c]/55 border border-[#d8f3ff]/25 active:bg-[#d8f3ff]/20 text-[#d8f3ff]/80 cursor-pointer"
        style={{ touchAction: 'manipulation' }}
        aria-label="Pause game"
      >
        <Pause className="w-5 h-5" aria-hidden="true" />
      </button>

      {/* Bottom-Right Action Buttons: Throw (if available), Crouch/Hide, Flashlight */}
      <div className="fixed bottom-6 right-5 sm:bottom-8 sm:right-7 flex items-center gap-2.5 pointer-events-none">
        {throwablesCount > 0 && (
          <button
            type="button"
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onThrow();
            }}
            className="pointer-events-auto w-14 h-14 min-w-[56px] min-h-[56px] rounded-full flex flex-col items-center justify-center gap-0.5 border border-emerald-300/55 bg-emerald-500/20 text-emerald-100 cursor-pointer"
            style={{ touchAction: 'manipulation' }}
            aria-label="Throw distraction"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="font-mono text-[9px] font-semibold tracking-wider whitespace-nowrap">
              {t.throw}
            </span>
          </button>
        )}

        <button
          type="button"
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleCrouch();
          }}
          className={`pointer-events-auto w-14 h-14 min-w-[56px] min-h-[56px] rounded-full flex flex-col items-center justify-center gap-0.5 border transition-colors cursor-pointer ${
            crouching
              ? 'bg-emerald-500/25 border-emerald-300/75 text-emerald-200'
              : 'bg-[#090d0c]/50 border-[#d8f3ff]/25 text-[#d8f3ff]/75'
          }`}
          style={{ touchAction: 'manipulation' }}
          aria-label="Toggle crouch and hide"
        >
          <ArrowDownToLine className="w-4 h-4" aria-hidden="true" />
          <span className="font-mono text-[9px] font-semibold tracking-wider whitespace-nowrap">
            {crouching ? t.hide : t.crouch}
          </span>
        </button>

        {hasFlashlight && (
          <button
            type="button"
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFlashlight();
            }}
            className={`pointer-events-auto w-14 h-14 min-w-[56px] min-h-[56px] rounded-full flex flex-col items-center justify-center gap-0.5 border transition-colors cursor-pointer ${
              flashlightOn
                ? lowBattery
                  ? 'bg-red-950/65 border-red-400/70 text-red-200'
                  : 'bg-amber-300/20 border-amber-200/70 text-amber-100'
                : 'bg-[#090d0c]/50 border-[#d8f3ff]/25 text-[#d8f3ff]/65'
            }`}
            style={{ touchAction: 'manipulation' }}
            aria-label="Toggle flashlight"
          >
            <Flashlight className="w-5 h-5" aria-hidden="true" />
            <span className="font-mono text-[9px] font-semibold tracking-wider whitespace-nowrap">
              {flashlightOn ? t.on : t.off}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
