import type { PositionalRadar } from '../../types/chess.ts'

interface PositionalRadarChartProps {
  radar: PositionalRadar
}

const AXES: { key: keyof PositionalRadar['white']; label: string }[] = [
  { key: 'material', label: 'Material' },
  { key: 'space', label: 'Space' },
  { key: 'activity', label: 'Activity' },
  { key: 'kingSafety', label: 'King Safety' },
  { key: 'structure', label: 'Structure' },
]

export function PositionalRadarChart({ radar }: PositionalRadarChartProps) {
  const cx = 110
  const cy = 96
  const maxR = 64

  const pointFor = (axisIdx: number, value: number) => {
    const angle = -Math.PI / 2 + (axisIdx * 2 * Math.PI) / AXES.length
    const r = (Math.max(10, Math.min(100, value)) / 100) * maxR
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    }
  }

  const polygonPoints = (side: PositionalRadar['white']) =>
    AXES.map((a, idx) => {
      const pt = pointFor(idx, side[a.key])
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`
    }).join(' ')

  return (
    <div className="radar-card">
      <div className="radar-header">
        <span className="eyebrow">5-Axis Force Balance</span>
        <div className="radar-legend">
          <span className="legend-dot white-dot">White</span>
          <span className="legend-dot black-dot">Black</span>
        </div>
      </div>

      <svg viewBox="0 0 220 190" className="radar-svg">
        {/* Concentric pentagon grid */}
        {[25, 50, 75, 100].map((lvl) => (
          <polygon
            key={lvl}
            points={AXES.map((_, idx) => {
              const pt = pointFor(idx, lvl)
              return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`
            }).join(' ')}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="0.9"
          />
        ))}

        {/* Axis spokes & labels */}
        {AXES.map((axis, idx) => {
          const outer = pointFor(idx, 100)
          const labelPt = pointFor(idx, 126)
          return (
            <g key={axis.key}>
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="var(--border-subtle)"
                strokeWidth="0.8"
              />
              <text
                x={labelPt.x}
                y={labelPt.y + 3}
                textAnchor="middle"
                className="radar-axis-label"
              >
                {axis.label}
              </text>
            </g>
          )
        })}

        {/* Black polygon */}
        <polygon
          points={polygonPoints(radar.black)}
          fill="rgba(91, 141, 239, 0.22)"
          stroke="#5B8DEF"
          strokeWidth="1.6"
        />

        {/* White polygon */}
        <polygon
          points={polygonPoints(radar.white)}
          fill="rgba(212, 168, 83, 0.24)"
          stroke="#D4A853"
          strokeWidth="1.75"
        />
      </svg>

      <div className="radar-metrics-row">
        {AXES.map((a) => (
          <div key={a.key} className="radar-metric-pill">
            <span className="metric-name">{a.label.split(' ')[0]}</span>
            <span className="metric-vals">
              <em className="w-val">{radar.white[a.key]}</em>
              <span className="sep">/</span>
              <em className="b-val">{radar.black[a.key]}</em>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
