import { Chess } from 'chess.js'
import type { Color, PieceSymbol, Square } from 'chess.js'
import type {
  ForkMotif,
  HangingPiece,
  PinOrSkewer,
  PositionalRadar,
  SpatialAnalysis,
  SquareControlInfo,
  TacticalArrow,
  WeaknessHighlight,
} from '../types/chess.ts'

const FILES = 'abcdefgh'
const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3.15,
  r: 5,
  q: 9,
  k: 100,
}

const STARTING_COUNTS: Record<PieceSymbol, number> = {
  p: 8,
  n: 2,
  b: 2,
  r: 2,
  q: 1,
  k: 1,
}

const KNIGHT_OFFSETS: readonly [number, number][] = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
]

const KING_OFFSETS: readonly [number, number][] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
]

const DIAG_DIRS: readonly [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]

const ORTHO_DIRS: readonly [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

function coordsToSq(r: number, f: number): Square {
  return `${FILES[f]}${8 - r}` as Square
}

function inBounds(r: number, f: number): boolean {
  return r >= 0 && r < 8 && f >= 0 && f < 8
}

interface BoardPiece {
  square: Square
  r: number
  f: number
  type: PieceSymbol
  color: Color
}

function pieceName(p: PieceSymbol): string {
  switch (p) {
    case 'p':
      return 'Pawn'
    case 'n':
      return 'Knight'
    case 'b':
      return 'Bishop'
    case 'r':
      return 'Rook'
    case 'q':
      return 'Queen'
    case 'k':
      return 'King'
  }
}

/**
 * Computes CAÏSSA's real-time Spatial Force Field, Tactical Rays, Pins, Skewers,
 * Forks, Hanging Pieces, Structural Weaknesses, and 5-Axis Positional Radar.
 */
export function computeSpatialAnalysis(fen: string): SpatialAnalysis {
  const chess = new Chess(fen)
  const board = chess.board()

  const grid: (BoardPiece | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null))
  const pieces: BoardPiece[] = []

  const wCounts: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }
  const bCounts: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }

  let wKing: BoardPiece | null = null
  let bKing: BoardPiece | null = null

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = board[r][f]
      if (cell) {
        const bp: BoardPiece = {
          square: cell.square,
          r,
          f,
          type: cell.type,
          color: cell.color,
        }
        grid[r][f] = bp
        pieces.push(bp)
        if (cell.color === 'w') {
          wCounts[cell.type]++
          if (cell.type === 'k') wKing = bp
        } else {
          bCounts[cell.type]++
          if (cell.type === 'k') bKing = bp
        }
      }
    }
  }

  // Track which pieces attack which squares
  const attackedByWhite = new Map<Square, BoardPiece[]>()
  const attackedByBlack = new Map<Square, BoardPiece[]>()
  const pieceAttacks = new Map<Square, Square[]>()

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = coordsToSq(r, f)
      attackedByWhite.set(sq, [])
      attackedByBlack.set(sq, [])
    }
  }

  const recordAttack = (attacker: BoardPiece, targetSq: Square) => {
    const map = attacker.color === 'w' ? attackedByWhite : attackedByBlack
    map.get(targetSq)!.push(attacker)
    const list = pieceAttacks.get(attacker.square) ?? []
    list.push(targetSq)
    pieceAttacks.set(attacker.square, list)
  }

  // Generate exact attack geometry for every piece
  for (const p of pieces) {
    if (p.type === 'p') {
      const dr = p.color === 'w' ? -1 : 1
      for (const df of [-1, 1]) {
        const nr = p.r + dr
        const nf = p.f + df
        if (inBounds(nr, nf)) {
          recordAttack(p, coordsToSq(nr, nf))
        }
      }
    } else if (p.type === 'n') {
      for (const [dr, df] of KNIGHT_OFFSETS) {
        const nr = p.r + dr
        const nf = p.f + df
        if (inBounds(nr, nf)) recordAttack(p, coordsToSq(nr, nf))
      }
    } else if (p.type === 'k') {
      for (const [dr, df] of KING_OFFSETS) {
        const nr = p.r + dr
        const nf = p.f + df
        if (inBounds(nr, nf)) recordAttack(p, coordsToSq(nr, nf))
      }
    } else {
      const dirs =
        p.type === 'b' ? DIAG_DIRS : p.type === 'r' ? ORTHO_DIRS : [...DIAG_DIRS, ...ORTHO_DIRS]
      for (const [dr, df] of dirs) {
        let nr = p.r + dr
        let nf = p.f + df
        while (inBounds(nr, nf)) {
          recordAttack(p, coordsToSq(nr, nf))
          if (grid[nr][nf] !== null) break
          nr += dr
          nf += df
        }
      }
    }
  }

  // Build square control map
  const squares = {} as Record<Square, SquareControlInfo>
  let wSpaceScore = 0
  let bSpaceScore = 0

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = coordsToSq(r, f)
      const wList = attackedByWhite.get(sq)!
      const bList = attackedByBlack.get(sq)!
      const wMin = wList.length ? Math.min(...wList.map((a) => PIECE_VALUES[a.type])) : 999
      const bMin = bList.length ? Math.min(...bList.map((a) => PIECE_VALUES[a.type])) : 999

      const balance = wList.length - bList.length
      const contested = wList.length > 0 && bList.length > 0

      squares[sq] = {
        square: sq,
        whiteAttackers: wList.length,
        blackAttackers: bList.length,
        whiteMinAttackerVal: wMin,
        blackMinAttackerVal: bMin,
        balance,
        contested,
      }

      // Space calculation weights central and enemy-half squares higher
      const isCenter = r >= 2 && r <= 5 && f >= 2 && f <= 5
      const weight = isCenter ? 1.8 : 1
      if (r <= 4 && wList.length > bList.length) wSpaceScore += weight
      if (r >= 3 && bList.length > wList.length) bSpaceScore += weight
    }
  }

  // Hanging pieces detection
  const hangingPieces: HangingPiece[] = []
  for (const p of pieces) {
    if (p.type === 'k') continue
    const enemyAttackers = (p.color === 'w' ? attackedByBlack : attackedByWhite).get(p.square)!
    if (enemyAttackers.length === 0) continue

    const friendlyDefenders = (p.color === 'w' ? attackedByWhite : attackedByBlack).get(p.square)!
    const minEnemyVal = Math.min(...enemyAttackers.map((a) => PIECE_VALUES[a.type]))
    const myVal = PIECE_VALUES[p.type]

    if (friendlyDefenders.length === 0) {
      hangingPieces.push({
        square: p.square,
        color: p.color,
        piece: p.type,
        severity: 'undefended',
        attackedBy: enemyAttackers.map((a) => a.square),
      })
    } else if (minEnemyVal + 0.5 < myVal) {
      hangingPieces.push({
        square: p.square,
        color: p.color,
        piece: p.type,
        severity: 'losing-trade',
        attackedBy: enemyAttackers.map((a) => a.square),
      })
    }
  }

  // Pins & Skewers detection (X-Ray slider rays)
  const pinsAndSkewers: PinOrSkewer[] = []
  for (const p of pieces) {
    if (p.type !== 'b' && p.type !== 'r' && p.type !== 'q') continue
    const dirs =
      p.type === 'b' ? DIAG_DIRS : p.type === 'r' ? ORTHO_DIRS : [...DIAG_DIRS, ...ORTHO_DIRS]

    for (const [dr, df] of dirs) {
      let nr = p.r + dr
      let nf = p.f + df
      const raySquares: Square[] = []
      let firstEnemy: BoardPiece | null = null
      let secondEnemy: BoardPiece | null = null

      while (inBounds(nr, nf)) {
        const sq = coordsToSq(nr, nf)
        raySquares.push(sq)
        const cell = grid[nr][nf]
        if (cell) {
          if (cell.color === p.color) {
            break // Blocked by own piece
          }
          if (!firstEnemy) {
            firstEnemy = cell
          } else {
            secondEnemy = cell
            break
          }
        }
        nr += dr
        nf += df
      }

      if (firstEnemy && secondEnemy) {
        const firstVal = PIECE_VALUES[firstEnemy.type]
        const secondVal = PIECE_VALUES[secondEnemy.type]
        const attackerVal = PIECE_VALUES[p.type]

        if (secondEnemy.type === 'k') {
          pinsAndSkewers.push({
            type: 'absolute-pin',
            attackerSq: p.square,
            middleSq: firstEnemy.square,
            behindSq: secondEnemy.square,
            attackerColor: p.color,
            raySquares,
            description: `${pieceName(p.type)} on ${p.square} pins ${pieceName(firstEnemy.type)} on ${firstEnemy.square} to the King`,
          })
        } else if (secondVal > firstVal && secondVal >= 5 && attackerVal <= secondVal) {
          pinsAndSkewers.push({
            type: 'relative-pin',
            attackerSq: p.square,
            middleSq: firstEnemy.square,
            behindSq: secondEnemy.square,
            attackerColor: p.color,
            raySquares,
            description: `${pieceName(p.type)} on ${p.square} pins ${pieceName(firstEnemy.type)} (${firstEnemy.square}) against ${pieceName(secondEnemy.type)} (${secondEnemy.square})`,
          })
        } else if (firstVal > secondVal && firstVal >= 5 && secondVal >= 3) {
          pinsAndSkewers.push({
            type: 'skewer',
            attackerSq: p.square,
            middleSq: firstEnemy.square,
            behindSq: secondEnemy.square,
            attackerColor: p.color,
            raySquares,
            description: `${pieceName(p.type)} on ${p.square} skewers ${pieceName(firstEnemy.type)} (${firstEnemy.square}) to ${pieceName(secondEnemy.type)} (${secondEnemy.square})`,
          })
        }
      }
    }
  }

  // Fork detection
  const forks: ForkMotif[] = []
  for (const p of pieces) {
    if (p.type === 'k') continue
    const targets = pieceAttacks.get(p.square) ?? []
    const valuableHits: BoardPiece[] = []
    const myVal = PIECE_VALUES[p.type]

    for (const sq of targets) {
      const rr = 8 - parseInt(sq[1], 10)
      const ff = sq.charCodeAt(0) - 97
      const target = grid[rr][ff]
      if (!target || target.color === p.color) continue
      const targetVal = PIECE_VALUES[target.type]
      const targetDefended =
        (target.color === 'w' ? attackedByWhite : attackedByBlack).get(sq)!.length > 0
      if (target.type === 'k' || targetVal > myVal || (!targetDefended && targetVal >= 3)) {
        valuableHits.push(target)
      }
    }

    if (valuableHits.length >= 2) {
      const hitNames = valuableHits.map((t) => `${pieceName(t.type)} (${t.square})`).join(' & ')
      forks.push({
        attackerSq: p.square,
        attackerColor: p.color,
        attackerPiece: p.type,
        targets: valuableHits.map((t) => t.square),
        description: `${pieceName(p.type)} on ${p.square} forks ${hitNames}`,
      })
    }
  }

  // Pawn structure, outposts, and king safety weaknesses
  const weaknesses: WeaknessHighlight[] = []
  const wPawnFiles = Array.from({ length: 8 }, () => [] as BoardPiece[])
  const bPawnFiles = Array.from({ length: 8 }, () => [] as BoardPiece[])
  for (const p of pieces) {
    if (p.type === 'p') {
      if (p.color === 'w') wPawnFiles[p.f].push(p)
      else bPawnFiles[p.f].push(p)
    }
  }

  let wStructPenalties = 0
  let bStructPenalties = 0

  for (let f = 0; f < 8; f++) {
    // White pawns
    if (wPawnFiles[f].length > 1) {
      wStructPenalties += 12 * (wPawnFiles[f].length - 1)
      for (const wp of wPawnFiles[f]) {
        weaknesses.push({
          square: wp.square,
          color: 'w',
          kind: 'doubled-pawn',
          label: 'Doubled Pawn',
        })
      }
    }
    if (wPawnFiles[f].length > 0) {
      const adjLeft = f > 0 && wPawnFiles[f - 1].length > 0
      const adjRight = f < 7 && wPawnFiles[f + 1].length > 0
      if (!adjLeft && !adjRight) {
        wStructPenalties += 10
        for (const wp of wPawnFiles[f]) {
          weaknesses.push({
            square: wp.square,
            color: 'w',
            kind: 'isolated-pawn',
            label: 'Isolated Pawn',
          })
        }
      }
      // Passed pawn check
      for (const wp of wPawnFiles[f]) {
        let blocked = false
        for (let df = -1; df <= 1; df++) {
          const nf = f + df
          if (nf < 0 || nf > 7) continue
          if (bPawnFiles[nf].some((bp) => bp.r < wp.r)) {
            blocked = true
            break
          }
        }
        if (!blocked && wp.r <= 4) {
          weaknesses.push({
            square: wp.square,
            color: 'w',
            kind: 'passed-pawn',
            label: 'Passed Pawn',
          })
        }
      }
    }

    // Black pawns
    if (bPawnFiles[f].length > 1) {
      bStructPenalties += 12 * (bPawnFiles[f].length - 1)
      for (const bp of bPawnFiles[f]) {
        weaknesses.push({
          square: bp.square,
          color: 'b',
          kind: 'doubled-pawn',
          label: 'Doubled Pawn',
        })
      }
    }
    if (bPawnFiles[f].length > 0) {
      const adjLeft = f > 0 && bPawnFiles[f - 1].length > 0
      const adjRight = f < 7 && bPawnFiles[f + 1].length > 0
      if (!adjLeft && !adjRight) {
        bStructPenalties += 10
        for (const bp of bPawnFiles[f]) {
          weaknesses.push({
            square: bp.square,
            color: 'b',
            kind: 'isolated-pawn',
            label: 'Isolated Pawn',
          })
        }
      }
      for (const bp of bPawnFiles[f]) {
        let blocked = false
        for (let df = -1; df <= 1; df++) {
          const nf = f + df
          if (nf < 0 || nf > 7) continue
          if (wPawnFiles[nf].some((wp) => wp.r > bp.r)) {
            blocked = true
            break
          }
        }
        if (!blocked && bp.r >= 3) {
          weaknesses.push({
            square: bp.square,
            color: 'b',
            kind: 'passed-pawn',
            label: 'Passed Pawn',
          })
        }
      }
    }
  }

  // Strong Outposts (Knights/Bishops on ranks 4-6 protected by own pawn and unattackable by enemy pawns)
  for (const p of pieces) {
    if (p.type !== 'n' && p.type !== 'b') continue
    if (p.color === 'w' && p.r >= 2 && p.r <= 4) {
      const supportedByPawn = attackedByWhite.get(p.square)!.some((a) => a.type === 'p')
      const canBeKicked =
        (p.f > 0 && bPawnFiles[p.f - 1].some((bp) => bp.r < p.r)) ||
        (p.f < 7 && bPawnFiles[p.f + 1].some((bp) => bp.r < p.r))
      if (supportedByPawn && !canBeKicked) {
        weaknesses.push({
          square: p.square,
          color: 'w',
          kind: 'outpost',
          label: 'Dominant Outpost',
        })
      }
    } else if (p.color === 'b' && p.r >= 3 && p.r <= 5) {
      const supportedByPawn = attackedByBlack.get(p.square)!.some((a) => a.type === 'p')
      const canBeKicked =
        (p.f > 0 && wPawnFiles[p.f - 1].some((wp) => wp.r > p.r)) ||
        (p.f < 7 && wPawnFiles[p.f + 1].some((wp) => wp.r > p.r))
      if (supportedByPawn && !canBeKicked) {
        weaknesses.push({
          square: p.square,
          color: 'b',
          kind: 'outpost',
          label: 'Dominant Outpost',
        })
      }
    }
  }

  // King safety analysis
  const computeKingSafety = (king: BoardPiece | null, color: Color): number => {
    if (!king) return 50
    let safety = 85
    const enemyMap = color === 'w' ? attackedByBlack : attackedByWhite
    const ownPawnFiles = color === 'w' ? wPawnFiles : bPawnFiles

    // Penalty for open files near king
    let missingShield = 0
    for (let df = -1; df <= 1; df++) {
      const nf = king.f + df
      if (nf < 0 || nf > 7) continue
      if (ownPawnFiles[nf].length === 0) {
        safety -= 12
        missingShield++
      }
    }

    // Enemy attacks around the king ring
    let ringPressure = 0
    for (const [dr, df] of KING_OFFSETS) {
      const nr = king.r + dr
      const nf = king.f + df
      if (!inBounds(nr, nf)) continue
      const sq = coordsToSq(nr, nf)
      ringPressure += enemyMap.get(sq)!.length
    }
    safety -= ringPressure * 7

    // Uncastled king stuck in center after move 10 (approximated by queen presence)
    const queensOnBoard = wCounts.q + bCounts.q > 0
    if (queensOnBoard && (king.f === 3 || king.f === 4)) {
      safety -= 12
    }

    if (queensOnBoard && (safety < 52 || missingShield >= 2)) {
      weaknesses.push({
        square: king.square,
        color,
        kind: 'king-exposure',
        label: 'Exposed King',
      })
    }

    return Math.max(10, Math.min(100, safety))
  }

  const wKingSafety = computeKingSafety(wKing, 'w')
  const bKingSafety = computeKingSafety(bKing, 'b')

  // Build prioritized tactical arrows
  const tacticalArrows: TacticalArrow[] = []
  for (const fork of forks) {
    for (const target of fork.targets) {
      tacticalArrows.push({
        from: fork.attackerSq,
        to: target,
        kind: 'fork',
        label: 'Fork',
      })
    }
  }
  for (const hang of hangingPieces) {
    if (hang.attackedBy.length > 0) {
      tacticalArrows.push({
        from: hang.attackedBy[0],
        to: hang.square,
        kind: 'threat',
        label: hang.severity === 'undefended' ? 'Hanging' : 'Threat',
      })
    }
  }

  // Material & captured pieces
  const wMat = wCounts.p + wCounts.n * 3 + wCounts.b * 3 + wCounts.r * 5 + wCounts.q * 9
  const bMat = bCounts.p + bCounts.n * 3 + bCounts.b * 3 + bCounts.r * 5 + bCounts.q * 9
  const materialBalance = wMat - bMat

  const capturedByWhite: PieceSymbol[] = []
  const capturedByBlack: PieceSymbol[] = []
  for (const sym of ['q', 'r', 'b', 'n', 'p'] as PieceSymbol[]) {
    const missingBlack = Math.max(0, STARTING_COUNTS[sym] - bCounts[sym])
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(sym)
    const missingWhite = Math.max(0, STARTING_COUNTS[sym] - wCounts[sym])
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(sym)
  }

  // Piece activity (average attacked squares per non-pawn, non-king piece)
  let wActivityRaw = 0
  let bActivityRaw = 0
  for (const p of pieces) {
    if (p.type === 'p' || p.type === 'k') continue
    const reach = (pieceAttacks.get(p.square) ?? []).length
    if (p.color === 'w') wActivityRaw += reach
    else bActivityRaw += reach
  }

  const radar: PositionalRadar = {
    white: {
      material: Math.max(10, Math.min(100, Math.round(50 + materialBalance * 6.5))),
      space: Math.max(15, Math.min(100, Math.round(35 + wSpaceScore * 2.4))),
      activity: Math.max(15, Math.min(100, Math.round(20 + wActivityRaw * 1.45))),
      kingSafety: wKingSafety,
      structure: Math.max(20, Math.min(100, 92 - wStructPenalties)),
    },
    black: {
      material: Math.max(10, Math.min(100, Math.round(50 - materialBalance * 6.5))),
      space: Math.max(15, Math.min(100, Math.round(35 + bSpaceScore * 2.4))),
      activity: Math.max(15, Math.min(100, Math.round(20 + bActivityRaw * 1.45))),
      kingSafety: bKingSafety,
      structure: Math.max(20, Math.min(100, 92 - bStructPenalties)),
    },
  }

  // Active motif tags for live HUD chips
  const activeMotifTags: string[] = []
  if (chess.inCheck()) activeMotifTags.push('Check')
  if (forks.length > 0) activeMotifTags.push(`Fork (${forks.length})`)
  if (pinsAndSkewers.some((p) => p.type === 'absolute-pin')) activeMotifTags.push('Absolute Pin')
  if (pinsAndSkewers.some((p) => p.type === 'relative-pin')) activeMotifTags.push('Relative Pin')
  if (pinsAndSkewers.some((p) => p.type === 'skewer')) activeMotifTags.push('Skewer')
  if (hangingPieces.some((h) => h.severity === 'undefended')) {
    activeMotifTags.push('Hanging Piece')
  }
  if (weaknesses.some((w) => w.kind === 'passed-pawn')) activeMotifTags.push('Passed Pawn')
  if (weaknesses.some((w) => w.kind === 'outpost')) activeMotifTags.push('Outpost')

  return {
    squares,
    hangingPieces,
    pinsAndSkewers,
    forks,
    weaknesses,
    tacticalArrows,
    radar,
    materialBalance,
    capturedByWhite,
    capturedByBlack,
    inCheck: chess.inCheck(),
    activeMotifTags,
  }
}
