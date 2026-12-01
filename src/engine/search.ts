import { Chess } from 'chess.js'
import type { BotPersonality, BotPersonalityId, EngineLine } from '../types/chess.ts'
import { evaluateBoard } from './evaluator.ts'
import {
  FastBoard,
  KING,
  PAWN,
  WHITE,
  moveCaptured,
  moveFrom,
  movePromo,
  moveTo,
  moveToUci,
} from './fastBoard.ts'
import { pickBookMove } from './openingBook.ts'

export const BOT_PERSONALITIES: Record<BotPersonalityId, BotPersonality> = {
  apprentice: {
    id: 'apprentice',
    name: 'Mila — The Apprentice',
    epithet: 'Natural Learner',
    elo: 850,
    description: 'Develops intuitively and occasionally leaves tactical openings to sharpen your vision.',
    styleTag: 'Forgiving',
    depth: 2,
    moveTimeMs: 180,
    blunderChance: 0.24,
    noiseCp: 160,
    aggression: 0.2,
  },
  tactician: {
    id: 'tactician',
    name: 'Soren — Club Tactician',
    epithet: 'Gambit Hunter',
    elo: 1350,
    description: 'Loves open files, piece sacrifices, and aggressive attacks toward your king.',
    styleTag: 'Aggressive',
    depth: 4,
    moveTimeMs: 320,
    blunderChance: 0.08,
    noiseCp: 55,
    aggression: 0.85,
  },
  architect: {
    id: 'architect',
    name: 'Elena — Positional Architect',
    epithet: 'Endgame Maestro',
    elo: 1700,
    description: 'Prioritizes center dominance, clean pawn structure, and patient positional squeezes.',
    styleTag: 'Positional',
    depth: 5,
    moveTimeMs: 480,
    blunderChance: 0.02,
    noiseCp: 16,
    aggression: 0.15,
  },
  ironmaster: {
    id: 'ironmaster',
    name: 'Caïssa Prime — Iron Master',
    epithet: 'Full Engine Power',
    elo: 2150,
    description: 'Deep iterative search with relentless tactical precision and ruthless conversion.',
    styleTag: 'Grandmaster',
    depth: 6,
    moveTimeMs: 750,
    blunderChance: 0,
    noiseCp: 0,
    aggression: 0.35,
  },
  adaptive: {
    id: 'adaptive',
    name: 'Adaptive Flow Coach',
    epithet: 'Dynamic Sparring',
    elo: 1500,
    description: 'Calibrates strength in real time to keep every match tense, instructive, and winnable.',
    styleTag: 'Adaptive',
    depth: 4,
    moveTimeMs: 360,
    blunderChance: 0.05,
    noiseCp: 35,
    aggression: 0.4,
  },
  local2p: {
    id: 'local2p',
    name: 'Over-the-Board (2 Players)',
    epithet: 'Pass & Play',
    elo: 0,
    description: 'Play face-to-face on one screen with full spatial lenses and post-game analysis.',
    styleTag: 'Human vs Human',
    depth: 0,
    moveTimeMs: 0,
    blunderChance: 0,
    noiseCp: 0,
    aggression: 0,
  },
}

const INF = 100000
const MATE_SCORE = 50000
const MATE_THRESHOLD = 48000

// Transposition Table (fixed size: 131072 entries)
const TT_SIZE = 1 << 17
const TT_MASK = TT_SIZE - 1
const TT_EXACT = 0
const TT_ALPHA = 1
const TT_BETA = 2

const ttKeyHi = new Uint32Array(TT_SIZE)
const ttKeyLo = new Uint32Array(TT_SIZE)
const ttDepth = new Int8Array(TT_SIZE)
const ttFlag = new Uint8Array(TT_SIZE)
const ttScore = new Int32Array(TT_SIZE)
const ttBestMove = new Int32Array(TT_SIZE)

export function clearTranspositionTable(): void {
  ttDepth.fill(-1)
  ttKeyHi.fill(0)
  ttKeyLo.fill(0)
  ttBestMove.fill(0)
}
clearTranspositionTable()

const MVV_VALUES = [0, 100, 320, 330, 500, 900, 10000]

export interface SearchOptions {
  maxDepth: number
  timeLimitMs: number
  multiPv?: number
  aggression?: number
  useBook?: boolean
  personality?: BotPersonalityId
  playerEvalCp?: number // Used for adaptive calibration
}

export interface SearchResult {
  bestMoveUci: string
  lines: EngineLine[]
  depth: number
  nodes: number
  fromBook?: boolean
}

class SearchContext {
  board: FastBoard
  nodes = 0
  deadline = 0
  aborted = false
  aggression = 0
  killer1 = new Int32Array(64)
  killer2 = new Int32Array(64)
  history = new Int32Array(64 * 64)

  constructor(board: FastBoard, timeLimitMs: number, aggression = 0) {
    this.board = board
    this.deadline = performance.now() + timeLimitMs
    this.aggression = aggression
  }

  checkTime(): boolean {
    if ((this.nodes & 2047) === 0 && performance.now() >= this.deadline) {
      this.aborted = true
    }
    return this.aborted
  }

  scoreMove(m: number, ttMove: number, ply: number): number {
    if (m === ttMove) return 2_000_000
    const cap = moveCaptured(m)
    const promo = movePromo(m)
    if (cap !== 0 || promo !== 0) {
      const attacker = Math.abs(this.board.squares[moveFrom(m)])
      return 1_000_000 + MVV_VALUES[cap] * 10 - attacker + (promo ? MVV_VALUES[promo] * 8 : 0)
    }
    if (ply < 64) {
      if (m === this.killer1[ply]) return 900_000
      if (m === this.killer2[ply]) return 850_000
    }
    return this.history[(moveFrom(m) << 6) | moveTo(m)]
  }

  orderMoves(moves: number[], ttMove: number, ply: number): void {
    const scores = new Int32Array(moves.length)
    for (let i = 0; i < moves.length; i++) {
      scores[i] = this.scoreMove(moves[i], ttMove, ply)
    }
    // Insertion sort (fast for ~25-40 chess moves)
    for (let i = 1; i < moves.length; i++) {
      const m = moves[i]
      const s = scores[i]
      let j = i - 1
      while (j >= 0 && scores[j] < s) {
        moves[j + 1] = moves[j]
        scores[j + 1] = scores[j]
        j--
      }
      moves[j + 1] = m
      scores[j + 1] = s
    }
  }

  quiesce(alpha: number, beta: number, ply: number): number {
    this.nodes++
    if (this.checkTime()) return 0

    const standPat = evaluateBoard(this.board, this.aggression)
    if (standPat >= beta) return beta
    if (standPat > alpha) alpha = standPat
    if (ply >= 32) return standPat

    const captures = this.board.generatePseudoMoves(true)
    this.orderMoves(captures, 0, ply)

    for (let i = 0; i < captures.length; i++) {
      const m = captures[i]
      // Delta pruning
      const cap = moveCaptured(m)
      if (cap !== 0 && movePromo(m) === 0 && standPat + MVV_VALUES[cap] + 220 < alpha) {
        continue
      }
      if (!this.board.makeMove(m)) continue
      const score = -this.quiesce(-beta, -alpha, ply + 1)
      this.board.unmakeMove(m)
      if (this.aborted) return 0
      if (score >= beta) return beta
      if (score > alpha) alpha = score
    }
    return alpha
  }

  negamax(depth: number, alpha: number, beta: number, ply: number, allowNull: boolean): number {
    this.nodes++
    if (this.checkTime()) return 0

    if (this.board.halfmove >= 100) return 0

    const inCheck = this.board.inCheck()
    if (inCheck && ply < 24) {
      depth++ // Check extension
    }

    if (depth <= 0) {
      return this.quiesce(alpha, beta, ply)
    }

    const origAlpha = alpha
    const ttIdx = this.board.hashLo & TT_MASK
    let ttMove = 0
    if (
      ttDepth[ttIdx] >= 0 &&
      ttKeyHi[ttIdx] === this.board.hashHi &&
      ttKeyLo[ttIdx] === this.board.hashLo
    ) {
      ttMove = ttBestMove[ttIdx]
      if (ttDepth[ttIdx] >= depth && ply > 0) {
        let score = ttScore[ttIdx]
        if (score > MATE_THRESHOLD) score -= ply
        else if (score < -MATE_THRESHOLD) score += ply

        const flag = ttFlag[ttIdx]
        if (flag === TT_EXACT) return score
        if (flag === TT_ALPHA && score <= alpha) return alpha
        if (flag === TT_BETA && score >= beta) return beta
      }
    }

    // Null-move pruning (skip if in check or endgame with few pieces)
    if (allowNull && !inCheck && depth >= 3 && ply > 0 && hasNonPawnMaterial(this.board)) {
      this.board.makeNullMove()
      const nullScore = -this.negamax(depth - 3, -beta, -beta + 1, ply + 1, false)
      this.board.unmakeNullMove()
      if (this.aborted) return 0
      if (nullScore >= beta) return beta
    }

    const moves = this.board.generatePseudoMoves(false)
    this.orderMoves(moves, ttMove, ply)

    let legalCount = 0
    let bestScore = -INF
    let bestMove = 0

    for (let i = 0; i < moves.length; i++) {
      const m = moves[i]
      if (!this.board.makeMove(m)) continue
      legalCount++

      let score: number
      if (legalCount === 1) {
        score = -this.negamax(depth - 1, -beta, -alpha, ply + 1, true)
      } else {
        // Late Move Reductions for quiet late moves
        const isQuiet = moveCaptured(m) === 0 && movePromo(m) === 0
        let reduction = 0
        if (depth >= 3 && legalCount >= 4 && isQuiet && !inCheck && !this.board.inCheck()) {
          reduction = legalCount >= 10 ? 2 : 1
        }
        score = -this.negamax(depth - 1 - reduction, -alpha - 1, -alpha, ply + 1, true)
        if (score > alpha && reduction > 0) {
          score = -this.negamax(depth - 1, -alpha - 1, -alpha, ply + 1, true)
        }
        if (score > alpha && score < beta) {
          score = -this.negamax(depth - 1, -beta, -alpha, ply + 1, true)
        }
      }

      this.board.unmakeMove(m)
      if (this.aborted) return 0

      if (score > bestScore) {
        bestScore = score
        bestMove = m
        if (score > alpha) {
          alpha = score
          if (alpha >= beta) {
            if (moveCaptured(m) === 0 && ply < 64) {
              this.killer2[ply] = this.killer1[ply]
              this.killer1[ply] = m
              const hIdx = (moveFrom(m) << 6) | moveTo(m)
              this.history[hIdx] = Math.min(500_000, this.history[hIdx] + depth * depth)
            }
            break
          }
        }
      }
    }

    if (legalCount === 0) {
      return inCheck ? -MATE_SCORE + ply : 0
    }

    // Store in transposition table
    let storeScore = bestScore
    if (storeScore > MATE_THRESHOLD) storeScore += ply
    else if (storeScore < -MATE_THRESHOLD) storeScore -= ply

    ttKeyHi[ttIdx] = this.board.hashHi
    ttKeyLo[ttIdx] = this.board.hashLo
    ttDepth[ttIdx] = depth
    ttScore[ttIdx] = storeScore
    ttBestMove[ttIdx] = bestMove
    ttFlag[ttIdx] =
      bestScore <= origAlpha ? TT_ALPHA : bestScore >= beta ? TT_BETA : TT_EXACT

    return bestScore
  }

  extractPv(firstMove: number, maxLen = 8): string[] {
    const pv: string[] = []
    const undoMoves: number[] = []
    const seen = new Set<string>()

    let curMove = firstMove
    for (let i = 0; i < maxLen && curMove !== 0; i++) {
      const key = `${this.board.hashHi}:${this.board.hashLo}`
      if (seen.has(key)) break
      seen.add(key)

      // Validate curMove is legal in current board
      const legal = this.board.generateLegalMoves()
      if (!legal.includes(curMove)) break
      if (!this.board.makeMove(curMove)) break

      pv.push(moveToUci(curMove))
      undoMoves.push(curMove)

      const ttIdx = this.board.hashLo & TT_MASK
      if (
        ttKeyHi[ttIdx] === this.board.hashHi &&
        ttKeyLo[ttIdx] === this.board.hashLo &&
        ttBestMove[ttIdx] !== 0
      ) {
        curMove = ttBestMove[ttIdx]
      } else {
        break
      }
    }

    for (let i = undoMoves.length - 1; i >= 0; i--) {
      this.board.unmakeMove(undoMoves[i])
    }
    return pv
  }
}

function hasNonPawnMaterial(board: FastBoard): boolean {
  const side = board.turn
  for (let sq = 0; sq < 64; sq++) {
    const p = board.squares[sq]
    if (p === 0) continue
    if ((p > 0 ? WHITE : -1) === side) {
      const absP = Math.abs(p)
      if (absP !== PAWN && absP !== KING) return true
    }
  }
  return false
}

export function uciLineToSan(fen: string, uciMoves: string[]): string[] {
  const chess = new Chess(fen)
  const sans: string[] = []
  for (const uci of uciMoves) {
    if (uci.length < 4) break
    try {
      const m = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.length > 4 ? uci[4] : undefined,
      })
      if (!m) break
      sans.push(m.san)
    } catch {
      break
    }
  }
  return sans
}

function scoreToWhiteCpAndMate(
  sideToMoveScore: number,
  sideToMove: 1 | -1,
): { scoreCp: number; mateIn?: number } {
  const whiteScore = sideToMove === WHITE ? sideToMoveScore : -sideToMoveScore
  if (Math.abs(whiteScore) >= MATE_THRESHOLD) {
    const pliesToMate = MATE_SCORE - Math.abs(whiteScore)
    const movesToMate = Math.max(1, Math.ceil(pliesToMate / 2))
    return {
      scoreCp: whiteScore > 0 ? 10000 : -10000,
      mateIn: whiteScore > 0 ? movesToMate : -movesToMate,
    }
  }
  return { scoreCp: whiteScore }
}

/**
 * Core iterative deepening search returning top Multi-PV lines.
 */
export function runEngineSearch(fen: string, options: SearchOptions): SearchResult {
  const board = new FastBoard(fen)
  const legalMoves = board.generateLegalMoves()

  if (legalMoves.length === 0) {
    const inCheck = board.inCheck()
    const score = inCheck ? -MATE_SCORE : 0
    const converted = scoreToWhiteCpAndMate(score, board.turn)
    return {
      bestMoveUci: '',
      lines: [
        {
          multipv: 1,
          scoreCp: converted.scoreCp,
          mateIn: converted.mateIn,
          pvUci: [],
          pvSan: [],
          depth: 0,
          nodes: 0,
        },
      ],
      depth: 0,
      nodes: 0,
    }
  }

  // Opening book check when playing a bot move
  if (options.useBook) {
    const bookMove = pickBookMove(fen)
    if (bookMove) {
      const legalUcis = new Set(legalMoves.map(moveToUci))
      if (legalUcis.has(bookMove.uci)) {
        const quickEval = evaluateBoard(board, 0)
        const converted = scoreToWhiteCpAndMate(quickEval, board.turn)
        return {
          bestMoveUci: bookMove.uci,
          lines: [
            {
              multipv: 1,
              scoreCp: converted.scoreCp,
              pvUci: [bookMove.uci],
              pvSan: [bookMove.san],
              depth: 0,
              nodes: 1,
            },
          ],
          depth: 0,
          nodes: 1,
          fromBook: true,
        }
      }
    }
  }

  const multiPv = Math.min(options.multiPv ?? 1, legalMoves.length)
  const ctx = new SearchContext(board, options.timeLimitMs, options.aggression ?? 0)

  let completedDepth = 0
  let rootResults: { move: number; score: number; pv: string[] }[] = legalMoves.map((m) => ({
    move: m,
    score: 0,
    pv: [moveToUci(m)],
  }))

  for (let depth = 1; depth <= options.maxDepth; depth++) {
    const iterResults: { move: number; score: number; pv: string[] }[] = []
    let iterAborted = false

    // Order root moves from previous iteration
    const orderedRoot = rootResults.map((r) => r.move)

    for (let i = 0; i < orderedRoot.length; i++) {
      const m = orderedRoot[i]
      board.makeMove(m)

      let score: number
      if (multiPv === 1 && i > 0) {
        const bestSoFar = iterResults[0].score
        score = -ctx.negamax(depth - 1, -bestSoFar - 1, -bestSoFar, 1, true)
        if (!ctx.aborted && score > bestSoFar) {
          score = -ctx.negamax(depth - 1, -INF, -bestSoFar, 1, true)
        }
      } else {
        // Full window for Multi-PV so top K lines all get exact scores
        const cutoff =
          iterResults.length >= multiPv ? iterResults[multiPv - 1].score - 1 : -INF
        score = -ctx.negamax(depth - 1, -INF, -cutoff, 1, true)
      }

      board.unmakeMove(m)

      if (ctx.aborted) {
        iterAborted = true
        break
      }

      const pv = ctx.extractPv(m, 8)
      iterResults.push({ move: m, score, pv: pv.length ? pv : [moveToUci(m)] })
      iterResults.sort((a, b) => b.score - a.score)
    }

    if (!iterAborted) {
      rootResults = iterResults
      completedDepth = depth
      // Stop early if forced mate found at top line and multiPv === 1
      if (multiPv === 1 && Math.abs(rootResults[0].score) >= MATE_THRESHOLD) {
        break
      }
    } else {
      // If depth 1 was aborted (extremely rare), salvage partial results
      if (completedDepth === 0 && iterResults.length > 0) {
        rootResults = iterResults
        completedDepth = 1
      }
      break
    }

    if (performance.now() >= ctx.deadline) break
  }

  // Personality move selection (humanization for lower-Elo bots)
  let chosenMove = rootResults[0].move
  if (options.personality && options.personality !== 'ironmaster' && options.personality !== 'local2p') {
    const bot = BOT_PERSONALITIES[options.personality]
    let blunderChance = bot.blunderChance
    let noiseCp = bot.noiseCp

    // Adaptive flow tweaks bot accuracy smoothly to keep games dramatic
    if (options.personality === 'adaptive' && options.playerEvalCp !== undefined) {
      // If player is losing badly, soften slightly; if player is crushing, sharpen up!
      if (options.playerEvalCp < -250) {
        blunderChance = 0.18
        noiseCp = 120
      } else if (options.playerEvalCp > 250) {
        blunderChance = 0
        noiseCp = 5
      }
    }

    if (rootResults.length > 1) {
      if (Math.random() < blunderChance) {
        // Pick a plausible human inaccuracy (2nd to 5th move)
        const poolSize = Math.min(rootResults.length, 5)
        const pickIdx = 1 + Math.floor(Math.random() * (poolSize - 1))
        chosenMove = rootResults[pickIdx].move
      } else if (noiseCp > 0) {
        // Add small gaussian-like score jitter
        let bestNoisy = -INF
        for (const r of rootResults.slice(0, 6)) {
          const jitter = (Math.random() - 0.5) * 2 * noiseCp
          if (r.score + jitter > bestNoisy) {
            bestNoisy = r.score + jitter
            chosenMove = r.move
          }
        }
      }
    }
  }

  const lines: EngineLine[] = rootResults.slice(0, multiPv).map((r, idx) => {
    const converted = scoreToWhiteCpAndMate(r.score, board.turn)
    return {
      multipv: idx + 1,
      scoreCp: converted.scoreCp,
      mateIn: converted.mateIn,
      pvUci: r.pv,
      pvSan: uciLineToSan(fen, r.pv),
      depth: completedDepth,
      nodes: ctx.nodes,
    }
  })

  return {
    bestMoveUci: moveToUci(chosenMove),
    lines,
    depth: completedDepth,
    nodes: ctx.nodes,
  }
}
