import type { Color, PieceSymbol, Square } from 'chess.js'
import type {
  GameReviewReport,
  MoveClassification,
  MoveRecord,
  SpatialAnalysis,
} from '../types/chess.ts'
import { lookupOpening } from './openingBook.ts'
import { computeSpatialAnalysis } from './spatialAnalysis.ts'

const PIECE_NAME: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
}

const CENTER_SQUARES = new Set<Square>(['d4', 'd5', 'e4', 'e5', 'c4', 'c5', 'f4', 'f5'])

export interface CoachMoveInput {
  ply: number
  color: Color
  san: string
  uci: string
  from: Square
  to: Square
  piece: PieceSymbol
  captured?: PieceSymbol
  promotion?: PieceSymbol
  flags: string
  fenBefore: string
  fenAfter: string
  evalBefore: number // White perspective
  evalAfter: number
  mateBefore?: number
  mateAfter?: number
  bestMoveUci?: string
  bestMoveSan?: string
  bestLineUci?: string[]
  bestLineSan?: string[]
}

/**
 * Convert centipawns into winning probability (0..100) using Lichess-style logistic curve.
 */
export function cpToWinPercent(cp: number): number {
  const clamped = Math.max(-1500, Math.min(1500, cp))
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1)
}

export function classifyAndExplainMove(input: CoachMoveInput): MoveRecord {
  const moverSign = input.color === 'w' ? 1 : -1
  const winBefore = cpToWinPercent(input.evalBefore * moverSign)
  const winAfter = cpToWinPercent(input.evalAfter * moverSign)
  const winDrop = Math.max(0, winBefore - winAfter)

  const cpBeforePerspective = input.evalBefore * moverSign
  const cpAfterPerspective = input.evalAfter * moverSign
  const cpLoss = Math.max(0, Math.round(cpBeforePerspective - cpAfterPerspective))

  const spatialBefore = computeSpatialAnalysis(input.fenBefore)
  const spatialAfter = computeSpatialAnalysis(input.fenAfter)
  const openingAfter = lookupOpening(input.fenAfter)
  const isInBook = Boolean(openingAfter && input.ply <= 14)

  // Detect sacrifices (mover's material decreased or piece landed on a square where it can be captured profitably, yet eval stays winning/equal)
  const matDeltaMover = (spatialAfter.materialBalance - spatialBefore.materialBalance) * moverSign
  const movedPieceHanging = spatialAfter.hangingPieces.some(
    (h) => h.square === input.to && h.color === input.color,
  )
  const isBestMove = Boolean(input.bestMoveUci && input.bestMoveUci === input.uci)
  const foundForcedMate =
    input.mateAfter !== undefined &&
    Math.sign(input.mateAfter) === moverSign &&
    (input.mateBefore === undefined || Math.sign(input.mateBefore) !== moverSign)

  let classification: MoveClassification = 'good'

  if (isInBook && cpLoss < 45) {
    classification = 'book'
  } else if (
    (movedPieceHanging || matDeltaMover <= -2) &&
    cpLoss <= 25 &&
    cpAfterPerspective >= 100 &&
    input.piece !== 'p'
  ) {
    classification = 'brilliant'
  } else if (foundForcedMate || (isBestMove && cpLoss <= 10 && winAfter >= 65 && winBefore < 58)) {
    classification = 'great'
  } else if (isBestMove || (cpLoss <= 18 && winDrop <= 2.2)) {
    classification = 'best'
  } else if (winDrop <= 5.5 && cpLoss <= 55) {
    classification = 'good'
  } else if (winDrop <= 11.5 && cpLoss <= 120) {
    classification = 'inaccuracy'
  } else if (winDrop <= 22 && cpLoss <= 240) {
    classification = 'mistake'
  } else {
    classification = 'blunder'
  }

  // Generate crisp, human Grandmaster narrative explaining WHY!
  const { headline, explanation, motifs } = synthesizeNarrative(
    input,
    classification,
    spatialBefore,
    spatialAfter,
    openingAfter?.name,
    cpLoss,
  )

  return {
    ply: input.ply,
    moveNumber: Math.ceil(input.ply / 2),
    color: input.color,
    san: input.san,
    uci: input.uci,
    from: input.from,
    to: input.to,
    piece: input.piece,
    captured: input.captured,
    promotion: input.promotion,
    flags: input.flags,
    fenBefore: input.fenBefore,
    fenAfter: input.fenAfter,
    evalBefore: input.evalBefore,
    evalAfter: input.evalAfter,
    mateBefore: input.mateBefore,
    mateAfter: input.mateAfter,
    bestMoveUci: input.bestMoveUci,
    bestMoveSan: input.bestMoveSan,
    bestLineUci: input.bestLineUci,
    bestLineSan: input.bestLineSan,
    cpLoss,
    classification,
    coachHeadline: headline,
    coachExplanation: explanation,
    motifs,
    openingName: openingAfter?.name,
    openingEco: openingAfter?.eco,
  }
}

function synthesizeNarrative(
  input: CoachMoveInput,
  cls: MoveClassification,
  before: SpatialAnalysis,
  after: SpatialAnalysis,
  openingName: string | undefined,
  cpLoss: number,
): { headline: string; explanation: string; motifs: string[] } {
  const motifs: string[] = []
  const reasons: string[] = []
  const isCastle = input.flags.includes('k') || input.flags.includes('q')
  const isPromo = Boolean(input.promotion)
  const isCheck = input.san.includes('+') || input.san.includes('#')
  const isMate = input.san.includes('#')

  // Check newly created tactical motifs for the moving side
  const newFork = after.forks.find(
    (f) => f.attackerColor === input.color && f.attackerSq === input.to,
  )
  const newPin = after.pinsAndSkewers.find(
    (p) =>
      p.attackerColor === input.color &&
      !before.pinsAndSkewers.some(
        (bp) => bp.attackerSq === p.attackerSq && bp.middleSq === p.middleSq,
      ),
  )
  const newSelfHanging = after.hangingPieces.find(
    (h) =>
      h.color === input.color &&
      !before.hangingPieces.some((bh) => bh.square === h.square && bh.color === h.color),
  )
  const newOutpost = after.weaknesses.find(
    (w) => w.color === input.color && w.kind === 'outpost' && w.square === input.to,
  )
  const newPassedPawn = after.weaknesses.find(
    (w) => w.color === input.color && w.kind === 'passed-pawn' && w.square === input.to,
  )

  if (isMate) {
    motifs.push('Checkmate')
    return {
      headline: `Checkmate with ${input.san}!`,
      explanation: `Decisive finish! The opponent's king has no escape squares left on the board.`,
      motifs,
    }
  }

  if (newFork) {
    motifs.push('Fork')
    reasons.push(`Unleashes a devastating double attack: ${newFork.description}.`)
  }
  if (newPin) {
    motifs.push(newPin.type === 'skewer' ? 'Skewer' : 'Pin')
    reasons.push(`Establishes tactical x-ray pressure: ${newPin.description}.`)
  }
  if (isCastle) {
    motifs.push('King Safety')
    reasons.push(
      `Tucks the king safely behind a pawn shield while connecting and activating the rook.`,
    )
  }
  if (isPromo) {
    motifs.push('Promotion')
    reasons.push(`Promotes the passed pawn on ${input.to}, transforming material balance decisively.`)
  }
  if (newOutpost) {
    motifs.push('Outpost')
    reasons.push(
      `Anchors the ${PIECE_NAME[input.piece]} on a dominant outpost at ${input.to} where enemy pawns cannot dislodge it.`,
    )
  }
  if (newPassedPawn) {
    motifs.push('Passed Pawn')
    reasons.push(`Advances a dangerous passed pawn on ${input.to}, demanding constant opponent attention.`)
  }

  // Opening / development logic
  if (cls === 'book' && openingName) {
    motifs.push('Opening Theory')
    return {
      headline: `${input.san} — ${openingName}`,
      explanation: `Sound classical theory. ${reasons[0] ?? 'Contests central space and prepares harmonious piece development.'}`,
      motifs,
    }
  }

  // Mistake / Blunder explanation
  if (cls === 'blunder' || cls === 'mistake' || cls === 'inaccuracy') {
    const label =
      cls === 'blunder'
        ? 'Critical Blunder'
        : cls === 'mistake'
          ? 'Costly Mistake'
          : 'Slight Inaccuracy'

    if (newSelfHanging) {
      motifs.push('Hanging Piece')
      reasons.push(
        `Leaves the ${PIECE_NAME[newSelfHanging.piece]} on ${newSelfHanging.square} ${
          newSelfHanging.severity === 'undefended' ? 'completely undefended' : 'vulnerable to a winning capture'
        }.`,
      )
    } else if (
      input.mateAfter !== undefined &&
      Math.sign(input.mateAfter) !== (input.color === 'w' ? 1 : -1)
    ) {
      motifs.push('Allowed Mate')
      reasons.push(
        `Allows a forced checkmate in ${Math.abs(input.mateAfter)} moves! Defending the king was urgent.`,
      )
    } else {
      reasons.push(
        `Concedes roughly ${(cpLoss / 100).toFixed(1)} pawns of advantage in evaluation.`,
      )
    }

    if (input.bestMoveSan && input.bestMoveSan !== input.san) {
      reasons.push(`Stronger was ${input.bestMoveSan}, keeping tighter control over the position.`)
    }

    return {
      headline: `${input.san} — ${label}`,
      explanation: reasons.join(' '),
      motifs,
    }
  }

  // Brilliant / Great / Best / Good explanations
  if (cls === 'brilliant') {
    motifs.push('Sacrifice')
    return {
      headline: `${input.san}!! — Brilliant Sacrifice`,
      explanation:
        reasons[0] ??
        `Courageous tactical sacrifice! Offers material to rip open enemy defenses and seize a winning initiative.`,
      motifs,
    }
  }

  if (reasons.length === 0) {
    if (input.captured) {
      motifs.push('Capture')
      reasons.push(
        `Captures the enemy ${PIECE_NAME[input.captured]} on ${input.to}, simplifying into a favorable structure.`,
      )
    } else if (isCheck) {
      motifs.push('Check')
      reasons.push(`Seizes the initiative with check on ${input.to}, forcing the opponent onto the defensive.`)
    } else if (CENTER_SQUARES.has(input.to)) {
      motifs.push('Center Control')
      reasons.push(
        `Claims central territory on ${input.to}, expanding scope for your minor pieces and rooks.`,
      )
    } else if (
      input.ply <= 16 &&
      (input.piece === 'n' || input.piece === 'b') &&
      (input.from[1] === '1' || input.from[1] === '8')
    ) {
      motifs.push('Development')
      reasons.push(`Activates the ${PIECE_NAME[input.piece]} off the back rank toward active squares.`)
    } else if (input.piece === 'r') {
      motifs.push('Rook Activity')
      reasons.push(`Repositions the rook to ${input.to} to contest files and support upcoming breaks.`)
    } else {
      reasons.push(
        `Improves piece harmony on ${input.to} while maintaining balance across the board.`,
      )
    }
  }

  const badgeText =
    cls === 'great'
      ? 'Great Find'
      : cls === 'best'
        ? 'Engine Choice'
        : 'Solid Move'

  return {
    headline: `${input.san} — ${badgeText}`,
    explanation: reasons.join(' '),
    motifs,
  }
}

export function buildGameReviewReport(moves: MoveRecord[]): GameReviewReport {
  const emptyCounts = (): Record<MoveClassification, number> => ({
    book: 0,
    brilliant: 0,
    great: 0,
    best: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  })

  const whiteCounts = emptyCounts()
  const blackCounts = emptyCounts()

  const wAccScores: number[] = []
  const bAccScores: number[] = []

  const turningPoints: GameReviewReport['turningPoints'] = []

  for (const m of moves) {
    const moverSign = m.color === 'w' ? 1 : -1
    const winBefore = cpToWinPercent(m.evalBefore * moverSign)
    const winAfter = cpToWinPercent(m.evalAfter * moverSign)
    const winDrop = Math.max(0, winBefore - winAfter)
    // CAPS-inspired per-move accuracy curve
    const moveAcc =
      m.classification === 'book'
        ? 100
        : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * winDrop) - 3.1669))

    if (m.color === 'w') {
      whiteCounts[m.classification]++
      wAccScores.push(moveAcc)
    } else {
      blackCounts[m.classification]++
      bAccScores.push(moveAcc)
    }

    const evalSwing = Math.abs(winAfter - winBefore)
    if (
      m.classification === 'brilliant' ||
      m.classification === 'blunder' ||
      m.classification === 'mistake' ||
      m.classification === 'great' ||
      evalSwing >= 16
    ) {
      turningPoints.push({
        ply: m.ply,
        san: m.san,
        color: m.color,
        classification: m.classification,
        headline: m.coachHeadline,
        evalSwing: Math.round(evalSwing),
      })
    }
  }

  const avg = (arr: number[]) =>
    arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : 100

  const whiteAccuracy = avg(wAccScores)
  const blackAccuracy = avg(bAccScores)

  const accToElo = (acc: number) =>
    Math.round(Math.max(550, Math.min(2650, 480 + Math.pow(acc / 100, 2.2) * 2050)) / 10) * 10

  turningPoints.sort((a, b) => b.evalSwing - a.evalSwing)

  const topPoints = turningPoints.slice(0, 5).sort((a, b) => a.ply - b.ply)
  const totalBlunders = whiteCounts.blunder + blackCounts.blunder
  const totalBrilliant = whiteCounts.brilliant + blackCounts.brilliant

  let summaryNarrative = ''
  if (moves.length < 6) {
    summaryNarrative = 'A brief opening skirmish — play deeper into the middlegame for richer strategic insights.'
  } else if (totalBrilliant > 0) {
    summaryNarrative = `A thrilling battle featuring ${totalBrilliant} brilliant tactical spark${totalBrilliant > 1 ? 's' : ''}! White played at ${whiteAccuracy}% precision while Black scored ${blackAccuracy}%.`
  } else if (totalBlunders === 0) {
    summaryNarrative = `Remarkably disciplined chess from both sides with zero blunders. Subtle positional margins decided the equilibrium.`
  } else {
    const steadier = whiteAccuracy >= blackAccuracy ? 'White' : 'Black'
    summaryNarrative = `${steadier} kept a steadier hand through the tactical complications (${Math.max(whiteAccuracy, blackAccuracy)}% accuracy). Review the highlighted turning points below to lock in the winning ideas.`
  }

  return {
    whiteAccuracy,
    blackAccuracy,
    whiteEstElo: accToElo(whiteAccuracy),
    blackEstElo: accToElo(blackAccuracy),
    whiteCounts,
    blackCounts,
    turningPoints: topPoints,
    summaryNarrative,
  }
}
