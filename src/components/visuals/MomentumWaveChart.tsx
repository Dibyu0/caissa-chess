import { cpToWinPercent } from '../../engine/coach.ts'
import type { MoveClassification, MoveRecord } from '../../types/chess.ts'

interface MomentumWaveChartProps {
  moves: MoveRecord[]
  activePly: number
  onSelectPly: (ply: number) => void
}

const DOT_COLORS: Partial<Record<MoveClassification, string>> = {
  brilliant: '#1BB5A0',
  great: '#5B8DEF',
  inaccuracy: '#E3B341',
  mistake: '#E07A3F',
  blunder: '#D94B43',
}

export function MomentumWaveChart({
  moves,
  activePly,
  onSelectPly,
}: MomentumWaveChartProps) {
  const width = 320
  const height = 74
  const padX = 8
  const padY = 8
  const innerW = width - padX * 2
  const innerH = height - padY * 2

  const points: { ply: number; pct: number; classification?: MoveClassification; san?: string }[] = [
    { ply: 0, pct: 50 },
    ...moves.map((m) => {
      let pct = cpToWinPercent(m.evalAfter)
      if (m.mateAfter !== undefined) pct = m.mateAfter > 0 ? 97 : 3
      return {
        ply: m.ply,
        pct: Math.max(4, Math.min(96, pct)),
        classification: m.classification,
        san: m.san,
      }
    }),
  ]

  const count = Math.max(1, points.length - 1)
  const coords = points.map((pt, idx) => ({
    ...pt,
    x: padX + (idx / count) * innerW,
    y: padY + ((100 - pt.pct) / 100) * innerH,
  }))

  const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ')
  const midY = padY + innerH / 2
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${midY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${midY.toFixed(1)} Z`

  const activeCoord = coords[Math.min(activePly, coords.length - 1)]

  return (
    <div className="momentum-wave-box">
      <div className="momentum-wave-header">
        <span className="eyebrow">Advantage Momentum</span>
        <span className="momentum-ply-tag">
          {activePly === 0 ? 'Start' : `Move ${Math.ceil(activePly / 2)}`}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="momentum-svg">
        <defs>
          <linearGradient id="momGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D4A853" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#D4A853" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#5B8DEF" stopOpacity="0.38" />
          </linearGradient>
        </defs>

        {/* Equilibrium midline */}
        <line
          x1={padX}
          y1={midY}
          x2={width - padX}
          y2={midY}
          stroke="var(--border-subtle)"
          strokeDasharray="3 3"
          strokeWidth="1"
        />

        {/* Filled momentum curve */}
        <path d={areaPath} fill="url(#momGrad)" />
        <path d={linePath} fill="none" stroke="var(--accent-gold)" strokeWidth="1.75" strokeLinejoin="round" />

        {/* Active vertical cursor */}
        {activeCoord && (
          <line
            x1={activeCoord.x}
            y1={padY}
            x2={activeCoord.x}
            y2={height - padY}
            stroke="var(--text-primary)"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
        )}

        {/* Clickable quality nodes */}
        {coords.map((c) => {
          const specialColor = c.classification ? DOT_COLORS[c.classification] : undefined
          const isCurrent = c.ply === activePly
          if (!specialColor && !isCurrent && coords.length > 26) {
            return (
              <circle
                key={c.ply}
                cx={c.x}
                cy={c.y}
                r="4"
                fill="transparent"
                className="wave-hit"
                onClick={() => onSelectPly(c.ply)}
              >
                <title>{c.san ? `${Math.ceil(c.ply / 2)}. ${c.san}` : 'Start'}</title>
              </circle>
            )
          }
          return (
            <circle
              key={c.ply}
              cx={c.x}
              cy={c.y}
              r={isCurrent ? 4.2 : specialColor ? 3.2 : 2.1}
              fill={specialColor ?? (isCurrent ? '#F5E7C6' : 'var(--accent-gold)')}
              stroke={isCurrent ? '#0E0E11' : 'none'}
              strokeWidth={isCurrent ? 1.5 : 0}
              className="wave-hit"
              onClick={() => onSelectPly(c.ply)}
            >
              <title>{c.san ? `${Math.ceil(c.ply / 2)}. ${c.san}` : 'Start'}</title>
            </circle>
          )
        })}
      </svg>
    </div>
  )
}
