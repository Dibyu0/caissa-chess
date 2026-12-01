import { Chess } from 'chess.js'
import type { Color, PieceSymbol, Square } from 'chess.js'
import {
  Award,
  Compass,
  Crown,
  Palette,
  Swords,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { soundEngine } from './audio/soundEngine.ts'
import { ChessBoard } from './components/board/ChessBoard.tsx'
import { EvalPillar } from './components/board/EvalPillar.tsx'
import { PlayerBar } from './components/board/PlayerBar.tsx'
import { AppearanceModal } from './components/panels/AppearanceModal.tsx'
import { AtlasPanel } from './components/panels/AtlasPanel.tsx'
import { DojoPanel } from './components/panels/DojoPanel.tsx'
import { LensToolbar } from './components/panels/LensToolbar.tsx'
import { PlayPanel } from './components/panels/PlayPanel.tsx'
import { ReviewPanel } from './components/panels/ReviewPanel.tsx'
import { TIME_CONTROLS } from './utils/format.ts'
import { IMMORTAL_GAMES } from './data/immortalGames.ts'
import { INTERACTIVE_LESSONS } from './data/lessons.ts'
import { OPENING_ATLAS } from './data/openings.ts'
import { CURATED_PUZZLES } from './data/puzzles.ts'
import { buildGameReviewReport, classifyAndExplainMove } from './engine/coach.ts'
import { engineClient } from './engine/engineClient.ts'
import { lookupOpening } from './engine/openingBook.ts'
import { BOT_PERSONALITIES, uciLineToSan } from './engine/search.ts'
import { computeSpatialAnalysis } from './engine/spatialAnalysis.ts'
import type {
  AppMode,
  BotPersonalityId,
  EngineLine,
  GameReviewReport,
  ImmortalGame,
  LessonItem,
  MoveRecord,
  OpeningBranch,
  PlayerProfile,
  PuzzleItem,
  TacticalArrow,
  TimeControlId,
  VisionLenses,
} from './types/chess.ts'
import { loadProfile, saveProfile } from './utils/storage.ts'

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

const DEFAULT_LENSES: VisionLenses = {
  controlField: false,
  tacticalRays: true,
  xrayPins: true,
  weaknesses: false,
  hoverPreview: true,
  blunderGuard: true,
}

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile())
  const [mode, setMode] = useState<AppMode>('play')
  const [appearanceOpen, setAppearanceOpen] = useState(false)
  const [lenses, setLenses] = useState<VisionLenses>(DEFAULT_LENSES)
  const [boardOrientation, setBoardOrientation] = useState<Color>('w')

  // Sync theme & audio preferences
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', profile.uiTheme)
    soundEngine.setEnabled(profile.soundEnabled)
    saveProfile(profile)
  }, [profile])

  // =========================================================================
  // 1. PLAY ARENA STATE
  // =========================================================================
  const [personality, setPersonality] = useState<BotPersonalityId>('tactician')
  const [playerSide, setPlayerSide] = useState<Color>('w')
  const [timeControlId, setTimeControlId] = useState<TimeControlId>('rapid')
  const [playStartFen, setPlayStartFen] = useState<string>(START_FEN)
  const [playMoves, setPlayMoves] = useState<MoveRecord[]>([])
  const [playViewPly, setPlayViewPly] = useState<number>(0)
  const [playGameOver, setPlayGameOver] = useState<{ over: boolean; reason: string | null }>({
    over: false,
    reason: null,
  })
  const [botThinking, setBotThinking] = useState(false)
  const [whiteClock, setWhiteClock] = useState<number | null>(TIME_CONTROLS.rapid.initialSeconds)
  const [blackClock, setBlackClock] = useState<number | null>(TIME_CONTROLS.rapid.initialSeconds)
  const [playEngineLines, setPlayEngineLines] = useState<EngineLine[]>([])
  const [showPlayEngineLines, setShowPlayEngineLines] = useState(false)
  const [hintArrow, setHintArrow] = useState<TacticalArrow | null>(null)
  const [hintLoading, setHintLoading] = useState(false)
  const [blunderWarning, setBlunderWarning] = useState<string | null>(null)
  const [pvOverlayFen, setPvOverlayFen] = useState<string | null>(null)
  const [isVisualizingPv, setIsVisualizingPv] = useState(false)
  const [hoverPreviewBanner, setHoverPreviewBanner] = useState<{
    target: Square
    tag: string
    tone: 'good' | 'warn' | 'neutral'
  } | null>(null)

  const latestEvalRef = useRef<{ cp: number; mate?: number; bestUci?: string; bestLineUci?: string[]; bestLineSan?: string[] }>({
    cp: 15,
  })
  const botReqSeq = useRef(0)

  // Current live FEN of Play mode (latest ply)
  const playLatestFen = useMemo(
    () => (playMoves.length > 0 ? playMoves[playMoves.length - 1].fenAfter : playStartFen),
    [playMoves, playStartFen],
  )
  const playDisplayedFen = useMemo(() => {
    if (pvOverlayFen) return pvOverlayFen
    if (playViewPly === 0) return playStartFen
    return playMoves[Math.min(playViewPly, playMoves.length) - 1]?.fenAfter ?? playStartFen
  }, [pvOverlayFen, playViewPly, playMoves, playStartFen])

  // Opening label for Play mode
  let playOpening: { eco: string; name: string } | null = null
  for (let i = Math.min(playViewPly, playMoves.length) - 1; i >= 0; i--) {
    const mv = playMoves[i]
    if (mv.openingName && mv.openingEco) {
      playOpening = { eco: mv.openingEco, name: mv.openingName }
      break
    }
  }
  if (!playOpening) {
    const cur = lookupOpening(playDisplayedFen)
    if (cur && cur.eco !== 'A00') {
      playOpening = { eco: cur.eco, name: cur.name }
    }
  }

  // =========================================================================
  // 2. DOJO (PUZZLES + LESSONS) STATE
  // =========================================================================
  const [dojoView, setDojoView] = useState<'puzzles' | 'lessons'>('puzzles')
  const [puzzleThemeFilter, setPuzzleThemeFilter] = useState<string>('All')
  const [activePuzzle, setActivePuzzle] = useState<PuzzleItem>(CURATED_PUZZLES[0])
  const [puzzleFen, setPuzzleFen] = useState<string>(CURATED_PUZZLES[0].fen)
  const [puzzleStepIdx, setPuzzleStepIdx] = useState<number>(0)
  const [puzzleStatus, setPuzzleStatus] = useState<'solving' | 'wrong' | 'solved'>('solving')
  const [puzzleLastMove, setPuzzleLastMove] = useState<{ from: Square; to: Square } | null>(null)
  const [hintLevel, setHintLevel] = useState<number>(0)

  const [activeLesson, setActiveLesson] = useState<LessonItem>(INTERACTIVE_LESSONS[0])
  const [lessonStepIdx, setLessonStepIdx] = useState<number>(0)
  const [lessonFen, setLessonFen] = useState<string>(INTERACTIVE_LESSONS[0].steps[0].fen)
  const [lessonStepCompleted, setLessonStepCompleted] = useState<boolean>(false)
  const [lessonLastMove, setLessonLastMove] = useState<{ from: Square; to: Square } | null>(null)

  // =========================================================================
  // 3. OPENING ATLAS STATE
  // =========================================================================
  const [selectedOpening, setSelectedOpening] = useState<OpeningBranch>(OPENING_ATLAS[0])
  const [atlasPly, setAtlasPly] = useState<number>(OPENING_ATLAS[0].movesSan.length)
  const [drillMode, setDrillMode] = useState<boolean>(false)
  const [drillSide, setDrillSide] = useState<Color>('w')
  const [drillStatus, setDrillStatus] = useState<'active' | 'wrong' | 'completed'>('active')
  const [drillFeedback, setDrillFeedback] = useState<string | null>(null)

  const atlasFenAndLast = useMemo(() => {
    const c = new Chess()
    let last: { from: Square; to: Square } | null = null
    const limit = Math.min(atlasPly, selectedOpening.movesSan.length)
    for (let i = 0; i < limit; i++) {
      const m = c.move(selectedOpening.movesSan[i])
      if (m) last = { from: m.from, to: m.to }
    }
    return { fen: c.fen(), last }
  }, [selectedOpening, atlasPly])

  // =========================================================================
  // 4. CHRONICLE & REVIEW STUDIO STATE
  // =========================================================================
  const [reviewStartFen, setReviewStartFen] = useState<string>(START_FEN)
  const [reviewMoves, setReviewMoves] = useState<MoveRecord[]>([])
  const [reviewViewPly, setReviewViewPly] = useState<number>(0)
  const [reviewReport, setReviewReport] = useState<GameReviewReport | null>(null)
  const [isReviewing, setIsReviewing] = useState(false)
  const [reviewProgress, setReviewProgress] = useState(0)
  const [reviewEngineLines, setReviewEngineLines] = useState<EngineLine[]>([])
  const [activeImmortal, setActiveImmortal] = useState<ImmortalGame | null>(null)
  const [retryChallenge, setRetryChallenge] = useState<{
    ply: number
    fenBefore: string
    expectedUci: string
    expectedSan: string
    status: 'try' | 'solved' | 'wrong'
  } | null>(null)

  const reviewDisplayedFen = useMemo(() => {
    if (retryChallenge) return retryChallenge.fenBefore
    if (reviewViewPly === 0) return reviewStartFen
    return reviewMoves[Math.min(reviewViewPly, reviewMoves.length) - 1]?.fenAfter ?? reviewStartFen
  }, [retryChallenge, reviewViewPly, reviewMoves, reviewStartFen])

  // =========================================================================
  // UNIFIED ACTIVE BOARD DERIVATION
  // =========================================================================
  const activeFen = useMemo(() => {
    if (mode === 'play') return playDisplayedFen
    if (mode === 'dojo') return dojoView === 'puzzles' ? puzzleFen : lessonFen
    if (mode === 'atlas') return atlasFenAndLast.fen
    return reviewDisplayedFen
  }, [mode, playDisplayedFen, dojoView, puzzleFen, lessonFen, atlasFenAndLast.fen, reviewDisplayedFen])

  const spatial = useMemo(() => computeSpatialAnalysis(activeFen), [activeFen])

  // Live Eval score shown on the vertical EvalPillar
  const displayedEval = useMemo(() => {
    if (mode === 'play') {
      if (playEngineLines[0] && playViewPly === playMoves.length && !pvOverlayFen) {
        return { cp: playEngineLines[0].scoreCp, mate: playEngineLines[0].mateIn }
      }
      if (playViewPly > 0 && playMoves[playViewPly - 1]) {
        return {
          cp: playMoves[playViewPly - 1].evalAfter,
          mate: playMoves[playViewPly - 1].mateAfter,
        }
      }
      return { cp: 15, mate: undefined }
    }
    if (mode === 'review') {
      if (reviewEngineLines[0]) {
        return { cp: reviewEngineLines[0].scoreCp, mate: reviewEngineLines[0].mateIn }
      }
      if (reviewViewPly > 0 && reviewMoves[reviewViewPly - 1]) {
        return {
          cp: reviewMoves[reviewViewPly - 1].evalAfter,
          mate: reviewMoves[reviewViewPly - 1].mateAfter,
        }
      }
    }
    return { cp: Math.round(spatial.materialBalance * 100), mate: undefined }
  }, [
    mode,
    playEngineLines,
    playViewPly,
    playMoves,
    pvOverlayFen,
    reviewEngineLines,
    reviewViewPly,
    reviewMoves,
    spatial.materialBalance,
  ])

  // =========================================================================
  // BACKGROUND ENGINE ANALYSIS FOR PLAY & REVIEW MODES
  // =========================================================================
  useEffect(() => {
    let cancelled = false
    if (mode === 'play' && !pvOverlayFen && playViewPly === playMoves.length && !playGameOver.over) {
      void engineClient.analyzePosition(playLatestFen, 4, 240, 3).then((res) => {
        if (cancelled) return
        setPlayEngineLines(res.lines)
        if (res.lines[0]) {
          latestEvalRef.current = {
            cp: res.lines[0].scoreCp,
            mate: res.lines[0].mateIn,
            bestUci: res.lines[0].pvUci[0],
            bestLineUci: res.lines[0].pvUci,
            bestLineSan: res.lines[0].pvSan,
          }
        }
      })
    }
    return () => {
      cancelled = true
    }
  }, [mode, playLatestFen, playViewPly, playMoves.length, playGameOver.over, pvOverlayFen])

  useEffect(() => {
    let cancelled = false
    if (mode === 'review' && !isReviewing) {
      void engineClient.analyzePosition(reviewDisplayedFen, 4, 300, 3).then((res) => {
        if (!cancelled) setReviewEngineLines(res.lines)
      })
    }
    return () => {
      cancelled = true
    }
  }, [mode, reviewDisplayedFen, isReviewing])

  // =========================================================================
  // PLAY MODE: CHESS CLOCK TICKER
  // =========================================================================
  useEffect(() => {
    if (
      mode !== 'play' ||
      playGameOver.over ||
      playMoves.length === 0 ||
      timeControlId === 'unlimited'
    ) {
      return
    }
    const chess = new Chess(playLatestFen)
    const activeColor = chess.turn()
    const timer = window.setInterval(() => {
      if (activeColor === 'w') {
        setWhiteClock((prev) => {
          if (prev === null) return null
          if (prev <= 1) {
            setPlayGameOver({ over: true, reason: 'Black wins on time' })
            soundEngine.playGameEnd(playerSide === 'b')
            return 0
          }
          return prev - 1
        })
      } else {
        setBlackClock((prev) => {
          if (prev === null) return null
          if (prev <= 1) {
            setPlayGameOver({ over: true, reason: 'White wins on time' })
            soundEngine.playGameEnd(playerSide === 'w')
            return 0
          }
          return prev - 1
        })
      }
    }, 1000)

    return () => window.clearInterval(timer)
  }, [mode, playGameOver.over, playMoves.length, timeControlId, playLatestFen, playerSide])

  // =========================================================================
  // PLAY MODE: EXECUTE MOVE & TRIGGER ENGINE REPLY
  // =========================================================================
  const commitPlayMove = useCallback(
    async (from: Square, to: Square, promotion?: PieceSymbol, isBotMove = false) => {
      const chess = new Chess(playLatestFen)
      const fenBefore = chess.fen()
      let moveResult
      try {
        moveResult = chess.move({ from, to, promotion })
      } catch {
        return false
      }
      if (!moveResult) return false

      const fenAfter = chess.fen()
      const uci = `${moveResult.from}${moveResult.to}${moveResult.promotion ?? ''}`
      const ply = playMoves.length + 1

      // Play tactile audio
      if (chess.inCheck()) soundEngine.playCheck()
      else if (moveResult.flags.includes('k') || moveResult.flags.includes('q'))
        soundEngine.playCastle()
      else if (moveResult.captured) soundEngine.playCapture()
      else soundEngine.playMove()

      // Increment active player's clock
      const tc = TIME_CONTROLS[timeControlId]
      if (tc.incrementSeconds > 0 && playMoves.length > 0) {
        if (moveResult.color === 'w') {
          setWhiteClock((c) => (c !== null ? c + tc.incrementSeconds : null))
        } else {
          setBlackClock((c) => (c !== null ? c + tc.incrementSeconds : null))
        }
      }

      const prevEval = latestEvalRef.current
      const bestUci = prevEval.bestUci
      const bestSan =
        bestUci && bestUci.length >= 4
          ? uciLineToSan(fenBefore, [bestUci])[0]
          : undefined

      // Immediate optimistic move record (enriched asynchronously once quick eval returns)
      const optimisticRecord = classifyAndExplainMove({
        ply,
        color: moveResult.color,
        san: moveResult.san,
        uci,
        from: moveResult.from,
        to: moveResult.to,
        piece: moveResult.piece,
        captured: moveResult.captured,
        promotion: moveResult.promotion,
        flags: moveResult.flags,
        fenBefore,
        fenAfter,
        evalBefore: prevEval.cp,
        evalAfter: prevEval.cp,
        mateBefore: prevEval.mate,
        bestMoveUci: bestUci,
        bestMoveSan: bestSan,
        bestLineUci: prevEval.bestLineUci,
        bestLineSan: prevEval.bestLineSan,
      })

      setHintArrow(null)
      setBlunderWarning(null)
      setPvOverlayFen(null)
      setPlayMoves((prev) => [...prev, optimisticRecord])
      setPlayViewPly(ply)

      // Check game over conditions
      if (chess.isGameOver()) {
        let reason = 'Draw'
        let playerWon = false
        if (chess.isCheckmate()) {
          const winner = moveResult.color === 'w' ? 'White' : 'Black'
          reason = `${winner} wins by Checkmate`
          playerWon = moveResult.color === playerSide || personality === 'local2p'
        } else if (chess.isStalemate()) {
          reason = 'Draw by Stalemate'
        } else if (chess.isThreefoldRepetition()) {
          reason = 'Draw by Threefold Repetition'
        } else if (chess.isInsufficientMaterial()) {
          reason = 'Draw by Insufficient Material'
        } else if (chess.isDraw()) {
          reason = 'Draw by 50-Move Rule'
        }
        setPlayGameOver({ over: true, reason })
        soundEngine.playGameEnd(playerWon)
        setProfile((p) => ({
          ...p,
          gamesPlayed: p.gamesPlayed + 1,
          gamesWon: p.gamesWon + (playerWon ? 1 : 0),
        }))
      }

      // Async fast post-move evaluation to refine classification & Blunder Guard
      void engineClient.analyzePosition(fenAfter, 3, 150, 1).then((res) => {
        const top = res.lines[0]
        if (!top) return
        const refined = classifyAndExplainMove({
          ply,
          color: moveResult.color,
          san: moveResult.san,
          uci,
          from: moveResult.from,
          to: moveResult.to,
          piece: moveResult.piece,
          captured: moveResult.captured,
          promotion: moveResult.promotion,
          flags: moveResult.flags,
          fenBefore,
          fenAfter,
          evalBefore: prevEval.cp,
          evalAfter: top.scoreCp,
          mateBefore: prevEval.mate,
          mateAfter: top.mateIn,
          bestMoveUci: bestUci,
          bestMoveSan: bestSan,
          bestLineUci: prevEval.bestLineUci,
          bestLineSan: prevEval.bestLineSan,
        })

        setPlayMoves((prev) =>
          prev.map((m) => (m.ply === ply ? refined : m)),
        )

        if (!isBotMove && refined.classification === 'brilliant') {
          soundEngine.playBrilliant()
        }

        if (
          !isBotMove &&
          lenses.blunderGuard &&
          (refined.classification === 'blunder' || refined.classification === 'mistake')
        ) {
          setBlunderWarning(
            `${refined.san} ${
              refined.classification === 'blunder' ? 'is a critical blunder' : 'loses momentum'
            } (${refined.bestMoveSan ? `stronger was ${refined.bestMoveSan}` : 'check your undefended pieces'}).`,
          )
        }
      })

      return true
    },
    [playLatestFen, playMoves.length, timeControlId, playerSide, personality, lenses.blunderGuard],
  )

  // Trigger Bot Reply whenever it's the Bot's turn in Play Mode
  useEffect(() => {
    if (mode !== 'play' || playGameOver.over || personality === 'local2p') return
    const chess = new Chess(playLatestFen)
    if (chess.isGameOver()) return
    const botColor: Color = playerSide === 'w' ? 'b' : 'w'
    if (chess.turn() !== botColor) return

    const reqId = ++botReqSeq.current

    const delayTimer = window.setTimeout(() => {
      if (reqId !== botReqSeq.current) return
      setBotThinking(true)
      const playerSign = playerSide === 'w' ? 1 : -1
      const playerEvalCp = latestEvalRef.current.cp * playerSign
      void engineClient
        .requestBestMove(playLatestFen, personality, playerEvalCp, true)
        .then((res) => {
          if (reqId !== botReqSeq.current) return
          setBotThinking(false)
          if (res.bestMoveUci && res.bestMoveUci.length >= 4) {
            const from = res.bestMoveUci.slice(0, 2) as Square
            const to = res.bestMoveUci.slice(2, 4) as Square
            const promo =
              res.bestMoveUci.length > 4 ? (res.bestMoveUci[4] as PieceSymbol) : undefined
            void commitPlayMove(from, to, promo, true)
          }
        })
        .catch(() => {
          if (reqId === botReqSeq.current) setBotThinking(false)
        })
    }, 220)

    return () => {
      window.clearTimeout(delayTimer)
    }
  }, [mode, playLatestFen, playGameOver.over, personality, playerSide, commitPlayMove])

  const handleStartNewGame = useCallback(
    (opts: {
      personality: BotPersonalityId
      side: 'w' | 'b' | 'random'
      timeControlId: TimeControlId
      customStartFen?: string
    }) => {
      botReqSeq.current++
      setBotThinking(false)
      const resolvedSide: Color =
        opts.side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : opts.side
      const startFen = opts.customStartFen ?? START_FEN
      setPersonality(opts.personality)
      setPlayerSide(resolvedSide)
      setTimeControlId(opts.timeControlId)
      setPlayStartFen(startFen)
      setPlayMoves([])
      setPlayViewPly(0)
      setPlayGameOver({ over: false, reason: null })
      setPlayEngineLines([])
      setHintArrow(null)
      setBlunderWarning(null)
      setPvOverlayFen(null)
      setBoardOrientation(resolvedSide)

      const tc = TIME_CONTROLS[opts.timeControlId]
      const initSec = tc.initialSeconds > 0 ? tc.initialSeconds : null
      setWhiteClock(initSec)
      setBlackClock(initSec)
      latestEvalRef.current = { cp: 15 }
      engineClient.clearCache()
    },
    [],
  )

  const handlePlayUndo = useCallback(() => {
    if (playMoves.length === 0) return
    botReqSeq.current++
    setBotThinking(false)
    setBlunderWarning(null)
    setHintArrow(null)
    setPvOverlayFen(null)
    setPlayGameOver({ over: false, reason: null })

    // In bot mode, pop 2 plies if it's currently the player's turn so player retries their move
    const chess = new Chess(playLatestFen)
    const popCount =
      personality !== 'local2p' && chess.turn() === playerSide && playMoves.length >= 2 ? 2 : 1

    const nextMoves = playMoves.slice(0, Math.max(0, playMoves.length - popCount))
    setPlayMoves(nextMoves)
    setPlayViewPly(nextMoves.length)
  }, [playMoves, playLatestFen, personality, playerSide])

  const handlePlayHint = useCallback(async () => {
    if (mode !== 'play' || playGameOver.over || hintLoading) return
    setHintLoading(true)
    try {
      const res = await engineClient.analyzePosition(playDisplayedFen, 4, 320, 1)
      const top = res.lines[0]
      if (top && top.pvUci[0] && top.pvUci[0].length >= 4) {
        setHintArrow({
          from: top.pvUci[0].slice(0, 2) as Square,
          to: top.pvUci[0].slice(2, 4) as Square,
          kind: 'hint',
        })
      }
    } finally {
      setHintLoading(false)
    }
  }, [mode, playGameOver.over, hintLoading, playDisplayedFen])

  const handleVisualizeBestLine = useCallback(
    (uciMoves: string[], baseFen: string) => {
      if (isVisualizingPv || uciMoves.length === 0) return
      setIsVisualizingPv(true)
      const c = new Chess(baseFen)
      setPvOverlayFen(baseFen)

      const steps = uciMoves.slice(0, 5)
      steps.forEach((uci, idx) => {
        window.setTimeout(() => {
          try {
            c.move({
              from: uci.slice(0, 2),
              to: uci.slice(2, 4),
              promotion: uci[4],
            })
            setPvOverlayFen(c.fen())
            soundEngine.playMove()
          } catch {
            // Stop gracefully on invalid step
          }
        }, (idx + 1) * 620)
      })

      window.setTimeout(() => {
        setPvOverlayFen(null)
        setIsVisualizingPv(false)
      }, (steps.length + 1) * 620 + 600)
    },
    [isVisualizingPv],
  )

  const handleCopyPgn = useCallback(() => {
    const c = new Chess(playStartFen)
    for (const m of playMoves) {
      try {
        c.move(m.san)
      } catch {
        break
      }
    }
    void navigator.clipboard?.writeText(c.pgn())
  }, [playStartFen, playMoves])

  // =========================================================================
  // DOJO HANDLERS (PUZZLES + LESSONS)
  // =========================================================================
  const loadPuzzle = useCallback((p: PuzzleItem) => {
    setActivePuzzle(p)
    setPuzzleFen(p.fen)
    setPuzzleStepIdx(0)
    setPuzzleStatus('solving')
    setPuzzleLastMove(null)
    setHintLevel(0)
    setBoardOrientation(p.playerColor)
  }, [])

  const handleDojoMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      const uci = `${from}${to}${promotion ?? ''}`

      if (dojoView === 'puzzles') {
        if (puzzleStatus === 'solved') return false
        const expected = activePuzzle.solutionUci[puzzleStepIdx]
        const matches =
          uci === expected ||
          (expected.length === 5 && uci.startsWith(expected.slice(0, 4)) && promotion === expected[4])

        const c = new Chess(puzzleFen)
        let moved
        try {
          moved = c.move({ from, to, promotion })
        } catch {
          return false
        }
        if (!moved) return false

        // Also accept any immediate checkmate as solved!
        if (matches || c.isCheckmate()) {
          if (c.inCheck()) soundEngine.playCheck()
          else soundEngine.playMove()

          setPuzzleFen(c.fen())
          setPuzzleLastMove({ from, to })
          setPuzzleStatus('solving')

          const nextIdx = puzzleStepIdx + 1
          if (nextIdx >= activePuzzle.solutionUci.length || c.isCheckmate()) {
            setPuzzleStatus('solved')
            soundEngine.playBrilliant()
            setProfile((prev) => {
              const already = prev.puzzlesSolved.includes(activePuzzle.id)
              const delta = already ? 0 : hintLevel === 0 ? 18 : hintLevel === 1 ? 10 : 5
              const nextStreak = prev.streak + 1
              return {
                ...prev,
                dojoRating: prev.dojoRating + delta,
                streak: nextStreak,
                bestStreak: Math.max(prev.bestStreak, nextStreak),
                puzzlesSolved: already
                  ? prev.puzzlesSolved
                  : [...prev.puzzlesSolved, activePuzzle.id],
              }
            })
          } else {
            // Auto-play opponent reply smoothly
            const oppUci = activePuzzle.solutionUci[nextIdx]
            window.setTimeout(() => {
              const replyBoard = new Chess(c.fen())
              const oppMove = replyBoard.move({
                from: oppUci.slice(0, 2),
                to: oppUci.slice(2, 4),
                promotion: oppUci[4],
              })
              if (oppMove) {
                soundEngine.playMove()
                setPuzzleFen(replyBoard.fen())
                setPuzzleLastMove({ from: oppMove.from, to: oppMove.to })
                setPuzzleStepIdx(nextIdx + 1)
              }
            }, 420)
          }
          return true
        } else {
          soundEngine.playError()
          setPuzzleStatus('wrong')
          setProfile((prev) => ({
            ...prev,
            streak: 0,
            dojoRating: Math.max(800, prev.dojoRating - 6),
          }))
          return false
        }
      } else {
        // Guided Interactive Lesson move check
        const step = activeLesson.steps[lessonStepIdx]
        if (!step.expectedMovesUci || lessonStepCompleted) return false
        if (step.expectedMovesUci.includes(uci)) {
          const c = new Chess(lessonFen)
          const m = c.move({ from, to, promotion })
          if (m) {
            soundEngine.playBrilliant()
            setLessonFen(c.fen())
            setLessonLastMove({ from, to })
            setLessonStepCompleted(true)
            return true
          }
        } else {
          soundEngine.playError()
        }
        return false
      }
    },
    [
      dojoView,
      puzzleStatus,
      activePuzzle,
      puzzleStepIdx,
      puzzleFen,
      hintLevel,
      activeLesson,
      lessonStepIdx,
      lessonStepCompleted,
      lessonFen,
    ],
  )

  const handleRevealPuzzleHint = useCallback(() => {
    setHintLevel((prev) => {
      const next = Math.min(3, prev + 1)
      if (next >= 2) {
        setLenses((l) => ({ ...l, [activePuzzle.focusLens]: true }))
      }
      return next
    })
  }, [activePuzzle.focusLens])

  const loadLessonStep = useCallback((lesson: LessonItem, idx: number) => {
    const step = lesson.steps[idx]
    setActiveLesson(lesson)
    setLessonStepIdx(idx)
    setLessonFen(step.fen)
    setLessonStepCompleted(!step.expectedMovesUci)
    setLessonLastMove(null)
    setBoardOrientation('w')
    if (step.autoLens) {
      setLenses((prev) => ({ ...prev, ...step.autoLens }))
    }
  }, [])

  // =========================================================================
  // OPENING ATLAS HANDLERS
  // =========================================================================
  const handleSelectOpening = useCallback((op: OpeningBranch) => {
    setSelectedOpening(op)
    setAtlasPly(op.movesSan.length)
    setDrillMode(false)
    setDrillStatus('active')
    setDrillFeedback(null)
  }, [])

  const handleStartOpeningDrill = useCallback(
    (side: Color) => {
      setDrillMode(true)
      setDrillSide(side)
      setDrillStatus('active')
      setDrillFeedback(null)
      setBoardOrientation(side)

      if (side === 'w') {
        setAtlasPly(0)
      } else {
        // Auto-play White's first move so Black replies immediately
        setAtlasPly(0)
        window.setTimeout(() => {
          setAtlasPly(1)
          soundEngine.playMove()
        }, 340)
      }
    },
    [],
  )

  const handleAtlasDrillMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      if (!drillMode || drillStatus === 'completed') return false
      const expectedUci = selectedOpening.movesUci[atlasPly]
      const expectedSan = selectedOpening.movesSan[atlasPly]
      const playedUci = `${from}${to}${promotion ?? ''}`

      if (playedUci === expectedUci) {
        soundEngine.playMove()
        const nextPly = atlasPly + 1
        setAtlasPly(nextPly)
        setDrillStatus('active')
        setDrillFeedback(`Spot on! ${expectedSan} follows master theory.`)

        if (nextPly >= selectedOpening.movesUci.length) {
          setDrillStatus('completed')
          soundEngine.playBrilliant()
          setProfile((prev) => ({
            ...prev,
            openingsDrilled: prev.openingsDrilled.includes(selectedOpening.id)
              ? prev.openingsDrilled
              : [...prev.openingsDrilled, selectedOpening.id],
          }))
        } else {
          // Auto-play opponent's next book move
          window.setTimeout(() => {
            const afterOpp = nextPly + 1
            soundEngine.playMove()
            setAtlasPly(afterOpp)
            if (afterOpp >= selectedOpening.movesUci.length) {
              setDrillStatus('completed')
              soundEngine.playBrilliant()
              setProfile((prev) => ({
                ...prev,
                openingsDrilled: prev.openingsDrilled.includes(selectedOpening.id)
                  ? prev.openingsDrilled
                  : [...prev.openingsDrilled, selectedOpening.id],
              }))
            }
          }, 420)
        }
        return true
      } else {
        soundEngine.playError()
        setDrillStatus('wrong')
        setDrillFeedback(
          `Not the book move — theory here is ${expectedSan}. Look at the golden guide arrow!`,
        )
        return false
      }
    },
    [drillMode, drillStatus, selectedOpening, atlasPly],
  )

  // =========================================================================
  // CHRONICLE & REVIEW STUDIO HANDLERS
  // =========================================================================
  const runBatchReview = useCallback(async (startFen: string, movesToReview: MoveRecord[]) => {
    if (movesToReview.length === 0) return
    setIsReviewing(true)
    setReviewProgress(0)
    setRetryChallenge(null)

    const fens = [startFen, ...movesToReview.map((m) => m.fenAfter)]
    const evals: { cp: number; mate?: number; bestUci: string; pvUci: string[]; pvSan: string[] }[] =
      Array(fens.length)

    await engineClient.reviewGame(
      fens,
      (step) => {
        evals[step.index] = {
          cp: step.line?.scoreCp ?? 0,
          mate: step.line?.mateIn,
          bestUci: step.bestMoveUci,
          pvUci: step.line?.pvUci ?? [],
          pvSan: step.line?.pvSan ?? [],
        }
        setReviewProgress(Math.round(((step.index + 1) / step.total) * 100))
      },
      3,
      95,
    )

    const enriched = movesToReview.map((m, idx) => {
      const before = evals[idx] ?? { cp: 0, bestUci: '', pvUci: [], pvSan: [] }
      const after = evals[idx + 1] ?? { cp: 0, bestUci: '', pvUci: [], pvSan: [] }
      const bestSan =
        before.bestUci && before.bestUci.length >= 4
          ? uciLineToSan(m.fenBefore, [before.bestUci])[0]
          : undefined
      return classifyAndExplainMove({
        ply: m.ply,
        color: m.color,
        san: m.san,
        uci: m.uci,
        from: m.from,
        to: m.to,
        piece: m.piece,
        captured: m.captured,
        promotion: m.promotion,
        flags: m.flags,
        fenBefore: m.fenBefore,
        fenAfter: m.fenAfter,
        evalBefore: before.cp,
        evalAfter: after.cp,
        mateBefore: before.mate,
        mateAfter: after.mate,
        bestMoveUci: before.bestUci,
        bestMoveSan: bestSan,
        bestLineUci: before.pvUci,
        bestLineSan: before.pvSan,
      })
    })

    setReviewMoves(enriched)
    setReviewReport(buildGameReviewReport(enriched))
    setIsReviewing(false)
  }, [])

  const loadGameIntoReview = useCallback(
    (pgn: string, immortal: ImmortalGame | null = null): string | null => {
      const parser = new Chess()
      // Try FEN first if string looks like FEN (has slashes)
      if (pgn.includes('/') && pgn.split(' ').length >= 4) {
        try {
          parser.load(pgn)
          setReviewStartFen(parser.fen())
          setReviewMoves([])
          setReviewViewPly(0)
          setReviewReport(null)
          setActiveImmortal(null)
          setRetryChallenge(null)
          return null
        } catch {
          return 'Invalid FEN string — please double-check the position syntax.'
        }
      }

      try {
        parser.loadPgn(pgn)
      } catch {
        return 'Could not parse PGN — check move notation and try again.'
      }

      const history = parser.history({ verbose: true })
      const replay = new Chess()
      const built: MoveRecord[] = []
      history.forEach((mv, idx) => {
        const fenBefore = replay.fen()
        replay.move(mv.san)
        const fenAfter = replay.fen()
        built.push(
          classifyAndExplainMove({
            ply: idx + 1,
            color: mv.color,
            san: mv.san,
            uci: `${mv.from}${mv.to}${mv.promotion ?? ''}`,
            from: mv.from,
            to: mv.to,
            piece: mv.piece,
            captured: mv.captured,
            promotion: mv.promotion,
            flags: mv.flags,
            fenBefore,
            fenAfter,
            evalBefore: 0,
            evalAfter: 0,
          }),
        )
      })

      setReviewStartFen(START_FEN)
      setReviewMoves(built)
      setReviewViewPly(0)
      setReviewReport(null)
      setActiveImmortal(immortal)
      setRetryChallenge(null)
      setBoardOrientation('w')
      return null
    },
    [],
  )

  const handleLaunchReviewFromPlay = useCallback(() => {
    setReviewStartFen(playStartFen)
    setReviewMoves(playMoves)
    setReviewViewPly(playMoves.length)
    setReviewReport(null)
    setActiveImmortal(null)
    setRetryChallenge(null)
    setMode('review')
    if (playMoves.length > 0) {
      void runBatchReview(playStartFen, playMoves)
    }
  }, [playStartFen, playMoves, runBatchReview])

  const handleRetryCriticalMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      if (!retryChallenge) return false
      const uci = `${from}${to}${promotion ?? ''}`
      if (uci === retryChallenge.expectedUci) {
        soundEngine.playBrilliant()
        setRetryChallenge((prev) => (prev ? { ...prev, status: 'solved' } : null))
        return true
      } else {
        soundEngine.playError()
        setRetryChallenge((prev) => (prev ? { ...prev, status: 'wrong' } : null))
        return false
      }
    },
    [retryChallenge],
  )

  // Load Opera Game by default when visiting Review tab with no games loaded yet
  const handleSwitchMode = (nextMode: AppMode) => {
    setMode(nextMode)
    if (nextMode === 'review' && reviewMoves.length === 0) {
      if (playMoves.length > 0) {
        setReviewStartFen(playStartFen)
        setReviewMoves(playMoves)
        setReviewViewPly(playMoves.length)
        setReviewReport(buildGameReviewReport(playMoves))
      } else {
        loadGameIntoReview(IMMORTAL_GAMES[0].pgn, IMMORTAL_GAMES[0])
      }
    }
    if (nextMode === 'dojo' && dojoView === 'puzzles') {
      setBoardOrientation(activePuzzle.playerColor)
    }
  }

  // =========================================================================
  // KEYBOARD SHORTCUTS (F = Flip, ←/→ = Step Moves, Z = Undo, H = Hint)
  // =========================================================================
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLInputElement
      ) {
        return
      }
      if (e.key === 'f' || e.key === 'F') {
        setBoardOrientation((o) => (o === 'w' ? 'b' : 'w'))
      } else if (e.key === 'ArrowLeft') {
        if (mode === 'play') setPlayViewPly((p) => Math.max(0, p - 1))
        else if (mode === 'review') setReviewViewPly((p) => Math.max(0, p - 1))
        else if (mode === 'atlas' && !drillMode) setAtlasPly((p) => Math.max(0, p - 1))
      } else if (e.key === 'ArrowRight') {
        if (mode === 'play') setPlayViewPly((p) => Math.min(playMoves.length, p + 1))
        else if (mode === 'review') setReviewViewPly((p) => Math.min(reviewMoves.length, p + 1))
        else if (mode === 'atlas' && !drillMode) {
          setAtlasPly((p) => Math.min(selectedOpening.movesSan.length, p + 1))
        }
      } else if ((e.key === 'z' || e.key === 'Z') && mode === 'play') {
        handlePlayUndo()
      } else if ((e.key === 'h' || e.key === 'H') && mode === 'play') {
        void handlePlayHint()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    mode,
    playMoves.length,
    reviewMoves.length,
    drillMode,
    selectedOpening.movesSan.length,
    handlePlayUndo,
    handlePlayHint,
  ])

  // =========================================================================
  // COMPUTE BOARD PROPS PER ACTIVE MODE
  // =========================================================================
  const boardOverlayArrows = useMemo<TacticalArrow[]>(() => {
    const arrows: TacticalArrow[] = []
    if (mode === 'play') {
      if (hintArrow) arrows.push(hintArrow)
      if (showPlayEngineLines && playEngineLines[0]?.pvUci[0]?.length >= 4) {
        const uci = playEngineLines[0].pvUci[0]
        arrows.push({
          from: uci.slice(0, 2) as Square,
          to: uci.slice(2, 4) as Square,
          kind: 'best',
        })
      }
    } else if (mode === 'dojo') {
      if (dojoView === 'puzzles' && hintLevel >= 3 && puzzleStatus !== 'solved') {
        const exp = activePuzzle.solutionUci[puzzleStepIdx]
        if (exp && exp.length >= 4) {
          arrows.push({
            from: exp.slice(0, 2) as Square,
            to: exp.slice(2, 4) as Square,
            kind: 'hint',
          })
        }
      } else if (dojoView === 'lessons') {
        const step = activeLesson.steps[lessonStepIdx]
        if (step.arrows && !lessonStepCompleted) arrows.push(...step.arrows)
      }
    } else if (mode === 'atlas') {
      if (drillMode && drillStatus === 'wrong') {
        const exp = selectedOpening.movesUci[atlasPly]
        if (exp && exp.length >= 4) {
          arrows.push({
            from: exp.slice(0, 2) as Square,
            to: exp.slice(2, 4) as Square,
            kind: 'hint',
          })
        }
      }
    } else if (mode === 'review') {
      if (!retryChallenge && reviewEngineLines[0]?.pvUci[0]?.length >= 4) {
        const uci = reviewEngineLines[0].pvUci[0]
        arrows.push({
          from: uci.slice(0, 2) as Square,
          to: uci.slice(2, 4) as Square,
          kind: 'best',
        })
      }
    }
    return arrows
  }, [
    mode,
    hintArrow,
    showPlayEngineLines,
    playEngineLines,
    dojoView,
    hintLevel,
    puzzleStatus,
    activePuzzle,
    puzzleStepIdx,
    activeLesson,
    lessonStepIdx,
    lessonStepCompleted,
    drillMode,
    drillStatus,
    selectedOpening,
    atlasPly,
    retryChallenge,
    reviewEngineLines,
  ])

  const boardHighlightSquares = useMemo<Square[]>(() => {
    if (mode === 'dojo' && dojoView === 'lessons') {
      return activeLesson.steps[lessonStepIdx].highlightSquares ?? []
    }
    if (mode === 'dojo' && dojoView === 'puzzles' && hintLevel >= 2 && puzzleStatus !== 'solved') {
      const exp = activePuzzle.solutionUci[puzzleStepIdx]
      if (exp && exp.length >= 4) return [exp.slice(0, 2) as Square]
    }
    return []
  }, [mode, dojoView, activeLesson, lessonStepIdx, hintLevel, puzzleStatus, activePuzzle, puzzleStepIdx])

  const boardLastMove = useMemo(() => {
    if (mode === 'play' && !pvOverlayFen && playViewPly > 0) {
      const m = playMoves[playViewPly - 1]
      return m ? { from: m.from, to: m.to, classification: m.classification } : null
    }
    if (mode === 'dojo') {
      return dojoView === 'puzzles' ? puzzleLastMove : lessonLastMove
    }
    if (mode === 'atlas') return atlasFenAndLast.last
    if (mode === 'review' && !retryChallenge && reviewViewPly > 0) {
      const m = reviewMoves[reviewViewPly - 1]
      return m ? { from: m.from, to: m.to, classification: m.classification } : null
    }
    return null
  }, [
    mode,
    pvOverlayFen,
    playViewPly,
    playMoves,
    dojoView,
    puzzleLastMove,
    lessonLastMove,
    atlasFenAndLast.last,
    retryChallenge,
    reviewViewPly,
    reviewMoves,
  ])

  const boardInteractive = useMemo(() => {
    if (mode === 'play') {
      return !playGameOver.over && !botThinking && !isVisualizingPv && playViewPly === playMoves.length
    }
    if (mode === 'dojo') {
      if (dojoView === 'puzzles') return puzzleStatus !== 'solved'
      return Boolean(activeLesson.steps[lessonStepIdx].expectedMovesUci && !lessonStepCompleted)
    }
    if (mode === 'atlas') {
      return drillMode && drillStatus !== 'completed'
    }
    if (mode === 'review') {
      return Boolean(retryChallenge && retryChallenge.status !== 'solved')
    }
    return false
  }, [
    mode,
    playGameOver.over,
    botThinking,
    isVisualizingPv,
    playViewPly,
    playMoves.length,
    dojoView,
    puzzleStatus,
    activeLesson,
    lessonStepIdx,
    lessonStepCompleted,
    drillMode,
    drillStatus,
    retryChallenge,
  ])

  const boardAllowedColor: Color | 'both' = useMemo(() => {
    if (mode === 'play') return personality === 'local2p' ? 'both' : playerSide
    if (mode === 'dojo') return dojoView === 'puzzles' ? activePuzzle.playerColor : 'w'
    if (mode === 'atlas') return drillSide
    return 'both'
  }, [mode, personality, playerSide, dojoView, activePuzzle.playerColor, drillSide])

  const handleBoardMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      if (mode === 'play') return void commitPlayMove(from, to, promotion, false)
      if (mode === 'dojo') return handleDojoMove(from, to, promotion)
      if (mode === 'atlas') return handleAtlasDrillMove(from, to, promotion)
      if (mode === 'review') return handleRetryCriticalMove(from, to, promotion)
      return false
    },
    [mode, commitPlayMove, handleDojoMove, handleAtlasDrillMove, handleRetryCriticalMove],
  )

  // Top & bottom player identities
  const activeTurn = useMemo(() => new Chess(activeFen).turn(), [activeFen])
  const botMeta = BOT_PERSONALITIES[personality]
  const topColor: Color = boardOrientation === 'w' ? 'b' : 'w'
  const bottomColor: Color = boardOrientation

  const getPlayerBarInfo = (side: Color) => {
    if (mode === 'play') {
      const isBot = personality !== 'local2p' && side !== playerSide
      return {
        name: isBot
          ? botMeta.name
          : personality === 'local2p'
            ? side === 'w'
              ? 'White Player'
              : 'Black Player'
            : 'You',
        subtitle: isBot ? botMeta.epithet : 'Challenger',
        elo: isBot ? botMeta.elo : profile.dojoRating,
        clock: side === 'w' ? whiteClock : blackClock,
        thinking: isBot && botThinking,
      }
    }
    if (mode === 'review' && activeImmortal) {
      const [wName, bName] = activeImmortal.players.split(' vs. ')
      return {
        name: side === 'w' ? wName : bName ?? 'Grandmaster',
        subtitle: activeImmortal.event,
        elo: undefined,
        clock: null,
        thinking: false,
      }
    }
    return {
      name: side === 'w' ? 'White Army' : 'Black Army',
      subtitle:
        mode === 'dojo'
          ? dojoView === 'puzzles'
            ? activePuzzle.theme
            : activeLesson.category
          : selectedOpening.name,
      elo: undefined,
      clock: null,
      thinking: false,
    }
  }

  const topInfo = getPlayerBarInfo(topColor)
  const bottomInfo = getPlayerBarInfo(bottomColor)

  const toggleLens = (lens: keyof VisionLenses) => {
    setLenses((prev) => ({ ...prev, [lens]: !prev[lens] }))
  }

  return (
    <div className="caissa-app">
      {/* Top Architectural Navigation Header */}
      <header className="caissa-topbar">
        <div className="brand-lockup" onClick={() => handleSwitchMode('play')}>
          <div className="brand-emblem">
            <Crown size={18} />
          </div>
          <div className="brand-text">
            <span className="brand-title">CAÏSSA</span>
            <span className="brand-sub">Tactile Force Engine</span>
          </div>
        </div>

        <nav className="mode-nav" aria-label="Workspace modes">
          <button
            type="button"
            className={`nav-pill ${mode === 'play' ? 'active' : ''}`}
            onClick={() => handleSwitchMode('play')}
          >
            <Swords size={15} />
            <span>Play Arena</span>
          </button>
          <button
            type="button"
            className={`nav-pill ${mode === 'dojo' ? 'active' : ''}`}
            onClick={() => handleSwitchMode('dojo')}
          >
            <Target size={15} />
            <span>Tactical Dojo</span>
          </button>
          <button
            type="button"
            className={`nav-pill ${mode === 'atlas' ? 'active' : ''}`}
            onClick={() => handleSwitchMode('atlas')}
          >
            <Compass size={15} />
            <span>Opening Atlas</span>
          </button>
          <button
            type="button"
            className={`nav-pill ${mode === 'review' ? 'active' : ''}`}
            onClick={() => handleSwitchMode('review')}
          >
            <Crown size={15} />
            <span>Chronicle & Vault</span>
          </button>
        </nav>

        <div className="topbar-utilities">
          <div className="profile-elo-pill" title="Your Persistent Dojo Elo Rating">
            <Award size={14} className="gold-icon" />
            <span>{profile.dojoRating}</span>
          </div>
          <button
            type="button"
            className="util-icon-btn"
            onClick={() =>
              setProfile((p) => ({ ...p, soundEnabled: !p.soundEnabled }))
            }
            title={profile.soundEnabled ? 'Mute tactile sound' : 'Enable tactile sound'}
          >
            {profile.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button
            type="button"
            className="util-icon-btn"
            onClick={() => setAppearanceOpen(true)}
            title="Atelier Board & Piece Craft"
          >
            <Palette size={16} />
          </button>
        </div>
      </header>

      {/* Main Split Workspace: Center Tactile Board Stage + Right Intelligence Studio */}
      <main className="caissa-workspace">
        <section className="board-stage">
          {/* Top Player Strip */}
          <PlayerBar
            name={topInfo.name}
            subtitle={topInfo.subtitle}
            elo={topInfo.elo}
            color={topColor}
            pieceSet={profile.pieceSet}
            isActiveTurn={activeTurn === topColor}
            isThinking={topInfo.thinking}
            capturedPieces={
              topColor === 'w' ? spatial.capturedByWhite : spatial.capturedByBlack
            }
            materialAdvantage={
              topColor === 'w' ? spatial.materialBalance : -spatial.materialBalance
            }
            clockSeconds={topInfo.clock}
          />

          {/* Eval Pillar + Main Tactile Chessboard */}
          <div className="board-and-eval-row">
            <EvalPillar
              scoreCp={displayedEval.cp}
              mateIn={displayedEval.mate}
              orientation={boardOrientation}
              isThinking={botThinking || isReviewing}
            />

            <div className="board-frame">
              <ChessBoard
                fen={activeFen}
                orientation={boardOrientation}
                boardTheme={profile.boardTheme}
                pieceSet={profile.pieceSet}
                lenses={lenses}
                spatial={spatial}
                interactive={boardInteractive}
                allowedColor={boardAllowedColor}
                lastMove={boardLastMove}
                highlightSquares={boardHighlightSquares}
                overlayArrows={boardOverlayArrows}
                onMove={handleBoardMove}
                onHoverEvalPreview={setHoverPreviewBanner}
              />

              {/* Non-intrusive Blunder Guard Toast */}
              {mode === 'play' && blunderWarning && (
                <div className="blunder-guard-toast">
                  <span>{blunderWarning}</span>
                  <div className="toast-btns">
                    <button type="button" className="btn-toast-undo" onClick={handlePlayUndo}>
                      Take Back
                    </button>
                    <button
                      type="button"
                      className="btn-toast-dismiss"
                      onClick={() => setBlunderWarning(null)}
                    >
                      Keep
                    </button>
                  </div>
                </div>
              )}

              {/* Live Hover What-If Telemetry Micro-Strip */}
              {hoverPreviewBanner && lenses.hoverPreview && (
                <div className={`whatif-hud-badge tone-${hoverPreviewBanner.tone}`}>
                  What-If → <strong>{hoverPreviewBanner.target}</strong>:{' '}
                  <span>{hoverPreviewBanner.tag}</span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Player Strip */}
          <PlayerBar
            name={bottomInfo.name}
            subtitle={bottomInfo.subtitle}
            elo={bottomInfo.elo}
            color={bottomColor}
            pieceSet={profile.pieceSet}
            isActiveTurn={activeTurn === bottomColor}
            isThinking={bottomInfo.thinking}
            capturedPieces={
              bottomColor === 'w' ? spatial.capturedByWhite : spatial.capturedByBlack
            }
            materialAdvantage={
              bottomColor === 'w' ? spatial.materialBalance : -spatial.materialBalance
            }
            clockSeconds={bottomInfo.clock}
          />

          {/* Spatial Vision Lens Bar & Quick Controls */}
          <LensToolbar
            lenses={lenses}
            onToggleLens={toggleLens}
            activeMotifs={spatial.activeMotifTags}
            onFlipBoard={() => setBoardOrientation((o) => (o === 'w' ? 'b' : 'w'))}
            onRequestHint={mode === 'play' ? () => void handlePlayHint() : undefined}
            onUndo={mode === 'play' ? handlePlayUndo : undefined}
            canUndo={mode === 'play' && playMoves.length > 0}
            showBlunderGuard={mode === 'play'}
            hintLoading={hintLoading}
          />
        </section>

        {/* Contextual Right Intelligence Panel */}
        {mode === 'play' && (
          <PlayPanel
            personality={personality}
            playerSide={playerSide}
            timeControlId={timeControlId}
            moves={playMoves}
            viewPly={playViewPly}
            isGameOver={playGameOver.over}
            gameOverReason={playGameOver.reason}
            openingLabel={playOpening}
            radar={spatial.radar}
            engineLines={playEngineLines}
            showEngineLines={showPlayEngineLines}
            isVisualizingPv={isVisualizingPv}
            onToggleEngineLines={() => setShowPlayEngineLines((s) => !s)}
            onSelectPly={(ply) => {
              setPvOverlayFen(null)
              setPlayViewPly(ply)
            }}
            onStartNewGame={handleStartNewGame}
            onResign={() => {
              setPlayGameOver({
                over: true,
                reason: `${playerSide === 'w' ? 'Black' : 'White'} wins by Resignation`,
              })
              soundEngine.playGameEnd(false)
            }}
            onVisualizeBestLine={handleVisualizeBestLine}
            onLaunchReview={handleLaunchReviewFromPlay}
            onCopyPgn={handleCopyPgn}
          />
        )}

        {mode === 'dojo' && (
          <DojoPanel
            dojoView={dojoView}
            onChangeDojoView={(v) => {
              setDojoView(v)
              if (v === 'lessons') {
                loadLessonStep(activeLesson, lessonStepIdx)
              } else {
                setBoardOrientation(activePuzzle.playerColor)
              }
            }}
            profile={profile}
            activePuzzle={activePuzzle}
            puzzleThemeFilter={puzzleThemeFilter}
            onChangeThemeFilter={setPuzzleThemeFilter}
            puzzleStatus={puzzleStatus}
            hintLevel={hintLevel}
            onSelectPuzzle={loadPuzzle}
            onNextPuzzle={() => {
              const pool =
                puzzleThemeFilter === 'All'
                  ? CURATED_PUZZLES
                  : CURATED_PUZZLES.filter((p) => p.theme === puzzleThemeFilter)
              const idx = pool.findIndex((p) => p.id === activePuzzle.id)
              const next = pool[(idx + 1) % pool.length] ?? CURATED_PUZZLES[0]
              loadPuzzle(next)
            }}
            onResetPuzzle={() => loadPuzzle(activePuzzle)}
            onRevealHint={handleRevealPuzzleHint}
            activeLesson={activeLesson}
            lessonStepIdx={lessonStepIdx}
            lessonStepCompleted={lessonStepCompleted}
            onSelectLesson={(lesson) => loadLessonStep(lesson, 0)}
            onPrevLessonStep={() => {
              if (lessonStepIdx > 0) loadLessonStep(activeLesson, lessonStepIdx - 1)
            }}
            onNextLessonStep={() => {
              if (lessonStepIdx + 1 < activeLesson.steps.length) {
                loadLessonStep(activeLesson, lessonStepIdx + 1)
              } else {
                soundEngine.playBrilliant()
                setProfile((prev) => ({
                  ...prev,
                  lessonsCompleted: prev.lessonsCompleted.includes(activeLesson.id)
                    ? prev.lessonsCompleted
                    : [...prev.lessonsCompleted, activeLesson.id],
                }))
                const curIdx = INTERACTIVE_LESSONS.findIndex((l) => l.id === activeLesson.id)
                const nextLesson =
                  INTERACTIVE_LESSONS[(curIdx + 1) % INTERACTIVE_LESSONS.length]
                loadLessonStep(nextLesson, 0)
              }
            }}
          />
        )}

        {mode === 'atlas' && (
          <AtlasPanel
            selectedOpening={selectedOpening}
            atlasPly={atlasPly}
            drillMode={drillMode}
            drillSide={drillSide}
            drillStatus={drillStatus}
            drillFeedback={drillFeedback}
            profile={profile}
            onSelectOpening={handleSelectOpening}
            onStepPly={(ply) => {
              setAtlasPly(ply)
              soundEngine.playMove()
            }}
            onStartDrill={handleStartOpeningDrill}
            onExitDrill={() => {
              setDrillMode(false)
              setAtlasPly(selectedOpening.movesSan.length)
            }}
            onPracticeFromHere={(fen) => {
              const turn = new Chess(fen).turn()
              handleStartNewGame({
                personality,
                side: turn,
                timeControlId,
                customStartFen: fen,
              })
              setMode('play')
            }}
          />
        )}

        {mode === 'review' && (
          <ReviewPanel
            moves={reviewMoves}
            viewPly={reviewViewPly}
            report={reviewReport}
            isReviewing={isReviewing}
            reviewProgress={reviewProgress}
            engineLines={reviewEngineLines}
            activeImmortal={activeImmortal}
            retryChallenge={retryChallenge}
            onSelectPly={(ply) => {
              setRetryChallenge(null)
              setReviewViewPly(ply)
            }}
            onRunDeepReview={() => void runBatchReview(reviewStartFen, reviewMoves)}
            onLoadImmortalGame={(g) => {
              loadGameIntoReview(g.pgn, g)
            }}
            onImportPgnOrFen={(txt) => loadGameIntoReview(txt, null)}
            onStartRetryMoment={(ply) => {
              const m = reviewMoves[ply - 1]
              if (!m || !m.bestMoveUci) return
              setBoardOrientation(m.color)
              setRetryChallenge({
                ply,
                fenBefore: m.fenBefore,
                expectedUci: m.bestMoveUci,
                expectedSan: m.bestMoveSan ?? m.bestMoveUci,
                status: 'try',
              })
            }}
            onCancelRetry={() => setRetryChallenge(null)}
          />
        )}
      </main>

      {/* Atelier Appearance Modal */}
      <AppearanceModal
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        uiTheme={profile.uiTheme}
        boardTheme={profile.boardTheme}
        pieceSet={profile.pieceSet}
        soundEnabled={profile.soundEnabled}
        onChangeUiTheme={(uiTheme) => setProfile((p) => ({ ...p, uiTheme }))}
        onChangeBoardTheme={(boardTheme) => setProfile((p) => ({ ...p, boardTheme }))}
        onChangePieceSet={(pieceSet) => setProfile((p) => ({ ...p, pieceSet }))}
        onToggleSound={() => setProfile((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
      />
    </div>
  )
}
