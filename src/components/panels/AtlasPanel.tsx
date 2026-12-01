import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react'
import { OPENING_ATLAS } from '../../data/openings.ts'
import type { OpeningBranch, PlayerProfile } from '../../types/chess.ts'

interface AtlasPanelProps {
  selectedOpening: OpeningBranch
  atlasPly: number
  drillMode: boolean
  drillSide: 'w' | 'b'
  drillStatus: 'active' | 'wrong' | 'completed'
  drillFeedback: string | null
  profile: PlayerProfile
  onSelectOpening: (op: OpeningBranch) => void
  onStepPly: (ply: number) => void
  onStartDrill: (side: 'w' | 'b') => void
  onExitDrill: () => void
  onPracticeFromHere: (fen: string) => void
}

export function AtlasPanel({
  selectedOpening,
  atlasPly,
  drillMode,
  drillSide,
  drillStatus,
  drillFeedback,
  profile,
  onSelectOpening,
  onStepPly,
  onStartDrill,
  onExitDrill,
  onPracticeFromHere,
}: AtlasPanelProps) {
  const flatOpenings: OpeningBranch[] = []
  for (const op of OPENING_ATLAS) {
    flatOpenings.push(op)
    if (op.children) {
      for (const child of op.children) flatOpenings.push(child)
    }
  }

  return (
    <aside className="studio-sidebar">
      <div className="panel-header-bar">
        <Compass size={16} className="gold-icon" />
        <div>
          <h3>Living Opening Atlas</h3>
          <p>Explore master plans, pawn structures & drill exact theory</p>
        </div>
      </div>

      <div className="panel-scroll-body">
        {/* Selected Opening Dossier */}
        <div className="opening-dossier">
          <div className="row-between">
            <div className="eco-row">
              <span className="eco-code">{selectedOpening.eco}</span>
              <span className="char-badge">{selectedOpening.character}</span>
            </div>
            {profile.openingsDrilled.includes(selectedOpening.id) && (
              <span className="drilled-pill">
                <CheckCircle2 size={12} /> Drilled
              </span>
            )}
          </div>

          <h3 className="mission-title">
            {selectedOpening.name}
            {selectedOpening.variation ? ` — ${selectedOpening.variation}` : ''}
          </h3>

          {/* Win / Draw / Black Master Frequency Bar */}
          <div className="wdl-wrap">
            <div className="wdl-bar">
              <span
                className="wdl-w"
                style={{ width: `${selectedOpening.winStats.white}%` }}
                title={`White wins ${selectedOpening.winStats.white}%`}
              >
                {selectedOpening.winStats.white}%
              </span>
              <span
                className="wdl-d"
                style={{ width: `${selectedOpening.winStats.draw}%` }}
                title={`Draws ${selectedOpening.winStats.draw}%`}
              >
                {selectedOpening.winStats.draw}%
              </span>
              <span
                className="wdl-b"
                style={{ width: `${selectedOpening.winStats.black}%` }}
                title={`Black wins ${selectedOpening.winStats.black}%`}
              >
                {selectedOpening.winStats.black}%
              </span>
            </div>
            <div className="wdl-legend">
              <span>White Win</span>
              <span>Draw</span>
              <span>Black Win</span>
            </div>
          </div>

          {drillMode ? (
            <div className={`drill-banner status-${drillStatus}`}>
              <div className="row-between">
                <span className="eyebrow">
                  Repertoire Drill ({drillSide === 'w' ? 'White' : 'Black'})
                </span>
                <span className="difficulty-pill">
                  {atlasPly} / {selectedOpening.movesSan.length} plies
                </span>
              </div>
              <p>
                {drillStatus === 'completed'
                  ? 'Flawless theory! You executed every move of this opening line.'
                  : drillFeedback ??
                    `Play the next theoretical move for ${drillSide === 'w' ? 'White' : 'Black'} on the board!`}
              </p>
              <div className="mission-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onStartDrill(drillSide)}
                >
                  <RotateCcw size={14} /> Restart Drill
                </button>
                <button type="button" className="btn-ghost" onClick={onExitDrill}>
                  Exit Drill
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="coach-body">{selectedOpening.summary}</p>

              {/* Interactive Move Scrubbing Chips */}
              <div className="atlas-moves-strip">
                <button
                  type="button"
                  className="icon-mini"
                  onClick={() => onStepPly(Math.max(0, atlasPly - 1))}
                  disabled={atlasPly === 0}
                >
                  <ChevronLeft size={14} />
                </button>
                <div className="atlas-move-chips">
                  {selectedOpening.movesSan.map((san, idx) => {
                    const ply = idx + 1
                    const moveNum = Math.floor(idx / 2) + 1
                    return (
                      <button
                        key={ply}
                        type="button"
                        className={`atlas-chip ${atlasPly === ply ? 'active' : ''}`}
                        onClick={() => onStepPly(ply)}
                      >
                        {idx % 2 === 0 ? `${moveNum}.` : ''}
                        {san}
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  className="icon-mini"
                  onClick={() =>
                    onStepPly(Math.min(selectedOpening.movesSan.length, atlasPly + 1))
                  }
                  disabled={atlasPly >= selectedOpening.movesSan.length}
                >
                  <ChevronRight size={14} />
                </button>
              </div>

              <div className="plans-grid">
                <div className="plan-box">
                  <span className="eyebrow">White’s Plan</span>
                  <p>{selectedOpening.whitePlan}</p>
                </div>
                <div className="plan-box">
                  <span className="eyebrow">Black’s Plan</span>
                  <p>{selectedOpening.blackPlan}</p>
                </div>
              </div>

              {selectedOpening.trapWarning && (
                <div className="trap-callout">
                  <AlertTriangle size={15} />
                  <p>{selectedOpening.trapWarning}</p>
                </div>
              )}

              <div className="atlas-cta-row">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onStartDrill('w')}
                >
                  <Target size={14} /> Drill White
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onStartDrill('b')}
                >
                  <Target size={14} /> Drill Black
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => onPracticeFromHere(selectedOpening.fen)}
                  title="Launch a live sparring game against the engine from this opening position"
                >
                  <Play size={14} /> Spar
                </button>
              </div>
            </>
          )}
        </div>

        {/* Opening Tree Catalog */}
        <span className="eyebrow section-label">
          <BookOpen size={12} style={{ display: 'inline', marginRight: 5 }} />
          Repertoire Tree ({flatOpenings.length} Systems)
        </span>
        <div className="catalog-list">
          {OPENING_ATLAS.map((op) => (
            <div key={op.id} className="opening-tree-group">
              <button
                type="button"
                className={`catalog-item ${selectedOpening.id === op.id ? 'active' : ''}`}
                onClick={() => onSelectOpening(op)}
              >
                <div className="catalog-item-main">
                  <strong>
                    <span className="eco-inline">{op.eco}</span> {op.name}
                  </strong>
                  <span>{op.movesSan.slice(0, 6).join(' ')}</span>
                </div>
                <ChevronRight size={15} className="muted-icon" />
              </button>

              {op.children && (
                <div className="opening-children">
                  {op.children.map((child) => (
                    <button
                      key={child.id}
                      type="button"
                      className={`catalog-item sub-item ${
                        selectedOpening.id === child.id ? 'active' : ''
                      }`}
                      onClick={() => onSelectOpening(child)}
                    >
                      <div className="catalog-item-main">
                        <strong>{child.variation}</strong>
                        <span>
                          {child.eco} · {child.character}
                        </span>
                      </div>
                      <ChevronRight size={14} className="muted-icon" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
