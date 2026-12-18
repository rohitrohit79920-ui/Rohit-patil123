import React, { useMemo } from 'react';
import type { PharmacokineticsData } from '../../types/pharmacology';

interface PkCurveChartProps {
  pk: PharmacokineticsData;
  drugName: string;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export const PkCurveChart: React.FC<PkCurveChartProps> = ({ pk, drugName }) => {
  const shape = pk.curveShape;
  const tp = clamp(shape?.tPeakRatio ?? 0.22, 0.08, 0.55);
  const th = clamp(shape?.tHalfRatio ?? 0.42, 0.15, 0.85);
  const mec = clamp(shape?.mecRatio ?? 0.24, 0.12, 0.45);
  const mtc = clamp(shape?.mtcRatio ?? 0.84, Math.max(mec + 0.2, 0.68), 0.95);
  const peak = clamp(shape?.peakRatio ?? 0.66, mec + 0.12, mtc - 0.06);
  const xMaxLabel = shape?.labelXMax || '24 hr';

  const W = 680;
  const H = 260;
  const padL = 56;
  const padR = 112;
  const padT = 24;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const { linePath, areaPath, peakX, peakY, mecY, mtcY, onsetX, offsetX } = useMemo(() => {
    const samples = 120;
    const pts: Array<{ u: number; c: number; x: number; y: number }> = [];
    // Smooth absorption-elimination shape anchored to peak at u = tp and half-life decay factor th
    const kElim = Math.LN2 / Math.max(0.12, th);
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      let c = 0;
      if (u <= tp) {
        const s = u / tp;
        // Smooth concave rise with zero slope at peak
        c = peak * Math.sin((s * Math.PI) / 2);
      } else {
        const dt = u - tp;
        c = peak * Math.exp(-kElim * dt);
      }
      const x = padL + u * plotW;
      const y = padT + (1 - c) * plotH;
      pts.push({ u, c, x, y });
    }

    const dLine = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const baseY = padT + plotH;
    const dArea = `${dLine} L ${(padL + plotW).toFixed(1)} ${baseY.toFixed(1)} L ${padL.toFixed(1)} ${baseY.toFixed(1)} Z`;

    const above = pts.filter((p) => p.c >= mec);
    const firstAbove = above[0];
    const lastAbove = above[above.length - 1];

    return {
      linePath: dLine,
      areaPath: dArea,
      peakX: padL + tp * plotW,
      peakY: padT + (1 - peak) * plotH,
      mecY: padT + (1 - mec) * plotH,
      mtcY: padT + (1 - mtc) * plotH,
      onsetX: firstAbove ? firstAbove.x : null,
      offsetX: lastAbove ? lastAbove.x : null,
    };
  }, [tp, th, mec, mtc, peak, plotW, plotH]);

  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/70 dark:bg-[#0b1220] p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Schematic Plasma Concentration–Time Profile
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Single-dose kinetic illustration for {drugName} showing relative onset, Cmax, and therapeutic window
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Onset {pk.onset} · Tmax {pk.peak} · t½ {pk.halfLife}
        </span>
      </div>

      <div className="w-full overflow-x-auto pm-scroll">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Schematic plasma concentration versus time curve for ${drugName}`}
          className="w-full min-w-[480px] h-auto select-none"
        >
          <defs>
            <linearGradient id="pmPkArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Therapeutic window shaded band */}
          <rect
            x={padL}
            y={mtcY}
            width={plotW}
            height={Math.max(4, mecY - mtcY)}
            className="fill-emerald-500/10 dark:fill-emerald-400/10"
          />

          {/* Subtle horizontal grid */}
          {[0.25, 0.5, 0.75].map((frac) => {
            const gy = padT + frac * plotH;
            return (
              <line
                key={frac}
                x1={padL}
                y1={gy}
                x2={padL + plotW}
                y2={gy}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="1"
              />
            );
          })}

          {/* Axes */}
          <line
            x1={padL}
            y1={padT}
            x2={padL}
            y2={padT + plotH}
            className="stroke-slate-400 dark:stroke-slate-600"
            strokeWidth="1.2"
          />
          <line
            x1={padL}
            y1={padT + plotH}
            x2={padL + plotW}
            y2={padT + plotH}
            className="stroke-slate-400 dark:stroke-slate-600"
            strokeWidth="1.2"
          />

          {/* MTC & MEC lines */}
          <line
            x1={padL}
            y1={mtcY}
            x2={padL + plotW}
            y2={mtcY}
            className="stroke-rose-500/80 dark:stroke-rose-400/75"
            strokeWidth="1.2"
            strokeDasharray="5 4"
          />
          <text
            x={padL + plotW + 8}
            y={mtcY + 4}
            className="fill-rose-600 dark:fill-rose-400 text-[10px] font-mono"
          >
            MTC (toxic)
          </text>

          <line
            x1={padL}
            y1={mecY}
            x2={padL + plotW}
            y2={mecY}
            className="stroke-emerald-600/80 dark:stroke-emerald-400/75"
            strokeWidth="1.2"
            strokeDasharray="5 4"
          />
          <text
            x={padL + plotW + 8}
            y={mecY + 4}
            className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-mono"
          >
            MEC (effective)
          </text>

          {/* Therapeutic window label */}
          <text
            x={padL + plotW + 8}
            y={(mtcY + mecY) / 2 + 3}
            className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-sans"
          >
            Therapeutic range
          </text>

          {/* Curve area & stroke */}
          <path d={areaPath} fill="url(#pmPkArea)" />
          <path
            d={linePath}
            fill="none"
            className="stroke-blue-700 dark:stroke-cyan-400"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Duration bracket along MEC */}
          {onsetX !== null && offsetX !== null && offsetX - onsetX > 36 && (
            <g>
              <line
                x1={onsetX}
                y1={mecY + 12}
                x2={offsetX}
                y2={mecY + 12}
                className="stroke-slate-600 dark:stroke-slate-300"
                strokeWidth="1.1"
              />
              <line
                x1={onsetX}
                y1={mecY + 8}
                x2={onsetX}
                y2={mecY + 16}
                className="stroke-slate-600 dark:stroke-slate-300"
                strokeWidth="1.1"
              />
              <line
                x1={offsetX}
                y1={mecY + 8}
                x2={offsetX}
                y2={mecY + 16}
                className="stroke-slate-600 dark:stroke-slate-300"
                strokeWidth="1.1"
              />
              <text
                x={(onsetX + offsetX) / 2}
                y={mecY + 25}
                textAnchor="middle"
                className="fill-slate-600 dark:fill-slate-300 text-[10px] font-sans"
              >
                Duration of action
              </text>
            </g>
          )}

          {/* Peak Cmax / Tmax indicator */}
          <line
            x1={peakX}
            y1={peakY}
            x2={peakX}
            y2={padT + plotH}
            className="stroke-blue-600/40 dark:stroke-cyan-400/40"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle
            cx={peakX}
            cy={peakY}
            r="4.5"
            className="fill-blue-700 dark:fill-cyan-400 stroke-white dark:stroke-[#0b1220]"
            strokeWidth="2"
          />
          <text
            x={peakX + 8}
            y={Math.max(padT + 10, peakY - 8)}
            className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-mono font-medium"
          >
            Cmax / Tmax
          </text>

          {/* Axis labels */}
          <text
            x={padL}
            y={padT + plotH + 18}
            className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
          >
            0
          </text>
          <text
            x={padL + plotW / 2}
            y={padT + plotH + 30}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 text-[10.5px] font-sans"
          >
            Time after administration (schematic)
          </text>
          <text
            x={padL + plotW}
            y={padT + plotH + 18}
            textAnchor="end"
            className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
          >
            {xMaxLabel}
          </text>

          <text
            x={16}
            y={padT + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 16 ${padT + plotH / 2})`}
            className="fill-slate-500 dark:fill-slate-400 text-[10.5px] font-sans"
          >
            Plasma conc. (relative)
          </text>
        </svg>
      </div>

      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
        Illustrative schematic curve reflecting relative absorption and elimination kinetics — not a measured patient assay or dosing chart.
      </p>
    </div>
  );
};
