import {
  Crosshair,
  Eye,
  FlipVertical2,
  Grid2x2,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react'
import type { VisionLenses } from '../../types/chess.ts'

interface LensToolbarProps {
  lenses: VisionLenses
  onToggleLens: (lens: keyof VisionLenses) => void
  activeMotifs: string[]
  onFlipBoard: () => void
  onRequestHint?: () => void
  onUndo?: () => void
  canUndo?: boolean
  showBlunderGuard?: boolean
  hintLoading?: boolean
}

export function LensToolbar({
  lenses,
  onToggleLens,
  activeMotifs,
  onFlipBoard,
  onRequestHint,
  onUndo,
  canUndo,
  showBlunderGuard = true,
  hintLoading = false,
}: LensToolbarProps) {
  return (
    <div className="lens-toolbar-wrap">
      <div className="lens-bar">
        <div className="lens-group">
          <span className="lens-group-title">
            <Eye size={13} /> Spatial Vision
          </span>
          <button
            type="button"
            className={`lens-pill ${lenses.controlField ? 'active' : ''}`}
            onClick={() => onToggleLens('controlField')}
            title="Territory & Contested Square Control Field"
          >
            <Grid2x2 size={13} />
            <span>Control Field</span>
          </button>
          <button
            type="button"
            className={`lens-pill ${lenses.tacticalRays ? 'active' : ''}`}
            onClick={() => onToggleLens('tacticalRays')}
            title="Live Threats, Forks & Hanging Piece Halos"
          >
            <Zap size={13} />
            <span>Tactical Rays</span>
          </button>
          <button
            type="button"
            className={`lens-pill ${lenses.xrayPins ? 'active' : ''}`}
            onClick={() => onToggleLens('xrayPins')}
            title="X-Ray Laser Sightlines for Pins & Skewers"
          >
            <Crosshair size={13} />
            <span>X-Ray Pins</span>
          </button>
          <button
            type="button"
            className={`lens-pill ${lenses.weaknesses ? 'active' : ''}`}
            onClick={() => onToggleLens('weaknesses')}
            title="Outposts, Passed Pawns, Pawn Weaknesses & King Safety"
          >
            <Sparkles size={13} />
            <span>Structure</span>
          </button>
          <button
            type="button"
            className={`lens-pill ${lenses.hoverPreview ? 'active' : ''}`}
            onClick={() => onToggleLens('hoverPreview')}
            title="Hover over any legal destination to preview future force geometry"
          >
            <Eye size={13} />
            <span>What-If</span>
          </button>
          {showBlunderGuard && (
            <button
              type="button"
              className={`lens-pill ${lenses.blunderGuard ? 'active guard' : ''}`}
              onClick={() => onToggleLens('blunderGuard')}
              title="Warns you if a move leaves a piece undefended"
            >
              <ShieldAlert size={13} />
              <span>Guard</span>
            </button>
          )}
        </div>

        <div className="board-quick-actions">
          {onRequestHint && (
            <button
              type="button"
              className="icon-action-btn"
              onClick={onRequestHint}
              disabled={hintLoading}
              title="Coach Hint (H)"
            >
              <Lightbulb size={15} />
              <span>{hintLoading ? 'Thinking…' : 'Hint'}</span>
            </button>
          )}
          {onUndo && (
            <button
              type="button"
              className="icon-action-btn"
              onClick={onUndo}
              disabled={!canUndo}
              title="Takeback Move (Z)"
            >
              <RotateCcw size={15} />
            </button>
          )}
          <button
            type="button"
            className="icon-action-btn"
            onClick={onFlipBoard}
            title="Flip Board (F)"
          >
            <FlipVertical2 size={15} />
          </button>
        </div>
      </div>

      {activeMotifs.length > 0 && (
        <div className="live-motif-strip">
          <span className="motif-strip-label">Active Patterns:</span>
          {activeMotifs.map((tag) => (
            <span
              key={tag}
              className={`motif-chip ${
                tag.includes('Check') || tag.includes('Hanging') || tag.includes('Pin')
                  ? 'warn'
                  : tag.includes('Fork') || tag.includes('Outpost') || tag.includes('Passed')
                    ? 'gold'
                    : ''
              }`}
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
