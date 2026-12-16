'use client';

import {
  BatteryCharging,
  Crosshair,
  Eraser,
  Flame,
  Flashlight,
  KeyRound,
  Map,
  Pill,
  Wine,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ReactNode } from 'react';
import { I18N } from '@/lib/game/i18n';
import { HudSnapshot } from '@/lib/game/types';
import BrainSanityVisual from './BrainSanityVisual';

export type UsableInventoryKind =
  | 'flashlight'
  | 'battery'
  | 'sedative'
  | 'map'
  | 'revolver'
  | 'bottle'
  | 'eraser'
  | 'flare';

interface InventoryOverlayProps {
  hud: HudSnapshot;
  onClose: () => void;
  onUseItem: (kind: UsableInventoryKind) => void;
}

interface ScavengedItemCard {
  id: string;
  name: string;
  description: string;
  badge: string;
  accentClass: string;
  icon: ReactNode;
  actionLabel?: string;
  usableKind?: UsableInventoryKind;
}

export default function InventoryOverlay({
  hud,
  onClose,
  onUseItem,
}: InventoryOverlayProps) {
  if (hud.phase !== 'playing' || !hud.inventoryOpen) {
    return null;
  }

  const t = I18N[hud.language];
  const tInv = t.inventory;
  const tNames = t.hud.itemNames;

  // Auto-sort ONLY actually scavenged items (starts 100% empty at the beginning)
  const items: ScavengedItemCard[] = [];

  if (hud.hasFlashlight) {
    items.push({
      id: 'flashlight',
      name: tNames.flashlight,
      description: tInv.descriptions.flashlight,
      badge: `${Math.round(hud.battery)}%`,
      accentClass: hud.flashlightOn
        ? 'border-amber-300/50 text-amber-200'
        : 'border-[#d8f3ff]/20 text-[#dceef3]',
      icon: <Flashlight className="w-5 h-5" aria-hidden="true" />,
      actionLabel: hud.flashlightOn ? tInv.actions.toggleOff : tInv.actions.toggleOn,
      usableKind: 'flashlight',
    });
  }

  if (hud.sedativesCount > 0) {
    items.push({
      id: 'sedative',
      name: tNames.sedative,
      description: tInv.descriptions.sedative,
      badge: `x${hud.sedativesCount}`,
      accentClass: 'border-emerald-400/45 text-emerald-200',
      icon: <Pill className="w-5 h-5" aria-hidden="true" />,
      actionLabel: tInv.actions.use,
      usableKind: 'sedative',
    });
  }

  if (hud.batteriesCount > 0) {
    items.push({
      id: 'battery',
      name: tNames.battery,
      description: tInv.descriptions.battery,
      badge: `x${hud.batteriesCount}`,
      accentClass: 'border-cyan-300/35 text-cyan-100',
      icon: <BatteryCharging className="w-5 h-5" aria-hidden="true" />,
      actionLabel: tInv.actions.use,
      usableKind: 'battery',
    });
  }

  if (hud.hasMap) {
    items.push({
      id: 'map',
      name: tNames.map,
      description: tInv.descriptions.map,
      badge: '300M',
      accentClass: 'border-amber-200/35 text-amber-100',
      icon: <Map className="w-5 h-5" aria-hidden="true" />,
      actionLabel: tInv.actions.holdMap,
      usableKind: 'map',
    });
  }

  if (hud.hasRevolver) {
    items.push({
      id: 'revolver',
      name: tNames.revolver,
      description: tInv.descriptions.revolver,
      badge: `${hud.revolverAmmo} / 6`,
      accentClass: hud.revolverEquipped
        ? 'border-red-400/65 text-red-200'
        : 'border-amber-300/40 text-amber-100',
      icon: <Crosshair className="w-5 h-5" aria-hidden="true" />,
      actionLabel: tInv.actions.equip,
      usableKind: 'revolver',
    });
  }

  if (hud.flaresCount > 0) {
    items.push({
      id: 'flare',
      name: tNames.flare,
      description: tInv.descriptions.flare,
      badge: `x${hud.flaresCount}`,
      accentClass: 'border-red-400/50 text-red-200',
      icon: <Flame className="w-5 h-5" aria-hidden="true" />,
      actionLabel: tInv.actions.throw,
      usableKind: 'flare',
    });
  }

  if (hud.bottlesCount > 0) {
    items.push({
      id: 'bottle',
      name: tNames.bottle,
      description: tInv.descriptions.bottle,
      badge: `x${hud.bottlesCount}`,
      accentClass: 'border-teal-300/35 text-teal-100',
      icon: <Wine className="w-5 h-5" aria-hidden="true" />,
      actionLabel: tInv.actions.throw,
      usableKind: 'bottle',
    });
  }

  if (hud.erasersCount > 0) {
    items.push({
      id: 'eraser',
      name: tNames.eraser,
      description: tInv.descriptions.eraser,
      badge: `x${hud.erasersCount}`,
      accentClass: 'border-slate-300/35 text-slate-200',
      icon: <Eraser className="w-5 h-5" aria-hidden="true" />,
      actionLabel: tInv.actions.throw,
      usableKind: 'eraser',
    });
  }

  if (hud.hasMasterKey) {
    items.push({
      id: 'master_key',
      name: tNames.masterKey,
      description: tInv.descriptions.masterKey,
      badge: '1/1',
      accentClass: 'border-amber-400/55 text-amber-200',
      icon: <KeyRound className="w-5 h-5" aria-hidden="true" />,
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClose}
      onTouchStart={(e) => e.stopPropagation()}
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-8 lg:p-12 overflow-y-auto pointer-events-auto"
      style={{
        backgroundColor: 'rgba(4, 7, 9, 0.56)',
        backdropFilter: 'blur(12px) brightness(0.35)',
        WebkitBackdropFilter: 'blur(12px) brightness(0.35)',
        touchAction: 'auto',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={tInv.title}
    >
      {/* Atmospheric 35mm Film Grain + Darkroom Vignette */}
      <div className="studio-film-grain pointer-events-none fixed inset-0 opacity-[0.09]" />
      <div className="vhs-vignette pointer-events-none fixed inset-0 opacity-85" />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-5xl my-auto space-y-6 sm:space-y-8"
      >
        {/* Top Clinical Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#d8f3ff]/12 pb-4">
          <div className="space-y-1">
            <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.26em] text-red-400/85 uppercase">
              {tInv.subtitle}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[0.12em] text-[#eef4f6] uppercase">
              {tInv.title}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono text-[10px] tracking-[0.18em] text-[#9eb5bc]/75 uppercase">
              {tInv.closeHint}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 bg-[#0b1217]/80 hover:bg-[#141f27] border border-[#d8f3ff]/20 hover:border-[#d8f3ff]/50 font-mono text-xs tracking-[0.16em] text-[#e6f3f6] uppercase cursor-pointer transition-colors"
              aria-label={tInv.closeBtn}
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>{tInv.closeBtn}</span>
            </button>
          </div>
        </div>

        {/* Organic Examination Table: Left Scavenged Items | Right Shrinking Brain */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_0.95fr] gap-6 lg:gap-9 items-start">
          {/* Left Column: Floating Scavenged Items (Zero Rigid Grid Boxes) */}
          <div className="min-h-[260px] flex flex-col justify-center">
            {items.length === 0 ? (
              <div className="py-14 px-4 text-center space-y-3 border border-dashed border-[#d8f3ff]/10 bg-[#070b0e]/40">
                <p className="font-mono text-xs sm:text-sm tracking-[0.2em] text-[#9fb7be]/65 uppercase leading-relaxed">
                  {tInv.emptyState}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.18, delay: idx * 0.03 }}
                    className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 sm:px-5 py-4 bg-[#080e12]/74 hover:bg-[#0d161d]/86 border border-[#d8f3ff]/12 hover:border-[#d8f3ff]/30 transition-colors"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div
                        className={`w-11 h-11 shrink-0 flex items-center justify-center bg-[#06090c]/90 border ${item.accentClass}`}
                      >
                        {item.icon}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-display text-lg font-bold tracking-[0.08em] text-[#eef5f7] uppercase">
                            {item.name}
                          </h3>
                          <span className="font-mono text-xs font-semibold tabular-nums px-2 py-0.5 bg-[#05080a]/90 border border-[#d8f3ff]/15 text-[#9fd7e6]">
                            {item.badge}
                          </span>
                        </div>
                        <p className="font-sans text-xs sm:text-[13px] leading-relaxed text-[#a8bfc6]/82">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {item.usableKind && item.actionLabel && (
                      <button
                        type="button"
                        onClick={() => onUseItem(item.usableKind!)}
                        className="min-h-[42px] shrink-0 self-start sm:self-center px-4 py-2 bg-[#111c22]/90 hover:bg-[#d8e8ec] text-[#e8f4f7] hover:text-[#070b0d] border border-[#d8f3ff]/25 hover:border-white font-mono text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {item.actionLabel}
                      </button>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Live Shrinking Human Brain */}
          <div className="space-y-3">
            <BrainSanityVisual sanity={hud.sanity} language={hud.language} />
            {hud.bleeding && (
              <div className="px-3.5 py-2.5 bg-red-950/60 border border-red-400/55 space-y-1">
                <div className="font-mono text-[10px] font-bold tracking-[0.16em] text-red-200 uppercase">
                  {tInv.bleedingLabel}
                </div>
                <p className="font-sans text-xs text-red-200/85 leading-snug">
                  {tInv.bleedingHint}
                </p>
              </div>
            )}
            <div className="flex items-center justify-between px-3 py-2 bg-[#070b0e]/60 border border-[#d8f3ff]/10 font-mono text-[10px] tracking-[0.16em] text-[#8ab4c2]/75 uppercase">
              <span>{t.pause.keysLabel}</span>
              <span className="tabular-nums text-[#dceef3]">
                {hud.generatorsLit}/{hud.totalGenerators}
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
