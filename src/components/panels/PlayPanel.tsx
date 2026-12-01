import {
  Activity,
  BookOpen,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flag,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Swords,
} from 'lucide-react'
import { useState } from 'react'
import { BOT_PERSONALITIES } from '../../engine/search.ts'
import type {
  BotPersonalityId,
  EngineLine,
  MoveClassification,
  MoveRecord,
  PositionalRadar,
  TimeControlId,
} from '../../types/chess.ts'
import { TIME_CONTROLS, formatEvalScore } from '../../utils/format.ts'
import { MomentumWaveChart } from '../visuals/MomentumWaveChart.tsx'
import { PositionalRadarChart } from '../visuals/PositionalRadarChart.tsx'

const CLS_PILL: Record<MoveClassification, { label: string; cls: string }> = {
  brilliant: { label: '!! Brilliant', cls: 'cls-brilliant' },
  great: { label: '! Great', cls: 'cls-great' },
  best: { label: '★ Best', cls: 'cls-best' },
  book: { label: 'Book', cls: 'cls-book' },
  good: { label: 'Good', cls: 'cls-good' },
  inaccuracy: { label: '?! Inaccuracy', cls: 'cls-inaccuracy' },
  mistake: { label: '? Mistake', cls: 'cls-mistake' },
  blunder: { label: '?? Blunder', cls: 'cls-blunder' },
}

interface PlayPanelProps {
  personality: BotPersonalityId
  playerSide: 'w' | 'b'
  timeControlId: TimeControlId
  moves: MoveRecord[]
  viewPly: number
  isGameOver: boolean
  gameOverReason: string | null
  openingLabel: { eco: string; name: string } | null
  radar: PositionalRadar
  engineLines: EngineLine[]
  showEngineLines: boolean
  isVisualizingPv: boolean
  onToggleEngineLines: () => void
  onSelectPly: (ply: number) => void
  onStartNewGame: (opts: {
    personality: BotPersonalityId
    side: 'w' | 'b' | 'random'
    timeControlId: TimeControlId
  }) => void
  onResign: () => void
  onVisualizeBestLine: (uciMoves: string[], baseFen: string) => void
  onLaunchReview: () => void
  onCopyPgn: () => void
}

export function PlayPanel({
  personality,
  playerSide,
  timeControlId,
  moves,
  viewPly,
  isGameOver,
  gameOverReason,
  openingLabel,
  radar,
  engineLines,
  showEngineLines,
  isVisualizingPv,
  onToggleEngineLines,
  onSelectPly,
  onStartNewGame,
  onResign,
  onVisualizeBestLine,
  onLaunchReview,
  onCopyPgn,
}: PlayPanelProps) {
  const [subTab, setSubTab] = useState<'coach' | 'telemetry' | 'setup'>('coach')
  const [draftBot, setDraftBot] = useState<BotPersonalityId>(personality)
  const [draftSide, setDraftSide] = useState<'w' | 'b' | 'random'>(playerSide)
  const [draftTc, setDraftTc] = useState<TimeControlId>(timeControlId)
  const [copied, setCopied] = useState(false)

  const currentMove = viewPly > 0 ? moves[viewPly - 1] : null

  // Group moves into rows [1. e4 e5]
  const moveRows: { num: number; white?: MoveRecord; black?: MoveRecord }[] = []
  for (let i = 0; i < moves.length; i += 2) {
    moveRows.push({
      num: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    })
  }

  const handleCopy = () => {
    onCopyPgn()
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <aside className="studio-sidebar">
      {/* Studio Panel Sub-Navigation */}
      <div className="panel-tabs">
        <button
          type="button"
          className={`panel-tab ${subTab === 'coach' ? 'active' : ''}`}
          onClick={() => setSubTab('coach')}
        >
          <Sparkles size={14} /> Coach & Moves
        </button>
        <button
          type="button"
          className={`panel-tab ${subTab === 'telemetry' ? 'active' : ''}`}
          onClick={() => setSubTab('telemetry')}
        >
          <Activity size={14} /> Force Radar
        </button>
        <button
          type="button"
          className={`panel-tab ${subTab === 'setup' ? 'active' : ''}`}
          onClick={() => setSubTab('setup')}
        >
          <Swords size={14} /> New Match
        </button>
      </div>

      {subTab === 'setup' ? (
        <div className="panel-scroll-body">
          <div className="setup-section">
            <span className="eyebrow">Choose Opponent Personality</span>
            <div className="bot-grid">
              {(Object.keys(BOT_PERSONALITIES) as BotPersonalityId[]).map((id) => {
                const bot = BOT_PERSONALITIES[id]
                return (
                  <button
                    key={id}
                    type="button"
                    className={`bot-card ${draftBot === id ? 'active' : ''}`}
                    onClick={() => setDraftBot(id)}
                  >
                    <div className="bot-card-top">
                      <strong>{bot.name}</strong>
                      <span className="bot-elo-chip">
                        {bot.elo > 0 ? `${bot.elo} Elo` : '2P'}
                      </span>
                    </div>
                    <p>{bot.description}</p>
                    <span className="bot-style-tag">{bot.styleTag}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="setup-section">
            <span className="eyebrow">Your Color</span>
            <div className="segmented-three">
              {(['w', 'random', 'b'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`seg-btn ${draftSide === s ? 'active' : ''}`}
                  onClick={() => setDraftSide(s)}
                >
                  {s === 'w' ? 'White' : s === 'b' ? 'Black' : 'Random'}
                </button>
              ))}
            </div>
          </div>

          <div className="setup-section">
            <span className="eyebrow">Time Control</span>
            <div className="tc-grid">
              {(Object.keys(TIME_CONTROLS) as TimeControlId[]).map((id) => {
                const tc = TIME_CONTROLS[id]
                return (
                  <button
                    key={id}
                    type="button"
                    className={`tc-btn ${draftTc === id ? 'active' : ''}`}
                    onClick={() => setDraftTc(id)}
                  >
                    <strong>{tc.label}</strong>
                    <span>{tc.category}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <button
            type="button"
            className="btn-primary full-width"
            onClick={() => {
              onStartNewGame({
                personality: draftBot,
                side: draftSide,
                timeControlId: draftTc,
              })
              setSubTab('coach')
            }}
          >
            <Play size={15} /> Launch Match
          </button>
        </div>
      ) : subTab === 'telemetry' ? (
        <div className="panel-scroll-body">
          <PositionalRadarChart radar={radar} />

          <div className="engine-lines-card">
            <div className="row-between">
              <span className="eyebrow">Live Multi-PV Engine Lines</span>
              <button
                type="button"
                className="btn-ghost-xs"
                onClick={onToggleEngineLines}
              >
                {showEngineLines ? 'Hide Lines' : 'Reveal Lines'}
              </button>
            </div>
            {showEngineLines ? (
              <div className="pv-list">
                {engineLines.length === 0 ? (
                  <p className="muted-sm">Evaluating candidate continuations…</p>
                ) : (
                  engineLines.map((line) => (
                    <div key={line.multipv} className="pv-row">
                      <span
                        className={`pv-score ${
                          (line.mateIn ?? line.scoreCp) >= 0 ? 'pos' : 'neg'
                        }`}
                      >
                        {formatEvalScore(line.scoreCp, line.mateIn)}
                      </span>
                      <span className="pv-moves">
                        {line.pvSan.slice(0, 6).join(' ') || '—'}
                      </span>
                      <span className="pv-depth">d{line.depth}</span>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <p className="muted-sm">
                Hidden during active play to keep calculation sharp. Toggle above to inspect the top 3 continuations.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="panel-scroll-body">
          {/* Game Over Banner */}
          {isGameOver && (
            <div className="gameover-banner">
              <div>
                <span className="eyebrow">Match Concluded</span>
                <h4>{gameOverReason ?? 'Game Over'}</h4>
              </div>
              <div className="gameover-actions">
                <button type="button" className="btn-primary" onClick={onLaunchReview}>
                  <Sparkles size={14} /> Deep Game Review
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    onStartNewGame({
                      personality,
                      side: playerSide,
                      timeControlId,
                    })
                  }
                >
                  <RefreshCw size={14} /> Rematch
                </button>
              </div>
            </div>
          )}

          {/* Opening Tag */}
          {openingLabel && (
            <div className="opening-ribbon">
              <BookOpen size={14} />
              <span className="eco-code">{openingLabel.eco}</span>
              <span className="opening-name">{openingLabel.name}</span>
            </div>
          )}

          {/* Living Grandmaster Coach Card */}
          <div className="coach-card">
            <div className="coach-card-top">
              <span className="eyebrow">Living Grandmaster Coach</span>
              {currentMove && (
                <span className={`cls-badge ${CLS_PILL[currentMove.classification].cls}`}>
                  {CLS_PILL[currentMove.classification].label}
                </span>
              )}
            </div>

            {currentMove ? (
              <>
                <h4 className="coach-headline">{currentMove.coachHeadline}</h4>
                <p className="coach-body">{currentMove.coachExplanation}</p>

                {currentMove.bestLineUci &&
                  currentMove.bestLineUci.length > 0 &&
                  (currentMove.classification === 'inaccuracy' ||
                    currentMove.classification === 'mistake' ||
                    currentMove.classification === 'blunder') && (
                    <button
                      type="button"
                      className="btn-coach-line"
                      disabled={isVisualizingPv}
                      onClick={() =>
                        onVisualizeBestLine(currentMove.bestLineUci!, currentMove.fenBefore)
                      }
                    >
                      <Play size={13} />
                      {isVisualizingPv
                        ? 'Animating Best Line…'
                        : `Visualize Best Line (${currentMove.bestLineSan?.slice(0, 4).join(' ')})`}
                    </button>
                  )}
              </>
            ) : (
              <>
                <h4 className="coach-headline">Your Opening Move Awaits</h4>
                <p className="coach-body">
                  Toggle <strong>Control Field</strong> or <strong>What-If</strong> below the board to see territorial force shifts live as you calculate each move.
                </p>
              </>
            )}
          </div>

          {/* Advantage Momentum Wave */}
          <MomentumWaveChart
            moves={moves}
            activePly={viewPly}
            onSelectPly={onSelectPly}
          />

          {/* Algebraic Move Sheet */}
          <div className="moves-sheet-card">
            <div className="moves-sheet-header">
              <span className="eyebrow">Move Chronicle ({moves.length} plies)</span>
              <div className="moves-nav-btns">
                <button
                  type="button"
                  onClick={() => onSelectPly(0)}
                  disabled={viewPly === 0}
                  title="First move"
                >
                  <ChevronFirst size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPly(Math.max(0, viewPly - 1))}
                  disabled={viewPly === 0}
                  title="Previous move (←)"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPly(Math.min(moves.length, viewPly + 1))}
                  disabled={viewPly >= moves.length}
                  title="Next move (→)"
                >
                  <ChevronRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPly(moves.length)}
                  disabled={viewPly >= moves.length}
                  title="Latest position"
                >
                  <ChevronLast size={15} />
                </button>
              </div>
            </div>

            <div className="moves-table-scroll">
              {moveRows.length === 0 ? (
                <div className="empty-moves-hint">
                  Drag or click a piece on the board to begin. Right-click drag draws analysis arrows.
                </div>
              ) : (
                moveRows.map((row) => (
                  <div key={row.num} className="move-pair-row">
                    <span className="move-num">{row.num}.</span>
                    {row.white && (
                      <button
                        type="button"
                        className={`move-cell ${viewPly === row.white.ply ? 'active' : ''}`}
                        onClick={() => onSelectPly(row.white!.ply)}
                      >
                        <span>{row.white.san}</span>
                        <i className={`dot-mini ${CLS_PILL[row.white.classification].cls}`} />
                      </button>
                    )}
                    {row.black ? (
                      <button
                        type="button"
                        className={`move-cell ${viewPly === row.black.ply ? 'active' : ''}`}
                        onClick={() => onSelectPly(row.black!.ply)}
                      >
                        <span>{row.black.san}</span>
                        <i className={`dot-mini ${CLS_PILL[row.black.classification].cls}`} />
                      </button>
                    ) : (
                      <span className="move-cell empty" />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Bottom Match Actions */}
          <div className="play-footer-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setSubTab('setup')}
            >
              <Plus size={14} /> New Match
            </button>
            <button type="button" className="btn-secondary" onClick={handleCopy}>
              <Copy size={14} /> {copied ? 'Copied PGN' : 'Copy PGN'}
            </button>
            {!isGameOver && moves.length > 0 && (
              <button type="button" className="btn-danger-ghost" onClick={onResign}>
                <Flag size={14} /> Resign
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  )
}
