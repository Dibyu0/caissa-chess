import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Crown,
  FileCode2,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { useState } from 'react'
import { IMMORTAL_GAMES } from '../../data/immortalGames.ts'
import type {
  EngineLine,
  GameReviewReport,
  ImmortalGame,
  MoveClassification,
  MoveRecord,
} from '../../types/chess.ts'
import { formatEvalScore } from '../../utils/format.ts'
import { MomentumWaveChart } from '../visuals/MomentumWaveChart.tsx'

interface ReviewPanelProps {
  moves: MoveRecord[]
  viewPly: number
  report: GameReviewReport | null
  isReviewing: boolean
  reviewProgress: number // 0..100
  engineLines: EngineLine[]
  activeImmortal: ImmortalGame | null
  retryChallenge: { ply: number; expectedUci: string; expectedSan: string; status: 'try' | 'solved' | 'wrong' } | null
  onSelectPly: (ply: number) => void
  onRunDeepReview: () => void
  onLoadImmortalGame: (g: ImmortalGame) => void
  onImportPgnOrFen: (text: string) => string | null
  onStartRetryMoment: (ply: number) => void
  onCancelRetry: () => void
}

const SUMMARY_KEYS: { key: MoveClassification; label: string; cls: string }[] = [
  { key: 'brilliant', label: 'Brilliant', cls: 'cls-brilliant' },
  { key: 'great', label: 'Great', cls: 'cls-great' },
  { key: 'best', label: 'Best', cls: 'cls-best' },
  { key: 'inaccuracy', label: 'Inaccuracy', cls: 'cls-inaccuracy' },
  { key: 'mistake', label: 'Mistake', cls: 'cls-mistake' },
  { key: 'blunder', label: 'Blunder', cls: 'cls-blunder' },
]

export function ReviewPanel({
  moves,
  viewPly,
  report,
  isReviewing,
  reviewProgress,
  engineLines,
  activeImmortal,
  retryChallenge,
  onSelectPly,
  onRunDeepReview,
  onLoadImmortalGame,
  onImportPgnOrFen,
  onStartRetryMoment,
  onCancelRetry,
}: ReviewPanelProps) {
  const [tab, setTab] = useState<'chronicle' | 'vault' | 'import'>('chronicle')
  const [importText, setImportText] = useState('')
  const [importError, setImportError] = useState<string | null>(null)

  const currentMove = viewPly > 0 ? moves[viewPly - 1] : null
  const historicalNote =
    activeImmortal && viewPly > 0 ? activeImmortal.keyMoments[viewPly] : undefined

  const handleImport = () => {
    const err = onImportPgnOrFen(importText.trim())
    if (err) {
      setImportError(err)
    } else {
      setImportError(null)
      setImportText('')
      setTab('chronicle')
    }
  }

  return (
    <aside className="studio-sidebar">
      <div className="panel-tabs">
        <button
          type="button"
          className={`panel-tab ${tab === 'chronicle' ? 'active' : ''}`}
          onClick={() => setTab('chronicle')}
        >
          <Sparkles size={14} /> Chronicle
        </button>
        <button
          type="button"
          className={`panel-tab ${tab === 'vault' ? 'active' : ''}`}
          onClick={() => setTab('vault')}
        >
          <Crown size={14} /> Immortal Vault
        </button>
        <button
          type="button"
          className={`panel-tab ${tab === 'import' ? 'active' : ''}`}
          onClick={() => setTab('import')}
        >
          <FileCode2 size={14} /> PGN / FEN
        </button>
      </div>

      {tab === 'vault' ? (
        <div className="panel-scroll-body">
          <div className="vault-intro">
            <span className="eyebrow">Grandmaster Masterpieces</span>
            <p className="muted-sm">
              Load legendary historic games to inspect their X-Ray geometry, Control Fields, and full engine commentary move by move.
            </p>
          </div>
          <div className="catalog-list">
            {IMMORTAL_GAMES.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`immortal-card ${activeImmortal?.id === g.id ? 'active' : ''}`}
                onClick={() => {
                  onLoadImmortalGame(g)
                  setTab('chronicle')
                }}
              >
                <div className="row-between">
                  <span className="eyebrow">
                    {g.year} · {g.event}
                  </span>
                  <span className="difficulty-pill">{g.result}</span>
                </div>
                <strong>{g.title}</strong>
                <span className="immortal-players">{g.players}</span>
                <p>{g.tagline}</p>
              </button>
            ))}
          </div>
        </div>
      ) : tab === 'import' ? (
        <div className="panel-scroll-body">
          <div className="import-box">
            <span className="eyebrow">Import Any PGN Game or FEN Position</span>
            <p className="muted-sm">
              Paste a PGN from Lichess, Chess.com, or any tournament — or paste a single FEN position to explore with CAÏSSA’s Spatial Vision lenses & Multi-PV engine.
            </p>
            <textarea
              className="pgn-textarea"
              rows={7}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste PGN (e.g. 1. e4 e5 2. Nf3 Nc6 3. Bb5...) or FEN string..."
            />
            {importError && <p className="error-text">{importError}</p>}
            <button
              type="button"
              className="btn-primary full-width"
              onClick={handleImport}
              disabled={!importText.trim()}
            >
              <Play size={14} /> Load Into Analysis Studio
            </button>
          </div>
        </div>
      ) : (
        <div className="panel-scroll-body">
          {/* Active Retry Mistake Challenge Banner */}
          {retryChallenge && (
            <div className={`drill-banner status-${retryChallenge.status === 'solved' ? 'completed' : retryChallenge.status === 'wrong' ? 'wrong' : 'active'}`}>
              <div className="row-between">
                <span className="eyebrow">Retry Critical Moment</span>
                <button type="button" className="btn-ghost-xs" onClick={onCancelRetry}>
                  Exit Retry
                </button>
              </div>
              <p>
                {retryChallenge.status === 'solved'
                  ? `Nailed it! ${retryChallenge.expectedSan} keeps maximum control of the position.`
                  : retryChallenge.status === 'wrong'
                    ? `That wasn’t the sharpest move — look for a stronger continuation than what was played!`
                    : `Find the best move at Move ${Math.ceil(retryChallenge.ply / 2)} directly on the board!`}
              </p>
            </div>
          )}

          {/* Immortal Game Header if viewing historical masterpiece */}
          {activeImmortal && (
            <div className="immortal-active-banner">
              <Trophy size={15} className="gold-icon" />
              <div>
                <strong>
                  {activeImmortal.title} ({activeImmortal.year})
                </strong>
                <span>{activeImmortal.players}</span>
              </div>
            </div>
          )}

          {/* Deep Review Trigger / Progress */}
          {moves.length > 0 && (
            <div className="review-action-card">
              {isReviewing ? (
                <div className="review-progress-wrap">
                  <div className="row-between">
                    <span className="eyebrow">Engine Chronicle Analysis</span>
                    <span className="mono-sm">{reviewProgress}%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${reviewProgress}%` }} />
                  </div>
                </div>
              ) : (
                <div className="row-between">
                  <div>
                    <span className="eyebrow">Automated Deep Chronicle</span>
                    <p className="muted-sm">
                      {report
                        ? 'Full accuracy & turning points computed'
                        : `Evaluate all ${moves.length} plies in the Web Worker`}
                    </p>
                  </div>
                  <button type="button" className="btn-primary" onClick={onRunDeepReview}>
                    <Sparkles size={14} /> {report ? 'Re-Analyze' : 'Run Review'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Accuracy Rings & Elo Report */}
          {report && (
            <div className="accuracy-report-card">
              <div className="accuracy-pair">
                <div className="acc-col">
                  <span className="eyebrow">White Precision</span>
                  <div className="acc-score white">{report.whiteAccuracy}%</div>
                  <span className="est-elo">~{report.whiteEstElo} Elo</span>
                </div>
                <div className="acc-divider" />
                <div className="acc-col">
                  <span className="eyebrow">Black Precision</span>
                  <div className="acc-score black">{report.blackAccuracy}%</div>
                  <span className="est-elo">~{report.blackEstElo} Elo</span>
                </div>
              </div>

              <p className="coach-body">{report.summaryNarrative}</p>

              <div className="cls-breakdown-grid">
                {SUMMARY_KEYS.map((item) => (
                  <div key={item.key} className="cls-breakdown-row">
                    <span className="w-count">{report.whiteCounts[item.key]}</span>
                    <span className={`cls-label ${item.cls}`}>{item.label}</span>
                    <span className="b-count">{report.blackCounts[item.key]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Evaluation Wave */}
          {moves.length > 0 && (
            <MomentumWaveChart
              moves={moves}
              activePly={viewPly}
              onSelectPly={onSelectPly}
            />
          )}

          {/* Playback Controls + Current Move Story */}
          <div className="coach-card">
            <div className="row-between">
              <span className="eyebrow">
                {viewPly === 0 ? 'Initial Position' : `Move ${Math.ceil(viewPly / 2)} Narrative`}
              </span>
              <div className="moves-nav-btns">
                <button
                  type="button"
                  onClick={() => onSelectPly(0)}
                  disabled={viewPly === 0}
                >
                  <ChevronFirst size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPly(Math.max(0, viewPly - 1))}
                  disabled={viewPly === 0}
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPly(Math.min(moves.length, viewPly + 1))}
                  disabled={viewPly >= moves.length}
                >
                  <ChevronRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPly(moves.length)}
                  disabled={viewPly >= moves.length}
                >
                  <ChevronLast size={15} />
                </button>
              </div>
            </div>

            {historicalNote ? (
              <>
                <h4 className="coach-headline">
                  {currentMove?.san} — Historical Master Note
                </h4>
                <p className="coach-body">{historicalNote}</p>
              </>
            ) : currentMove ? (
              <>
                <h4 className="coach-headline">{currentMove.coachHeadline}</h4>
                <p className="coach-body">{currentMove.coachExplanation}</p>
              </>
            ) : (
              <p className="muted-sm">
                Step through the moves or load an Immortal Game from the Vault to explore live Multi-PV lines.
              </p>
            )}
          </div>

          {/* Key Turning Points with Interactive "Retry Mistake" */}
          {report && report.turningPoints.length > 0 && (
            <div className="turning-points-card">
              <span className="eyebrow">Key Turning Points</span>
              <div className="tp-list">
                {report.turningPoints.map((tp) => (
                  <div key={tp.ply} className="tp-row">
                    <button
                      type="button"
                      className="tp-jump"
                      onClick={() => onSelectPly(tp.ply)}
                    >
                      <span className="mono-sm">
                        {Math.ceil(tp.ply / 2)}.{tp.color === 'b' ? '..' : ''} {tp.san}
                      </span>
                      <span className="tp-desc">{tp.headline}</span>
                    </button>
                    {(tp.classification === 'mistake' || tp.classification === 'blunder') && (
                      <button
                        type="button"
                        className="btn-ghost-xs"
                        onClick={() => onStartRetryMoment(tp.ply)}
                        title="Replay this critical moment to find the better move"
                      >
                        <RotateCcw size={12} /> Retry
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Top-3 Multi-PV Engine Lines */}
          <div className="engine-lines-card">
            <span className="eyebrow">Multi-PV Engine Candidates</span>
            <div className="pv-list">
              {engineLines.length === 0 ? (
                <p className="muted-sm">Analyzing top lines…</p>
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
                      {line.pvSan.slice(0, 7).join(' ') || '—'}
                    </span>
                    <span className="pv-depth">d{line.depth}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
