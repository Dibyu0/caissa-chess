import { cpToWinPercent } from '../../engine/coach.ts'
import { formatEvalScore } from '../../utils/format.ts'

interface EvalPillarProps {
  scoreCp: number // Always from White's perspective
  mateIn?: number
  orientation: 'w' | 'b'
  isThinking?: boolean
}

export function EvalPillar({ scoreCp, mateIn, orientation, isThinking }: EvalPillarProps) {
  let whitePct = cpToWinPercent(scoreCp)
  if (mateIn !== undefined) {
    whitePct = mateIn > 0 ? 97 : 3
  }
  whitePct = Math.max(4, Math.min(96, whitePct))

  const whiteFillStyle =
    orientation === 'w'
      ? { bottom: 0, height: `${whitePct}%` }
      : { top: 0, height: `${whitePct}%` }

  const whiteAhead = mateIn !== undefined ? mateIn > 0 : scoreCp >= 0
  const label = formatEvalScore(scoreCp, mateIn)

  const labelAtBottom =
    (orientation === 'w' && whiteAhead) || (orientation === 'b' && !whiteAhead)

  return (
    <div
      className="eval-pillar"
      title={`Evaluation: ${label}${isThinking ? ' (calculating...)' : ''}`}
      aria-label={`Engine evaluation ${label}`}
    >
      <div className="eval-pillar-black" />
      <div className="eval-pillar-white" style={whiteFillStyle} />
      <div className="eval-pillar-midline" />
      <span
        className={`eval-pillar-label ${labelAtBottom ? 'bottom' : 'top'} ${
          whiteAhead ? 'on-light' : 'on-dark'
        }`}
      >
        {label}
      </span>
    </div>
  )
}
