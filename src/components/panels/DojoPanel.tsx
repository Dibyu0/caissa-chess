import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Flame,
  GraduationCap,
  HelpCircle,
  RotateCcw,
  Target,
} from 'lucide-react'
import { INTERACTIVE_LESSONS } from '../../data/lessons.ts'
import { CURATED_PUZZLES } from '../../data/puzzles.ts'
import type { LessonItem, PlayerProfile, PuzzleItem } from '../../types/chess.ts'

interface DojoPanelProps {
  dojoView: 'puzzles' | 'lessons'
  onChangeDojoView: (v: 'puzzles' | 'lessons') => void
  profile: PlayerProfile

  // Puzzle state
  activePuzzle: PuzzleItem
  puzzleThemeFilter: string
  onChangeThemeFilter: (theme: string) => void
  puzzleStatus: 'solving' | 'wrong' | 'solved'
  hintLevel: number
  onSelectPuzzle: (p: PuzzleItem) => void
  onNextPuzzle: () => void
  onResetPuzzle: () => void
  onRevealHint: () => void

  // Lesson state
  activeLesson: LessonItem
  lessonStepIdx: number
  lessonStepCompleted: boolean
  onSelectLesson: (l: LessonItem) => void
  onNextLessonStep: () => void
  onPrevLessonStep: () => void
}

const THEMES = [
  'All',
  'Fork & Double Attack',
  'Pin & Skewer',
  'Discovered Attack',
  'Back-Rank & Mate',
  'Sacrifice & Brilliancy',
  'Endgame Mastery',
]

export function DojoPanel({
  dojoView,
  onChangeDojoView,
  profile,
  activePuzzle,
  puzzleThemeFilter,
  onChangeThemeFilter,
  puzzleStatus,
  hintLevel,
  onSelectPuzzle,
  onNextPuzzle,
  onResetPuzzle,
  onRevealHint,
  activeLesson,
  lessonStepIdx,
  lessonStepCompleted,
  onSelectLesson,
  onNextLessonStep,
  onPrevLessonStep,
}: DojoPanelProps) {
  const filteredPuzzles =
    puzzleThemeFilter === 'All'
      ? CURATED_PUZZLES
      : CURATED_PUZZLES.filter((p) => p.theme === puzzleThemeFilter)

  const currentStep = activeLesson.steps[lessonStepIdx]
  const isLastStep = lessonStepIdx === activeLesson.steps.length - 1

  return (
    <aside className="studio-sidebar">
      <div className="panel-tabs">
        <button
          type="button"
          className={`panel-tab ${dojoView === 'puzzles' ? 'active' : ''}`}
          onClick={() => onChangeDojoView('puzzles')}
        >
          <Target size={14} /> Tactical Forge ({CURATED_PUZZLES.length})
        </button>
        <button
          type="button"
          className={`panel-tab ${dojoView === 'lessons' ? 'active' : ''}`}
          onClick={() => onChangeDojoView('lessons')}
        >
          <GraduationCap size={14} /> Guided Lessons ({INTERACTIVE_LESSONS.length})
        </button>
      </div>

      {/* Persistent Mastery Telemetry Strip */}
      <div className="dojo-stats-strip">
        <div className="dojo-stat">
          <Award size={15} className="gold-icon" />
          <div>
            <strong>{profile.dojoRating}</strong>
            <span>Dojo Elo</span>
          </div>
        </div>
        <div className="dojo-stat">
          <Flame size={15} className="crimson-icon" />
          <div>
            <strong>{profile.streak}</strong>
            <span>Streak</span>
          </div>
        </div>
        <div className="dojo-stat">
          <CheckCircle2 size={15} className="emerald-icon" />
          <div>
            <strong>
              {profile.puzzlesSolved.length}/{CURATED_PUZZLES.length}
            </strong>
            <span>Mastered</span>
          </div>
        </div>
      </div>

      {dojoView === 'puzzles' ? (
        <div className="panel-scroll-body">
          {/* Active Puzzle Mission Card */}
          <div className={`mission-card status-${puzzleStatus}`}>
            <div className="row-between">
              <span className="eyebrow">{activePuzzle.theme}</span>
              <span className="difficulty-pill">
                {activePuzzle.difficulty} · {activePuzzle.rating}
              </span>
            </div>

            <h3 className="mission-title">{activePuzzle.title}</h3>

            <div className="turn-prompt">
              <span
                className={`side-swatch ${
                  activePuzzle.playerColor === 'w' ? 'white' : 'black'
                }`}
              />
              <span>
                {puzzleStatus === 'solved'
                  ? 'Brilliant! Tactical sequence mastered.'
                  : puzzleStatus === 'wrong'
                    ? 'Not quite — look deeper at the forcing moves and try again!'
                    : `${activePuzzle.playerColor === 'w' ? 'White' : 'Black'} to move — find the winning continuation.`}
              </span>
            </div>

            {/* Progressive 3-Stage Socratic Hints */}
            {hintLevel > 0 && (
              <div className="socratic-hints-box">
                {activePuzzle.socraticHints.slice(0, hintLevel).map((h, i) => (
                  <div key={i} className="hint-tier">
                    <span className="hint-tier-num">Clue {i + 1}</span>
                    <p>{h}</p>
                  </div>
                ))}
              </div>
            )}

            {puzzleStatus === 'solved' && (
              <div className="concept-debrief">
                <span className="eyebrow">Grandmaster Principle</span>
                <p>{activePuzzle.conceptExplanation}</p>
              </div>
            )}

            <div className="mission-actions">
              {puzzleStatus !== 'solved' ? (
                <>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={onRevealHint}
                    disabled={hintLevel >= 3}
                  >
                    <HelpCircle size={14} />
                    {hintLevel === 0
                      ? 'Socratic Clue (1/3)'
                      : hintLevel === 1
                        ? 'Lens Focus (2/3)'
                        : hintLevel === 2
                          ? 'Show Vector (3/3)'
                          : 'All Clues Shown'}
                  </button>
                  <button type="button" className="btn-ghost" onClick={onResetPuzzle}>
                    <RotateCcw size={14} /> Reset
                  </button>
                </>
              ) : (
                <button type="button" className="btn-primary full-width" onClick={onNextPuzzle}>
                  Next Tactical Challenge <ChevronRight size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Theme Filter Pills */}
          <div className="theme-filter-wrap">
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                className={`filter-chip ${puzzleThemeFilter === t ? 'active' : ''}`}
                onClick={() => onChangeThemeFilter(t)}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Puzzle Catalog List */}
          <div className="catalog-list">
            {filteredPuzzles.map((p) => {
              const solved = profile.puzzlesSolved.includes(p.id)
              const active = p.id === activePuzzle.id
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`catalog-item ${active ? 'active' : ''} ${solved ? 'solved' : ''}`}
                  onClick={() => onSelectPuzzle(p)}
                >
                  <div className="catalog-item-main">
                    <strong>{p.title}</strong>
                    <span>
                      {p.theme} · {p.rating}
                    </span>
                  </div>
                  {solved ? (
                    <CheckCircle2 size={16} className="emerald-icon" />
                  ) : (
                    <ChevronRight size={15} className="muted-icon" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="panel-scroll-body">
          {/* Active Interactive Guided Lesson */}
          <div className="lesson-active-card">
            <div className="row-between">
              <span className="eyebrow">{activeLesson.category}</span>
              <span className="difficulty-pill">
                Step {lessonStepIdx + 1} / {activeLesson.steps.length}
              </span>
            </div>

            <h3 className="mission-title">{activeLesson.title}</h3>

            {/* Step Progress Dots */}
            <div className="lesson-progress-bar">
              {activeLesson.steps.map((_, i) => (
                <span
                  key={i}
                  className={`step-seg ${
                    i < lessonStepIdx ? 'done' : i === lessonStepIdx ? 'current' : ''
                  }`}
                />
              ))}
            </div>

            <div className="lesson-step-box">
              <h4>{currentStep.instruction}</h4>
              <p>{currentStep.explanation}</p>
            </div>

            {lessonStepCompleted && currentStep.successFeedback && (
              <div className="lesson-success-box">
                <CheckCircle2 size={16} />
                <p>{currentStep.successFeedback}</p>
              </div>
            )}

            <div className="mission-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={onPrevLessonStep}
                disabled={lessonStepIdx === 0}
              >
                Back
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={onNextLessonStep}
                disabled={Boolean(currentStep.expectedMovesUci && !lessonStepCompleted)}
              >
                {isLastStep ? 'Complete Lesson' : 'Continue'} <ChevronRight size={15} />
              </button>
            </div>
          </div>

          {/* All Interactive Lessons */}
          <span className="eyebrow section-label">Interactive Curriculum</span>
          <div className="catalog-list">
            {INTERACTIVE_LESSONS.map((lesson) => {
              const completed = profile.lessonsCompleted.includes(lesson.id)
              const active = lesson.id === activeLesson.id
              return (
                <button
                  key={lesson.id}
                  type="button"
                  className={`catalog-item ${active ? 'active' : ''}`}
                  onClick={() => onSelectLesson(lesson)}
                >
                  <div className="catalog-item-main">
                    <strong>{lesson.title}</strong>
                    <span>
                      <BookOpen size={11} style={{ display: 'inline', marginRight: 4 }} />
                      {lesson.category} · {lesson.steps.length} interactive steps
                    </span>
                  </div>
                  {completed ? (
                    <CheckCircle2 size={16} className="emerald-icon" />
                  ) : (
                    <ChevronRight size={15} className="muted-icon" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </aside>
  )
}
