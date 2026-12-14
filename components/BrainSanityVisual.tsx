'use client';

import { useEffect, useRef } from 'react';
import { I18N } from '@/lib/game/i18n';
import { Language } from '@/lib/game/types';

interface BrainSanityVisualProps {
  sanity: number;
  language: Language;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export default function BrainSanityVisual({ sanity, language }: BrainSanityVisualProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sanityRef = useRef(sanity);

  useEffect(() => {
    sanityRef.current = sanity;
  }, [sanity]);

  const tInv = I18N[language].inventory;
  const clamped = Math.max(10, Math.min(100, Math.round(sanity)));
  const statusLabel =
    clamped >= 78
      ? tInv.brainStates.stable
      : clamped >= 52
        ? tInv.brainStates.uneasy
        : clamped >= 28
          ? tInv.brainStates.shrinking
          : tInv.brainStates.critical;

  const statusTone =
    clamped >= 78
      ? 'text-[#a6e6dc] border-[#a6e6dc]/25'
      : clamped >= 52
        ? 'text-amber-300 border-amber-400/35'
        : clamped >= 28
          ? 'text-orange-400 border-orange-400/40'
          : 'text-red-400 border-red-500/50';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let startTime = performance.now();
    let displayScale = 1.0 - Math.max(0, Math.min(1, (100 - sanityRef.current) / 90)) * 0.55;

    const renderFrame = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssSize = 232;
      const targetSize = Math.round(cssSize * dpr);

      if (canvas.width !== targetSize || canvas.height !== targetSize) {
        canvas.width = targetSize;
        canvas.height = targetSize;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssSize, cssSize);

      const currentSanity = Math.max(10, Math.min(100, sanityRef.current));
      const atrophy = Math.max(0, Math.min(1, (100 - currentSanity) / 90)); // 0 (100%) -> 1 (10%)
      const targetScale = 1.0 - atrophy * 0.55; // Shrinks physically from 1.0 down to 0.45
      displayScale += (targetScale - displayScale) * 0.12;

      const cx = cssSize / 2;
      const cy = cssSize / 2;

      // Irregular strained heartbeat rhythm (faster & double-beating at low sanity)
      const bpm = lerp(64, 136, atrophy);
      const beatPhase = (elapsed * (bpm / 60)) % 1;
      const primaryBeat = Math.exp(-Math.pow((beatPhase - 0.14) / 0.06, 2));
      const secondaryBeat =
        atrophy > 0.35
          ? 0.7 * Math.exp(-Math.pow((beatPhase - 0.31) / 0.05, 2))
          : 0.35 * Math.exp(-Math.pow((beatPhase - 0.28) / 0.05, 2));
      const pulse = primaryBeat + secondaryBeat;

      // Erratic low-sanity twitching
      const twitchTrigger = atrophy > 0.28 && Math.sin(elapsed * 21.7) * Math.cos(elapsed * 13.3) > 0.72;
      const twitchX = twitchTrigger ? (Math.sin(elapsed * 89) * 3.2 * atrophy) : Math.sin(elapsed * 5.2) * 0.6 * atrophy;
      const twitchY = twitchTrigger ? (Math.cos(elapsed * 73) * 2.6 * atrophy) : Math.cos(elapsed * 4.4) * 0.6 * atrophy;
      const twitchRot = twitchTrigger ? Math.sin(elapsed * 61) * 0.065 * atrophy : Math.sin(elapsed * 1.9) * 0.014;

      // 1. Static Dark-Room Specimen Calibration Ring (100% Baseline Reference)
      ctx.save();
      ctx.translate(cx, cy);

      const bgGlow = ctx.createRadialGradient(0, 0, 14, 0, 0, 96);
      bgGlow.addColorStop(
        0,
        `rgba(${Math.round(lerp(90, 155, atrophy))}, ${Math.round(lerp(35, 18, atrophy))}, ${Math.round(lerp(42, 46, atrophy))}, ${0.22 + pulse * 0.08})`
      );
      bgGlow.addColorStop(1, 'rgba(6, 9, 12, 0)');
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.fill();

      // Static 100% baseline ring & faint surgical crosshairs
      ctx.strokeStyle = 'rgba(180, 224, 232, 0.16)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner 45% atrophy danger ring
      ctx.strokeStyle = atrophy > 0.55 ? 'rgba(220, 38, 38, 0.34)' : 'rgba(180, 224, 232, 0.08)';
      ctx.beginPath();
      ctx.arc(0, 0, 82 * 0.45, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const r0 = i % 2 === 0 ? 85 : 83;
        const r1 = i % 2 === 0 ? 92 : 88;
        ctx.strokeStyle = 'rgba(180, 224, 232, 0.22)';
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
        ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Physical Shrinking Brain (Scale 1.0 -> 0.45)
      const pulseScale = 1 + pulse * (0.022 + atrophy * 0.032);
      const finalScale = displayScale * pulseScale;

      ctx.save();
      ctx.translate(cx + twitchX, cy + twitchY);
      ctx.rotate(twitchRot);
      ctx.scale(finalScale, finalScale);

      // Healthy pinkish-grey -> Necrotic dehydrated pale purple-grey
      const rHi = Math.round(lerp(222, 128, atrophy));
      const gHi = Math.round(lerp(154, 106, atrophy));
      const bHi = Math.round(lerp(160, 140, atrophy));

      const rMid = Math.round(lerp(178, 86, atrophy));
      const gMid = Math.round(lerp(114, 68, atrophy));
      const bMid = Math.round(lerp(122, 98, atrophy));

      const rDark = Math.round(lerp(102, 44, atrophy));
      const gDark = Math.round(lerp(56, 30, atrophy));
      const bDark = Math.round(lerp(64, 54, atrophy));

      const sulciAlpha = lerp(0.55, 0.92, atrophy);
      const fissurePinch = 1 - atrophy * 0.14;

      // Subtle Brainstem & Cerebellum at the bottom posterior
      ctx.fillStyle = `rgb(${rDark}, ${gDark}, ${bDark})`;
      ctx.beginPath();
      ctx.ellipse(0, 58, 7.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cerebellum striations
      ctx.beginPath();
      ctx.ellipse(-18, 46, 20, 14, -0.25, 0, Math.PI * 2);
      ctx.ellipse(18, 46, 20, 14, 0.25, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${Math.round(lerp(142, 66, atrophy))}, ${Math.round(lerp(86, 52, atrophy))}, ${Math.round(lerp(94, 78, atrophy))})`;
      ctx.fill();

      // Draw Left & Right Cerebral Hemispheres
      const drawHemisphere = (side: -1 | 1) => {
        ctx.save();
        ctx.scale(side, 1);

        // Soft organic hemisphere path (frontal lobe narrower, parietal wider, occipital tapered)
        ctx.beginPath();
        ctx.moveTo(2.4, -64);
        ctx.bezierCurveTo(22, -66, 46, -50, 56, -24);
        ctx.bezierCurveTo(64, -2, 63, 28, 48, 48);
        ctx.bezierCurveTo(34, 64, 12, 62, 2.4, 52);
        ctx.bezierCurveTo(1.5, 16, 1.5, -24, 2.4, -64);
        ctx.closePath();

        // Main wet organic shading
        const grad = ctx.createRadialGradient(22, -22, 6, 28, 4, 70);
        grad.addColorStop(0, `rgb(${rHi}, ${gHi}, ${bHi})`);
        grad.addColorStop(0.55, `rgb(${rMid}, ${gMid}, ${bMid})`);
        grad.addColorStop(1, `rgb(${rDark}, ${gDark}, ${bDark})`);
        ctx.fillStyle = grad;
        ctx.fill();

        // Outer wet rim highlight
        ctx.strokeStyle = `rgba(255, 224, 228, ${lerp(0.24, 0.1, atrophy)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Clip interior for sulci fissures, pulsing arteries, and specular shine
        ctx.clip();

        // Deepening Sulci / Gyri Folds
        const folds: Array<[number, number, number, number, number, number]> = [
          [7, -48, 22, -42, 34, -32],
          [11, -34, 30, -30, 44, -14],
          [6, -18, 24, -12, 48, 2],
          [14, -4, 36, 4, 54, 18],
          [8, 12, 28, 18, 44, 34],
          [10, 30, 26, 38, 36, 50],
          [22, -52, 34, -40, 46, -24],
          [28, -14, 38, -2, 42, 16],
        ];

        for (let i = 0; i < folds.length; i++) {
          const [x0, y0, cx1, cy1, x1, y1] = folds[i];
          const shrinkShift = (i % 2 === 0 ? 1 : -1) * atrophy * 1.4;
          // Dark deep fissure
          ctx.strokeStyle = `rgba(24, 10, 18, ${sulciAlpha})`;
          ctx.lineWidth = lerp(2.2, 3.6, atrophy);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x0 * fissurePinch, y0 + shrinkShift);
          ctx.quadraticCurveTo(cx1, cy1, x1 * fissurePinch, y1 - shrinkShift);
          ctx.stroke();

          // Wet gyrus ridge highlight beside fold
          ctx.strokeStyle = `rgba(255, 210, 215, ${lerp(0.22, 0.08, atrophy)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(x0 * fissurePinch + 1.5, y0 + shrinkShift - 1.5);
          ctx.quadraticCurveTo(cx1 + 1.5, cy1 - 1.5, x1 * fissurePinch + 1.5, y1 - shrinkShift - 1.5);
          ctx.stroke();
        }

        // Pulsing Arterial Blood Vessels
        const veinAlpha = lerp(0.28, 0.88, atrophy) * (0.72 + pulse * 0.45);
        ctx.strokeStyle = `rgba(${Math.round(lerp(165, 215, atrophy))}, ${Math.round(lerp(32, 16, atrophy))}, ${Math.round(lerp(42, 36, atrophy))}, ${Math.min(1, veinAlpha)})`;
        ctx.lineWidth = lerp(0.9, 1.55, atrophy) + pulse * 0.45;

        ctx.beginPath();
        ctx.moveTo(5, -6);
        ctx.bezierCurveTo(18, -12, 29, -25, 42, -32);
        ctx.moveTo(22, -16);
        ctx.bezierCurveTo(28, -28, 25, -42, 18, -54);
        ctx.moveTo(12, 10);
        ctx.bezierCurveTo(26, 14, 38, 24, 46, 36);
        ctx.moveTo(28, 17);
        ctx.bezierCurveTo(36, 9, 46, 8, 52, 16);
        ctx.stroke();

        // Wet Membrane Specular Gloss
        const spec = ctx.createRadialGradient(20, -26, 2, 22, -22, 28);
        spec.addColorStop(0, `rgba(255, 244, 246, ${lerp(0.32, 0.18, atrophy)})`);
        spec.addColorStop(1, 'rgba(255, 244, 246, 0)');
        ctx.fillStyle = spec;
        ctx.beginPath();
        ctx.arc(22, -22, 28, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      };

      drawHemisphere(-1);
      drawHemisphere(1);

      // Deep Median Longitudinal Fissure Shadow
      ctx.strokeStyle = `rgba(14, 5, 10, ${lerp(0.75, 0.96, atrophy)})`;
      ctx.lineWidth = lerp(2.8, 4.2, atrophy);
      ctx.beginPath();
      ctx.moveTo(0, -64);
      ctx.lineTo(0, 54);
      ctx.stroke();

      // Critical neurological red flash arcs
      if (atrophy > 0.55 && pulse > 0.55) {
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.42 * atrophy})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, -6, 36, -0.5, 0.7);
        ctx.stroke();
      }

      ctx.restore();
      ctx.restore();

      rafId = requestAnimationFrame(renderFrame);
    };

    startTime = performance.now();
    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col items-center justify-between bg-[#080d11]/72 border border-[#d8f3ff]/12 p-5 sm:p-6 space-y-4">
      <div className="w-full flex items-center justify-between gap-3 border-b border-[#d8f3ff]/10 pb-3">
        <div className="space-y-0.5">
          <div className="font-mono text-[10px] tracking-[0.22em] text-[#8ab4c2]/75 uppercase">
            {tInv.brainIntegrityLabel}
          </div>
          <h3 className="font-display text-lg sm:text-xl font-bold tracking-[0.12em] text-[#edf4f6] uppercase">
            {tInv.brainTitle}
          </h3>
        </div>
        <div className="text-right">
          <span className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#eef4f6]">
            {clamped}%
          </span>
        </div>
      </div>

      {/* Live Procedural Shrinking Brain Canvas */}
      <div className="relative flex items-center justify-center py-1">
        <canvas
          ref={canvasRef}
          className="w-[216px] h-[216px] sm:w-[232px] sm:h-[232px]"
          aria-label={`${tInv.brainTitle}: ${clamped}%`}
        />
      </div>

      <div className="w-full space-y-2.5">
        <div
          className={`w-full px-3 py-1.5 border bg-[#06090c]/85 text-center font-mono text-[11px] font-semibold tracking-[0.18em] uppercase ${statusTone}`}
        >
          {statusLabel}
        </div>
        <p className="font-mono text-[10px] leading-relaxed tracking-[0.06em] text-[#9eb5bc]/80 text-center">
          {tInv.brainHint}
        </p>
      </div>
    </div>
  );
}
