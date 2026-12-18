import React from 'react';
import type { StageTemplate } from '../../types/pharmacology';

interface StageBackdropProps {
  template: StageTemplate;
  compartments: {
    topLabel: string;
    middleLabel?: string;
    bottomLabel: string;
  };
  isDark: boolean;
}

const MEMBRANE_TEMPLATES = new Set<StageTemplate>([
  'nephron',
  'cardiac_gpcr',
  'airway_smooth_muscle',
  'synapse_neuron',
  'gastric_parietal',
  'hepatic_metabolic',
  'vascular_endothelium',
  'microbial_cell',
  'endocrine_pancreas',
  'generic_membrane',
]);

export const StageBackdrop: React.FC<StageBackdropProps> = ({ template, compartments, isDark }) => {
  const showMembrane = MEMBRANE_TEMPLATES.has(template);
  const bgTop =
    template === 'gastric_parietal'
      ? isDark ? '#1a1118' : '#fef2f2'
      : template === 'airway_smooth_muscle'
        ? isDark ? '#091624' : '#f0f9ff'
        : template === 'nephron'
          ? isDark ? '#0b1829' : '#f0f9ff'
          : isDark ? '#0a1222' : '#f1f5f9';

  const bgBottom =
    template === 'hepatic_metabolic'
      ? isDark ? '#0f1626' : '#f8fafc'
      : template === 'cardiac_gpcr'
        ? isDark ? '#101425' : '#f8fafc'
        : isDark ? '#080e1a' : '#ffffff';

  const gridStroke = isDark ? 'rgba(148, 163, 184, 0.06)' : 'rgba(15, 23, 42, 0.05)';
  const labelFill = isDark ? 'rgba(148, 163, 184, 0.78)' : 'rgba(71, 85, 105, 0.85)';
  const headFill = isDark ? '#1e3a5f' : '#94a3b8';
  const headStroke = isDark ? '#38bdf8' : '#475569';
  const tailStroke = isDark ? 'rgba(100, 145, 200, 0.34)' : 'rgba(100, 116, 139, 0.32)';
  const bilayerBg = isDark ? 'rgba(15, 31, 56, 0.65)' : 'rgba(203, 213, 225, 0.38)';

  const headCount = 46;
  const heads = Array.from({ length: headCount }, (_, i) => 16 + i * 21.5);

  return (
    <g aria-hidden="true">
      <defs>
        <pattern id="pm-micro-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke={gridStroke} strokeWidth="1" />
        </pattern>
        <linearGradient id="pm-stage-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bgTop} />
          <stop offset="50%" stopColor={isDark ? '#0c1526' : '#f8fafc'} />
          <stop offset="100%" stopColor={bgBottom} />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="1000" height="540" fill="url(#pm-stage-grad)" />
      <rect x="0" y="0" width="1000" height="540" fill="url(#pm-micro-grid)" />

      {/* Specialized subtle anatomical silhouette */}
      {template === 'enzyme_pathway' && (
        <g opacity={isDark ? 0.25 : 0.35}>
          <ellipse cx="500" cy="270" rx="340" ry="185" fill="none" stroke={isDark ? '#1e3a8a' : '#cbd5e1'} strokeWidth="1.5" strokeDasharray="6 8" />
          <ellipse cx="500" cy="270" rx="220" ry="115" fill="none" stroke={isDark ? '#0e7490' : '#bae6fd'} strokeWidth="1" />
        </g>
      )}

      {template === 'immune_inflammatory' && (
        <g opacity={isDark ? 0.22 : 0.3}>
          <circle cx="500" cy="270" r="210" fill="none" stroke={isDark ? '#0284c7' : '#93c5fd'} strokeWidth="1.5" strokeDasharray="10 6" />
          <circle cx="500" cy="270" r="120" fill="none" stroke={isDark ? '#06b6d4' : '#67e8f9'} strokeWidth="1" />
        </g>
      )}

      {template === 'airway_smooth_muscle' && (
        <g opacity={isDark ? 0.2 : 0.25}>
          {[365, 395, 425, 455].map((y) => (
            <path
              key={y}
              d={`M 0 ${y} Q 250 ${y - 12}, 500 ${y} T 1000 ${y}`}
              fill="none"
              stroke={isDark ? '#0ea5e9' : '#0284c7'}
              strokeWidth="2"
            />
          ))}
        </g>
      )}

      {template === 'cardiac_gpcr' && (
        <g opacity={isDark ? 0.14 : 0.16}>
          <path
            d="M 0 470 L 210 470 L 230 452 L 246 470 L 270 470 L 284 415 L 298 492 L 314 470 L 348 456 L 372 470 L 660 470 L 680 452 L 696 470 L 720 470 L 734 415 L 748 492 L 764 470 L 798 456 L 822 470 L 1000 470"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
          />
        </g>
      )}

      {template === 'hepatic_metabolic' && (
        <g opacity={isDark ? 0.22 : 0.28}>
          <path
            d="M 140 540 C 140 390, 460 390, 460 540"
            fill={isDark ? 'rgba(30, 58, 138, 0.18)' : 'rgba(191, 219, 254, 0.28)'}
            stroke={isDark ? '#3b82f6' : '#60a5fa'}
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />
        </g>
      )}

      {template === 'nephron' && (
        <g>
          {/* Subtle basolateral divider line at bottom */}
          <line
            x1="0"
            y1="398"
            x2="1000"
            y2="398"
            stroke={isDark ? 'rgba(56, 189, 248, 0.2)' : 'rgba(14, 116, 144, 0.22)'}
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          {/* Subtle tight junction vertical seams */}
          <line x1="840" y1="228" x2="840" y2="398" stroke={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.24)'} strokeWidth="2" strokeDasharray="3 4" />
          <line x1="862" y1="228" x2="862" y2="398" stroke={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.24)'} strokeWidth="2" strokeDasharray="3 4" />
        </g>
      )}

      {/* Phospholipid bilayer */}
      {showMembrane && (
        <g>
          <rect x="0" y="236" width="1000" height="62" fill={bilayerBg} />
          <line x1="0" y1="236" x2="1000" y2="236" stroke={isDark ? 'rgba(56,189,248,0.24)' : 'rgba(71,85,105,0.25)'} strokeWidth="1" />
          <line x1="0" y1="298" x2="1000" y2="298" stroke={isDark ? 'rgba(56,189,248,0.24)' : 'rgba(71,85,105,0.25)'} strokeWidth="1" />
          {heads.map((hx, idx) => (
            <g key={idx}>
              {/* Top hydrophobic tails */}
              <path
                d={`M ${hx - 2.5} 242 Q ${hx - 4} 254, ${hx - 1.5} 264 M ${hx + 2.5} 242 Q ${hx + 4} 254, ${hx + 1.5} 264`}
                stroke={tailStroke}
                strokeWidth="1.2"
                fill="none"
              />
              {/* Bottom hydrophobic tails */}
              <path
                d={`M ${hx - 2.5} 292 Q ${hx - 4} 280, ${hx - 1.5} 270 M ${hx + 2.5} 292 Q ${hx + 4} 280, ${hx + 1.5} 270`}
                stroke={tailStroke}
                strokeWidth="1.2"
                fill="none"
              />
              <circle cx={hx} cy={236} r={5.4} fill={headFill} stroke={headStroke} strokeOpacity={0.45} strokeWidth="0.9" />
              <circle cx={hx} cy={298} r={5.4} fill={headFill} stroke={headStroke} strokeOpacity={0.45} strokeWidth="0.9" />
            </g>
          ))}
        </g>
      )}

      {/* Non-membrane horizontal subtle tier rules */}
      {!showMembrane && (
        <g>
          <line x1="24" y1="186" x2="976" y2="186" stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.09)'} strokeDasharray="4 6" />
          <line x1="24" y1="356" x2="976" y2="356" stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.09)'} strokeDasharray="4 6" />
        </g>
      )}

      {/* Clean unboxed compartment annotations */}
      <text x="24" y="30" fill={labelFill} fontSize="11.5" fontFamily="IBM Plex Mono, monospace" fontWeight="500">
        {compartments.topLabel}
      </text>
      {compartments.middleLabel && (
        <text
          x="24"
          y={showMembrane ? 221 : 206}
          fill={labelFill}
          fontSize="11"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="500"
        >
          {compartments.middleLabel}
        </text>
      )}
      <text x="24" y="518" fill={labelFill} fontSize="11.5" fontFamily="IBM Plex Mono, monospace" fontWeight="500">
        {compartments.bottomLabel}
      </text>
    </g>
  );
};
