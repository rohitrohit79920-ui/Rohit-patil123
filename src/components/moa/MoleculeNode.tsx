import React from 'react';
import type { SceneNode } from '../../types/pharmacology';

interface MoleculeNodeProps {
  node: SceneNode;
  cx: number;
  cy: number;
  selected: boolean;
  showLabels: boolean;
  isDark: boolean;
  isPlaying: boolean;
  onSelect: (node: SceneNode) => void;
}

const PALETTE: Record<
  NonNullable<SceneNode['colorHint']>,
  { stroke: string; fillDark: string; fillLight: string; accent: string; textDark: string; textLight: string }
> = {
  cobalt: {
    stroke: '#3b82f6',
    fillDark: '#102347',
    fillLight: '#dbeafe',
    accent: '#60a5fa',
    textDark: '#eff6ff',
    textLight: '#1e3a8a',
  },
  cyan: {
    stroke: '#06b6d4',
    fillDark: '#0a2a38',
    fillLight: '#cffafe',
    accent: '#22d3ee',
    textDark: '#ecfeff',
    textLight: '#155e75',
  },
  emerald: {
    stroke: '#10b981',
    fillDark: '#092b22',
    fillLight: '#d1fae5',
    accent: '#34d399',
    textDark: '#ecfdf5',
    textLight: '#065f46',
  },
  amber: {
    stroke: '#f59e0b',
    fillDark: '#332208',
    fillLight: '#fef3c7',
    accent: '#fbbf24',
    textDark: '#fffbeb',
    textLight: '#92400e',
  },
  rose: {
    stroke: '#f43f5e',
    fillDark: '#360d19',
    fillLight: '#ffe4e6',
    accent: '#fb7185',
    textDark: '#fff1f2',
    textLight: '#9f1239',
  },
  slate: {
    stroke: '#64748b',
    fillDark: '#162033',
    fillLight: '#e2e8f0',
    accent: '#94a3b8',
    textDark: '#f1f5f9',
    textLight: '#1e293b',
  },
};

function resolvePalette(node: SceneNode) {
  if (node.colorHint && PALETTE[node.colorHint]) return PALETTE[node.colorHint];
  switch (node.state) {
    case 'blocked':
    case 'inhibited':
    case 'damaged':
      return PALETTE.rose;
    case 'hyperactive':
    case 'elevated':
      return PALETTE.amber;
    case 'restored':
    case 'activated':
      return PALETTE.emerald;
    default:
      return node.kind === 'drug' ? PALETTE.cyan : PALETTE.cobalt;
  }
}

export const MoleculeNode: React.FC<MoleculeNodeProps> = ({
  node,
  cx,
  cy,
  selected,
  showLabels,
  isDark,
  isPlaying,
  onSelect,
}) => {
  const pal = resolvePalette(node);
  const fill = isDark ? pal.fillDark : pal.fillLight;
  const labelColor = isDark ? '#f1f5f9' : '#0f172a';
  const subColor = isDark ? '#94a3b8' : '#475569';
  const isBlocked = node.state === 'blocked' || node.state === 'inhibited';

  const motionClass = !isPlaying
    ? ''
    : node.state === 'hyperactive'
      ? 'pm-node-hyper'
      : node.kind === 'drug' || node.kind === 'ion' || node.kind === 'neurotransmitter'
        ? 'pm-node-float'
        : node.state === 'activated' || node.state === 'entering'
          ? 'pm-node-breathe'
          : '';

  const renderGlyph = () => {
    switch (node.kind) {
      case 'drug':
        return (
          <g>
            {/* Faceted hexagonal aromatic drug crystal */}
            <polygon
              points="0,-24 21,-12 21,12 0,24 -21,12 -21,-12"
              fill={fill}
              stroke={pal.stroke}
              strokeWidth="2.4"
            />
            <polygon
              points="0,-13 11,-6.5 11,6.5 0,13 -11,6.5 -11,-6.5"
              fill={pal.accent}
              fillOpacity={0.28}
              stroke={pal.accent}
              strokeWidth="1.2"
            />
            <circle cx="0" cy="0" r="3.5" fill={pal.accent} />
          </g>
        );
      case 'receptor_gpcr':
        return (
          <g>
            {/* 7-TM serpentine alpha-helix barrels */}
            {[-24, -12, 0, 12, 24].map((dx, i) => (
              <rect
                key={i}
                x={dx - 4.5}
                y={-28 + (i % 2 === 0 ? 0 : 4)}
                width="9"
                height={i % 2 === 0 ? 54 : 46}
                rx="4.5"
                fill={fill}
                stroke={pal.stroke}
                strokeWidth="2"
              />
            ))}
            {/* Extracellular binding cleft arcs */}
            <path d="M -18 -26 Q 0 -38, 18 -26" fill="none" stroke={pal.accent} strokeWidth="2" />
            <path d="M -18 26 Q 0 36, 18 26" fill="none" stroke={pal.accent} strokeWidth="1.8" />
          </g>
        );
      case 'transporter':
        return (
          <g>
            {/* Symmetric two-domain transmembrane carrier */}
            <path
              d="M -28 -28 C -10 -28, -6 -10, -8 0 C -6 10, -10 28, -28 28 C -36 14, -36 -14, -28 -28 Z"
              fill={fill}
              stroke={pal.stroke}
              strokeWidth="2.3"
            />
            <path
              d="M 28 -28 C 10 -28, 6 -10, 8 0 C 6 10, 10 28, 28 28 C 36 14, 36 -14, 28 -28 Z"
              fill={fill}
              stroke={pal.stroke}
              strokeWidth="2.3"
            />
            <line
              x1="0"
              y1="-24"
              x2="0"
              y2="24"
              stroke={isBlocked ? '#f43f5e' : pal.accent}
              strokeWidth="2"
              strokeDasharray={isBlocked ? '2 3' : '5 3'}
            />
          </g>
        );
      case 'receptor_ion':
        return (
          <g>
            <rect x="-24" y="-26" width="14" height="52" rx="6" fill={fill} stroke={pal.stroke} strokeWidth="2.2" />
            <rect x="10" y="-26" width="14" height="52" rx="6" fill={fill} stroke={pal.stroke} strokeWidth="2.2" />
            {isBlocked ? (
              <rect x="-10" y="-5" width="20" height="10" rx="2" fill="#f43f5e" />
            ) : (
              <path d="M 0 -20 L 0 20" stroke={pal.accent} strokeWidth="2.2" strokeDasharray="4 3" />
            )}
          </g>
        );
      case 'enzyme':
        return (
          <g>
            {/* Bilobed enzyme with sculpted catalytic pocket */}
            <path
              d="M -28 -6 A 28 26 0 1 1 28 -6 L 14 -6 L 8 -18 L -8 -18 L -14 -6 Z"
              fill={fill}
              stroke={pal.stroke}
              strokeWidth="2.3"
            />
            <circle cx="-11" cy="8" r="5" fill={pal.accent} fillOpacity={0.35} />
            <circle cx="11" cy="8" r="5" fill={pal.accent} fillOpacity={0.35} />
          </g>
        );
      case 'ion':
        return (
          <g>
            <circle cx="0" cy="0" r="20" fill={fill} stroke={pal.stroke} strokeWidth="2.2" />
            <circle cx="-6" cy="-6" r="5" fill="#ffffff" fillOpacity={isDark ? 0.16 : 0.55} />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
              fill={isDark ? pal.textDark : pal.textLight}
            >
              {node.label.slice(0, 6)}
            </text>
          </g>
        );
      case 'effect_meter':
        return (
          <g>
            <rect x="-56" y="-24" width="112" height="48" rx="8" fill={fill} stroke={pal.stroke} strokeWidth="2" />
            <line x1="-44" y1="6" x2="44" y2="6" stroke={pal.stroke} strokeOpacity={0.35} strokeWidth="1" />
            <text
              x="0"
              y="-3"
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
              fill={isDark ? pal.textDark : pal.textLight}
            >
              {node.valueText || node.state}
            </text>
            <text
              x="0"
              y="18"
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="DM Sans, sans-serif"
              fill={subColor}
            >
              {node.sublabel || 'Outcome'}
            </text>
          </g>
        );
      case 'dna_rna':
        return (
          <g>
            <rect x="-28" y="-22" width="56" height="44" rx="10" fill={fill} stroke={pal.stroke} strokeWidth="2" />
            <path d="M -18 -10 Q -6 10, 6 -10 T 18 10" fill="none" stroke={pal.accent} strokeWidth="2.2" />
            <path d="M -18 10 Q -6 -10, 6 10 T 18 -10" fill="none" stroke={pal.stroke} strokeWidth="2.2" />
          </g>
        );
      case 'neurotransmitter':
        return (
          <g>
            <circle cx="-11" cy="-6" r="10" fill={fill} stroke={pal.stroke} strokeWidth="2" />
            <circle cx="11" cy="-6" r="10" fill={fill} stroke={pal.stroke} strokeWidth="2" />
            <circle cx="0" cy="10" r="10" fill={fill} stroke={pal.stroke} strokeWidth="2" />
          </g>
        );
      case 'organelle':
      case 'cell':
        return (
          <g>
            <ellipse cx="0" cy="0" rx="30" ry="21" fill={fill} stroke={pal.stroke} strokeWidth="2.2" />
            <ellipse cx="0" cy="0" rx="20" ry="12" fill="none" stroke={pal.accent} strokeWidth="1.2" strokeDasharray="4 3" />
          </g>
        );
      default:
        // messenger / mediator / nuclear receptor
        return (
          <g>
            <polygon
              points="0,-22 24,0 0,22 -24,0"
              fill={fill}
              stroke={pal.stroke}
              strokeWidth="2.2"
            />
            <circle cx="0" cy="0" r="6" fill={pal.accent} fillOpacity={0.45} />
          </g>
        );
    }
  };

  const labelOffsetY =
    node.kind === 'receptor_gpcr' || node.kind === 'transporter' || node.kind === 'receptor_ion'
      ? 47
      : node.kind === 'effect_meter'
        ? 42
        : 39;

  return (
    <g
      transform={`translate(${cx}, ${cy})`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(node);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`${node.label}: ${node.role}`}
      className="cursor-pointer focus:outline-none group"
    >
      {/* Selection focus ring */}
      {selected && (
        <circle
          cx="0"
          cy="0"
          r={node.kind === 'effect_meter' ? 62 : 40}
          fill="none"
          stroke={isDark ? '#38bdf8' : '#1d4ed8'}
          strokeWidth="2"
          strokeDasharray="5 4"
        />
      )}

      {/* Invisible generous hit area */}
      <circle cx="0" cy="0" r="42" fill="transparent" />

      <g className={motionClass}>
        {renderGlyph()}

        {/* Non-hue-only explicit state symbol */}
        {isBlocked && (
          <g transform="translate(22, -22)">
            <circle cx="0" cy="0" r="9" fill="#e11d48" />
            <path d="M -3.5 -3.5 L 3.5 3.5 M 3.5 -3.5 L -3.5 3.5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {node.state === 'hyperactive' && (
          <g transform="translate(22, -22)">
            <polygon points="0,-9 9,7 -9,7" fill="#d97706" />
            <text x="0" y="4.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">!</text>
          </g>
        )}
        {node.state === 'restored' && node.kind !== 'effect_meter' && (
          <g transform="translate(22, -22)">
            <circle cx="0" cy="0" r="9" fill="#059669" />
            <path d="M -3.5 0 L -1 2.8 L 3.8 -2.8" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </g>

      {/* Clean crisp typography label */}
      {showLabels && (
        <g transform={`translate(0, ${labelOffsetY})`} pointerEvents="none">
          <rect
            x={-Math.max(46, node.label.length * 4 + 12)}
            y="-12"
            width={Math.max(92, node.label.length * 8 + 24)}
            height={node.sublabel && node.kind !== 'effect_meter' ? 30 : 19}
            rx="4"
            fill={isDark ? 'rgba(7, 11, 20, 0.82)' : 'rgba(255, 255, 255, 0.9)'}
          />
          <text
            x="0"
            y="1"
            textAnchor="middle"
            fontSize="12"
            fontWeight="600"
            fontFamily="DM Sans, sans-serif"
            fill={labelColor}
          >
            {node.label}
          </text>
          {node.sublabel && node.kind !== 'effect_meter' && (
            <text
              x="0"
              y="14"
              textAnchor="middle"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
              fill={subColor}
            >
              {node.sublabel}
            </text>
          )}
        </g>
      )}
    </g>
  );
};
