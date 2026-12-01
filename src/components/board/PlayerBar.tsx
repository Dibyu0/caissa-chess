import type { Color, PieceSymbol } from 'chess.js'
import { Clock } from 'lucide-react'
import type { PieceSetId } from '../../types/chess.ts'
import { PieceSVG } from '../pieces/PieceSVG.tsx'

interface PlayerBarProps {
  name: string
  subtitle?: string
  elo?: number
  color: Color
  pieceSet: PieceSetId
  isActiveTurn: boolean
  isThinking?: boolean
  capturedPieces: PieceSymbol[]
  materialAdvantage: number // Positive if THIS player is ahead
  clockSeconds: number | null // null if unlimited / non-play mode
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec))
  const m = Math.floor(clamped / 60)
  const s = clamped % 60
  return `${m}:${s < 10 ? '0' : ''}${s}`
}

export function PlayerBar({
  name,
  subtitle,
  elo,
  color,
  pieceSet,
  isActiveTurn,
  isThinking,
  capturedPieces,
  materialAdvantage,
  clockSeconds,
}: PlayerBarProps) {
  const capturedColor: Color = color === 'w' ? 'b' : 'w'
  const isLowTime = clockSeconds !== null && clockSeconds <= 20

  return (
    <div className={`player-bar ${isActiveTurn ? 'active-turn' : ''}`}>
      <div className="player-identity">
        <div className={`player-avatar side-${color}`}>
          <PieceSVG type="k" color={color} pieceSet={pieceSet} className="avatar-king-svg" />
        </div>
        <div className="player-meta">
          <div className="player-name-row">
            <strong>{name}</strong>
            {elo !== undefined && elo > 0 && <span className="elo-tag">{elo}</span>}
            {isThinking && <span className="thinking-badge">Calculating…</span>}
          </div>
          <div className="captured-strip">
            {capturedPieces.length > 0 ? (
              <>
                {capturedPieces.map((sym, i) => (
                  <span key={`${sym}-${i}`} className="captured-piece-mini">
                    <PieceSVG type={sym} color={capturedColor} pieceSet={pieceSet} />
                  </span>
                ))}
                {materialAdvantage > 0 && (
                  <span className="mat-plus">+{materialAdvantage}</span>
                )}
              </>
            ) : (
              subtitle && <span className="player-sub">{subtitle}</span>
            )}
          </div>
        </div>
      </div>

      {clockSeconds !== null && (
        <div
          className={`clock-pill ${isActiveTurn ? 'ticking' : ''} ${
            isLowTime ? 'low-time' : ''
          }`}
        >
          <Clock size={13} />
          <span>{formatClock(clockSeconds)}</span>
        </div>
      )}
    </div>
  )
}
