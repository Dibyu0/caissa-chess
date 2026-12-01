/**
 * Fast 64-square chess board representation for high-speed search inside the Web Worker.
 * Square indexing: 0 = a8 ... 7 = h8, 56 = a1 ... 63 = h1 (standard FEN order).
 * Pieces: 0 = empty, +1..+6 = White P,N,B,R,Q,K; -1..-6 = Black P,N,B,R,Q,K.
 */

export const EMPTY = 0
export const PAWN = 1
export const KNIGHT = 2
export const BISHOP = 3
export const ROOK = 4
export const QUEEN = 5
export const KING = 6

export const WHITE = 1
export const BLACK = -1

// Castling rights bits
export const CASTLE_WK = 1
export const CASTLE_WQ = 2
export const CASTLE_BK = 4
export const CASTLE_BQ = 8

// Move flags
export const FLAG_NONE = 0
export const FLAG_EP = 1
export const FLAG_CASTLE_K = 2
export const FLAG_CASTLE_Q = 4
export const FLAG_DOUBLE_PUSH = 8

// Move bit-packing helpers
// bits 0..5: from (0..63)
// bits 6..11: to (0..63)
// bits 12..14: captured piece abs (0..6)
// bits 15..17: promotion piece abs (0 or 2..5)
// bits 18..21: flags
export function packMove(
  from: number,
  to: number,
  captured = 0,
  promo = 0,
  flags = 0,
): number {
  return (
    (from & 63) |
    ((to & 63) << 6) |
    ((captured & 7) << 12) |
    ((promo & 7) << 15) |
    ((flags & 15) << 18)
  )
}

export function moveFrom(m: number): number {
  return m & 63
}
export function moveTo(m: number): number {
  return (m >> 6) & 63
}
export function moveCaptured(m: number): number {
  return (m >> 12) & 7
}
export function movePromo(m: number): number {
  return (m >> 15) & 7
}
export function moveFlags(m: number): number {
  return (m >> 18) & 15
}

const FILES = 'abcdefgh'
const PROMO_CHARS = ['', '', 'n', 'b', 'r', 'q', '']

export function sqToAlgebraic(sq: number): string {
  const file = sq & 7
  const rank = 8 - (sq >> 3)
  return `${FILES[file]}${rank}`
}

export function algebraicToSq(s: string): number {
  const file = s.charCodeAt(0) - 97
  const rank = 8 - (s.charCodeAt(1) - 48)
  return (rank << 3) | file
}

export function moveToUci(m: number): string {
  const f = sqToAlgebraic(moveFrom(m))
  const t = sqToAlgebraic(moveTo(m))
  const p = movePromo(m)
  return p ? `${f}${t}${PROMO_CHARS[p]}` : `${f}${t}`
}

// Deterministic xorshift32 PRNG for Zobrist keys (split into hi/lo 32-bit unsigned)
function createZobrist() {
  let seed = 0x9e3779b9
  const next = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return seed >>> 0
  }
  // 13 piece indices (0..12 mapped via piece + 6) x 64 squares
  const pieceHi = new Uint32Array(13 * 64)
  const pieceLo = new Uint32Array(13 * 64)
  for (let i = 0; i < 13 * 64; i++) {
    pieceHi[i] = next()
    pieceLo[i] = next()
  }
  const castleHi = new Uint32Array(16)
  const castleLo = new Uint32Array(16)
  for (let i = 0; i < 16; i++) {
    castleHi[i] = next()
    castleLo[i] = next()
  }
  const epHi = new Uint32Array(65)
  const epLo = new Uint32Array(65)
  for (let i = 0; i < 65; i++) {
    epHi[i] = next()
    epLo[i] = next()
  }
  const sideHi = next()
  const sideLo = next()
  return { pieceHi, pieceLo, castleHi, castleLo, epHi, epLo, sideHi, sideLo }
}

export const ZOBRIST = createZobrist()

// Castling mask cleared when rook or king moves from/to these squares
const CASTLE_MASK = new Uint8Array(64)
CASTLE_MASK.fill(15)
CASTLE_MASK[0] = 15 & ~CASTLE_BQ // a8
CASTLE_MASK[4] = 15 & ~(CASTLE_BK | CASTLE_BQ) // e8
CASTLE_MASK[7] = 15 & ~CASTLE_BK // h8
CASTLE_MASK[56] = 15 & ~CASTLE_WQ // a1
CASTLE_MASK[60] = 15 & ~(CASTLE_WK | CASTLE_WQ) // e1
CASTLE_MASK[63] = 15 & ~CASTLE_WK // h1

// Knight jump offsets (dr, df)
const KNIGHT_DIRS: readonly [number, number][] = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
]

const KING_DIRS: readonly [number, number][] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
]

const BISHOP_DIRS: readonly [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]

const ROOK_DIRS: readonly [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

interface UndoEntry {
  castle: number
  epSq: number
  halfmove: number
  hashHi: number
  hashLo: number
  wKingSq: number
  bKingSq: number
}

export class FastBoard {
  squares = new Int8Array(64)
  turn: 1 | -1 = WHITE
  castle = 15
  epSq = -1
  halfmove = 0
  wKingSq = 60
  bKingSq = 4
  hashHi = 0
  hashLo = 0

  private undoStack: UndoEntry[] = []
  private undoTop = 0

  constructor(fen?: string) {
    for (let i = 0; i < 256; i++) {
      this.undoStack.push({
        castle: 0,
        epSq: -1,
        halfmove: 0,
        hashHi: 0,
        hashLo: 0,
        wKingSq: 60,
        bKingSq: 4,
      })
    }
    this.loadFen(fen ?? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
  }

  loadFen(fen: string): void {
    this.squares.fill(0)
    this.undoTop = 0
    const parts = fen.trim().split(/\s+/)
    const rows = parts[0].split('/')
    for (let r = 0; r < 8; r++) {
      let f = 0
      const row = rows[r]
      for (let i = 0; i < row.length; i++) {
        const ch = row[i]
        if (ch >= '1' && ch <= '8') {
          f += ch.charCodeAt(0) - 48
        } else {
          const sq = (r << 3) | f
          const p = charToPiece(ch)
          this.squares[sq] = p
          if (p === KING) this.wKingSq = sq
          else if (p === -KING) this.bKingSq = sq
          f++
        }
      }
    }
    this.turn = parts[1] === 'b' ? BLACK : WHITE
    this.castle = 0
    const cStr = parts[2] ?? '-'
    if (cStr.includes('K')) this.castle |= CASTLE_WK
    if (cStr.includes('Q')) this.castle |= CASTLE_WQ
    if (cStr.includes('k')) this.castle |= CASTLE_BK
    if (cStr.includes('q')) this.castle |= CASTLE_BQ
    this.epSq = parts[3] && parts[3] !== '-' ? algebraicToSq(parts[3]) : -1
    this.halfmove = parts[4] ? parseInt(parts[4], 10) || 0 : 0
    this.recomputeHash()
  }

  recomputeHash(): void {
    let hi = 0
    let lo = 0
    for (let sq = 0; sq < 64; sq++) {
      const p = this.squares[sq]
      if (p !== 0) {
        const idx = (p + 6) * 64 + sq
        hi ^= ZOBRIST.pieceHi[idx]
        lo ^= ZOBRIST.pieceLo[idx]
      }
    }
    hi ^= ZOBRIST.castleHi[this.castle]
    lo ^= ZOBRIST.castleLo[this.castle]
    const epIdx = this.epSq === -1 ? 64 : this.epSq
    hi ^= ZOBRIST.epHi[epIdx]
    lo ^= ZOBRIST.epLo[epIdx]
    if (this.turn === BLACK) {
      hi ^= ZOBRIST.sideHi
      lo ^= ZOBRIST.sideLo
    }
    this.hashHi = hi >>> 0
    this.hashLo = lo >>> 0
  }

  isSquareAttacked(sq: number, bySide: 1 | -1): boolean {
    const r = sq >> 3
    const f = sq & 7

    // Pawn attacks
    // If bySide is WHITE (+1), white pawns attack UP (from r+1 to r)
    const pawnRow = bySide === WHITE ? r + 1 : r - 1
    if (pawnRow >= 0 && pawnRow < 8) {
      const targetPawn = bySide * PAWN
      if (f > 0 && this.squares[(pawnRow << 3) | (f - 1)] === targetPawn) return true
      if (f < 7 && this.squares[(pawnRow << 3) | (f + 1)] === targetPawn) return true
    }

    // Knight attacks
    const targetKnight = bySide * KNIGHT
    for (let i = 0; i < 8; i++) {
      const nr = r + KNIGHT_DIRS[i][0]
      const nf = f + KNIGHT_DIRS[i][1]
      if ((nr & ~7) === 0 && (nf & ~7) === 0) {
        if (this.squares[(nr << 3) | nf] === targetKnight) return true
      }
    }

    // King attacks
    const targetKing = bySide * KING
    const oppKingSq = bySide === WHITE ? this.wKingSq : this.bKingSq
    const kr = oppKingSq >> 3
    const kf = oppKingSq & 7
    if (Math.abs(kr - r) <= 1 && Math.abs(kf - f) <= 1 && oppKingSq !== sq) {
      if (this.squares[oppKingSq] === targetKing) return true
    }

    // Bishop / Queen diagonal attacks
    const targetBishop = bySide * BISHOP
    const targetQueen = bySide * QUEEN
    for (let i = 0; i < 4; i++) {
      const dr = BISHOP_DIRS[i][0]
      const df = BISHOP_DIRS[i][1]
      let nr = r + dr
      let nf = f + df
      while ((nr & ~7) === 0 && (nf & ~7) === 0) {
        const p = this.squares[(nr << 3) | nf]
        if (p !== 0) {
          if (p === targetBishop || p === targetQueen) return true
          break
        }
        nr += dr
        nf += df
      }
    }

    // Rook / Queen orthogonal attacks
    const targetRook = bySide * ROOK
    for (let i = 0; i < 4; i++) {
      const dr = ROOK_DIRS[i][0]
      const df = ROOK_DIRS[i][1]
      let nr = r + dr
      let nf = f + df
      while ((nr & ~7) === 0 && (nf & ~7) === 0) {
        const p = this.squares[(nr << 3) | nf]
        if (p !== 0) {
          if (p === targetRook || p === targetQueen) return true
          break
        }
        nr += dr
        nf += df
      }
    }

    return false
  }

  inCheck(side: 1 | -1 = this.turn): boolean {
    const kSq = side === WHITE ? this.wKingSq : this.bKingSq
    return this.isSquareAttacked(kSq, (side * -1) as 1 | -1)
  }

  makeMove(m: number): boolean {
    const from = moveFrom(m)
    const to = moveTo(m)
    const promo = movePromo(m)
    const flags = moveFlags(m)
    const side = this.turn
    const opp = (side * -1) as 1 | -1

    const undo = this.undoStack[this.undoTop++]
    undo.castle = this.castle
    undo.epSq = this.epSq
    undo.halfmove = this.halfmove
    undo.hashHi = this.hashHi
    undo.hashLo = this.hashLo
    undo.wKingSq = this.wKingSq
    undo.bKingSq = this.bKingSq

    let hi = this.hashHi
    let lo = this.hashLo

    // Remove old castle & ep from hash
    hi ^= ZOBRIST.castleHi[this.castle]
    lo ^= ZOBRIST.castleLo[this.castle]
    const oldEpIdx = this.epSq === -1 ? 64 : this.epSq
    hi ^= ZOBRIST.epHi[oldEpIdx]
    lo ^= ZOBRIST.epLo[oldEpIdx]

    const piece = this.squares[from]
    const capturedPiece = this.squares[to]

    // Remove moving piece from `from`
    const fromIdx = (piece + 6) * 64 + from
    hi ^= ZOBRIST.pieceHi[fromIdx]
    lo ^= ZOBRIST.pieceLo[fromIdx]
    this.squares[from] = EMPTY

    // Remove captured piece on `to`
    if (capturedPiece !== EMPTY) {
      const capIdx = (capturedPiece + 6) * 64 + to
      hi ^= ZOBRIST.pieceHi[capIdx]
      lo ^= ZOBRIST.pieceLo[capIdx]
    }

    // En passant capture removes pawn behind `to`
    if (flags === FLAG_EP) {
      const epCapSq = side === WHITE ? to + 8 : to - 8
      const epPawn = this.squares[epCapSq]
      const epCapIdx = (epPawn + 6) * 64 + epCapSq
      hi ^= ZOBRIST.pieceHi[epCapIdx]
      lo ^= ZOBRIST.pieceLo[epCapIdx]
      this.squares[epCapSq] = EMPTY
    }

    // Place moved or promoted piece on `to`
    const placedPiece = promo ? side * promo : piece
    this.squares[to] = placedPiece
    const toIdx = (placedPiece + 6) * 64 + to
    hi ^= ZOBRIST.pieceHi[toIdx]
    lo ^= ZOBRIST.pieceLo[toIdx]

    // Castling rook shift
    if (flags === FLAG_CASTLE_K) {
      const rFrom = side === WHITE ? 63 : 7
      const rTo = side === WHITE ? 61 : 5
      const rook = this.squares[rFrom]
      hi ^= ZOBRIST.pieceHi[(rook + 6) * 64 + rFrom] ^ ZOBRIST.pieceHi[(rook + 6) * 64 + rTo]
      lo ^= ZOBRIST.pieceLo[(rook + 6) * 64 + rFrom] ^ ZOBRIST.pieceLo[(rook + 6) * 64 + rTo]
      this.squares[rFrom] = EMPTY
      this.squares[rTo] = rook
    } else if (flags === FLAG_CASTLE_Q) {
      const rFrom = side === WHITE ? 56 : 0
      const rTo = side === WHITE ? 59 : 3
      const rook = this.squares[rFrom]
      hi ^= ZOBRIST.pieceHi[(rook + 6) * 64 + rFrom] ^ ZOBRIST.pieceHi[(rook + 6) * 64 + rTo]
      lo ^= ZOBRIST.pieceLo[(rook + 6) * 64 + rFrom] ^ ZOBRIST.pieceLo[(rook + 6) * 64 + rTo]
      this.squares[rFrom] = EMPTY
      this.squares[rTo] = rook
    }

    // Update king sq
    if (piece === KING) this.wKingSq = to
    else if (piece === -KING) this.bKingSq = to

    // Update castling rights
    this.castle &= CASTLE_MASK[from] & CASTLE_MASK[to]

    // Update EP square
    this.epSq = flags === FLAG_DOUBLE_PUSH ? (from + to) >> 1 : -1

    // Halfmove clock
    if (Math.abs(piece) === PAWN || capturedPiece !== EMPTY || flags === FLAG_EP) {
      this.halfmove = 0
    } else {
      this.halfmove++
    }

    // Flip turn
    this.turn = opp

    // Apply new castle, ep, and side to hash
    hi ^= ZOBRIST.castleHi[this.castle] ^ ZOBRIST.epHi[this.epSq === -1 ? 64 : this.epSq] ^ ZOBRIST.sideHi
    lo ^= ZOBRIST.castleLo[this.castle] ^ ZOBRIST.epLo[this.epSq === -1 ? 64 : this.epSq] ^ ZOBRIST.sideLo
    this.hashHi = hi >>> 0
    this.hashLo = lo >>> 0

    // Legality check: our king must not be in check
    const ourKing = side === WHITE ? this.wKingSq : this.bKingSq
    if (this.isSquareAttacked(ourKing, opp)) {
      this.unmakeMove(m)
      return false
    }
    return true
  }

  unmakeMove(m: number): void {
    const from = moveFrom(m)
    const to = moveTo(m)
    const captured = moveCaptured(m)
    const promo = movePromo(m)
    const flags = moveFlags(m)

    const undo = this.undoStack[--this.undoTop]
    this.castle = undo.castle
    this.epSq = undo.epSq
    this.halfmove = undo.halfmove
    this.hashHi = undo.hashHi
    this.hashLo = undo.hashLo
    this.wKingSq = undo.wKingSq
    this.bKingSq = undo.bKingSq

    // Side that MADE this move is opposite of current turn
    const side = (this.turn * -1) as 1 | -1
    this.turn = side

    const movedPiece = promo ? side * PAWN : this.squares[to]
    this.squares[from] = movedPiece

    if (flags === FLAG_EP) {
      this.squares[to] = EMPTY
      const epCapSq = side === WHITE ? to + 8 : to - 8
      this.squares[epCapSq] = -side * PAWN
    } else {
      this.squares[to] = captured ? -side * captured : EMPTY
    }

    if (flags === FLAG_CASTLE_K) {
      const rFrom = side === WHITE ? 63 : 7
      const rTo = side === WHITE ? 61 : 5
      this.squares[rFrom] = this.squares[rTo]
      this.squares[rTo] = EMPTY
    } else if (flags === FLAG_CASTLE_Q) {
      const rFrom = side === WHITE ? 56 : 0
      const rTo = side === WHITE ? 59 : 3
      this.squares[rFrom] = this.squares[rTo]
      this.squares[rTo] = EMPTY
    }
  }

  makeNullMove(): void {
    const undo = this.undoStack[this.undoTop++]
    undo.castle = this.castle
    undo.epSq = this.epSq
    undo.halfmove = this.halfmove
    undo.hashHi = this.hashHi
    undo.hashLo = this.hashLo
    undo.wKingSq = this.wKingSq
    undo.bKingSq = this.bKingSq

    let hi = this.hashHi
    let lo = this.hashLo
    hi ^= ZOBRIST.epHi[this.epSq === -1 ? 64 : this.epSq] ^ ZOBRIST.epHi[64] ^ ZOBRIST.sideHi
    lo ^= ZOBRIST.epLo[this.epSq === -1 ? 64 : this.epSq] ^ ZOBRIST.epLo[64] ^ ZOBRIST.sideLo
    this.epSq = -1
    this.turn = (this.turn * -1) as 1 | -1
    this.hashHi = hi >>> 0
    this.hashLo = lo >>> 0
  }

  unmakeNullMove(): void {
    const undo = this.undoStack[--this.undoTop]
    this.castle = undo.castle
    this.epSq = undo.epSq
    this.halfmove = undo.halfmove
    this.hashHi = undo.hashHi
    this.hashLo = undo.hashLo
    this.wKingSq = undo.wKingSq
    this.bKingSq = undo.bKingSq
    this.turn = (this.turn * -1) as 1 | -1
  }

  generatePseudoMoves(capturesOnly = false): number[] {
    const moves: number[] = []
    const side = this.turn
    const opp = (side * -1) as 1 | -1

    for (let sq = 0; sq < 64; sq++) {
      const p = this.squares[sq]
      if (p === 0 || (p > 0 ? WHITE : BLACK) !== side) continue

      const absP = p > 0 ? p : -p
      const r = sq >> 3
      const f = sq & 7

      if (absP === PAWN) {
        const dir = side === WHITE ? -1 : 1
        const startRank = side === WHITE ? 6 : 1
        const promoRank = side === WHITE ? 0 : 7
        const nextR = r + dir

        // Quiet pushes
        if (!capturesOnly && (nextR & ~7) === 0) {
          const oneStep = (nextR << 3) | f
          if (this.squares[oneStep] === EMPTY) {
            if (nextR === promoRank) {
              moves.push(packMove(sq, oneStep, 0, QUEEN))
              moves.push(packMove(sq, oneStep, 0, ROOK))
              moves.push(packMove(sq, oneStep, 0, BISHOP))
              moves.push(packMove(sq, oneStep, 0, KNIGHT))
            } else {
              moves.push(packMove(sq, oneStep))
              if (r === startRank) {
                const twoStep = ((r + dir * 2) << 3) | f
                if (this.squares[twoStep] === EMPTY) {
                  moves.push(packMove(sq, twoStep, 0, 0, FLAG_DOUBLE_PUSH))
                }
              }
            }
          }
        } else if (capturesOnly && nextR === promoRank) {
          // Include queen promotion pushes in quiescence
          const oneStep = (nextR << 3) | f
          if (this.squares[oneStep] === EMPTY) {
            moves.push(packMove(sq, oneStep, 0, QUEEN))
          }
        }

        // Captures + En Passant
        if ((nextR & ~7) === 0) {
          for (const df of [-1, 1]) {
            const nf = f + df
            if ((nf & ~7) !== 0) continue
            const capSq = (nextR << 3) | nf
            const target = this.squares[capSq]
            if (target !== EMPTY && (target > 0 ? WHITE : BLACK) === opp) {
              const absCap = target > 0 ? target : -target
              if (nextR === promoRank) {
                moves.push(packMove(sq, capSq, absCap, QUEEN))
                moves.push(packMove(sq, capSq, absCap, ROOK))
                moves.push(packMove(sq, capSq, absCap, BISHOP))
                moves.push(packMove(sq, capSq, absCap, KNIGHT))
              } else {
                moves.push(packMove(sq, capSq, absCap))
              }
            } else if (capSq === this.epSq) {
              moves.push(packMove(sq, capSq, PAWN, 0, FLAG_EP))
            }
          }
        }
      } else if (absP === KNIGHT) {
        for (let i = 0; i < 8; i++) {
          const nr = r + KNIGHT_DIRS[i][0]
          const nf = f + KNIGHT_DIRS[i][1]
          if ((nr & ~7) !== 0 || (nf & ~7) !== 0) continue
          const to = (nr << 3) | nf
          const target = this.squares[to]
          if (target === EMPTY) {
            if (!capturesOnly) moves.push(packMove(sq, to))
          } else if ((target > 0 ? WHITE : BLACK) === opp) {
            moves.push(packMove(sq, to, target > 0 ? target : -target))
          }
        }
      } else if (absP === KING) {
        for (let i = 0; i < 8; i++) {
          const nr = r + KING_DIRS[i][0]
          const nf = f + KING_DIRS[i][1]
          if ((nr & ~7) !== 0 || (nf & ~7) !== 0) continue
          const to = (nr << 3) | nf
          const target = this.squares[to]
          if (target === EMPTY) {
            if (!capturesOnly) moves.push(packMove(sq, to))
          } else if ((target > 0 ? WHITE : BLACK) === opp) {
            moves.push(packMove(sq, to, target > 0 ? target : -target))
          }
        }
        // Castling
        if (!capturesOnly) {
          if (side === WHITE && sq === 60) {
            if (
              (this.castle & CASTLE_WK) &&
              this.squares[61] === EMPTY &&
              this.squares[62] === EMPTY &&
              this.squares[63] === ROOK &&
              !this.isSquareAttacked(60, BLACK) &&
              !this.isSquareAttacked(61, BLACK) &&
              !this.isSquareAttacked(62, BLACK)
            ) {
              moves.push(packMove(60, 62, 0, 0, FLAG_CASTLE_K))
            }
            if (
              (this.castle & CASTLE_WQ) &&
              this.squares[59] === EMPTY &&
              this.squares[58] === EMPTY &&
              this.squares[57] === EMPTY &&
              this.squares[56] === ROOK &&
              !this.isSquareAttacked(60, BLACK) &&
              !this.isSquareAttacked(59, BLACK) &&
              !this.isSquareAttacked(58, BLACK)
            ) {
              moves.push(packMove(60, 58, 0, 0, FLAG_CASTLE_Q))
            }
          } else if (side === BLACK && sq === 4) {
            if (
              (this.castle & CASTLE_BK) &&
              this.squares[5] === EMPTY &&
              this.squares[6] === EMPTY &&
              this.squares[7] === -ROOK &&
              !this.isSquareAttacked(4, WHITE) &&
              !this.isSquareAttacked(5, WHITE) &&
              !this.isSquareAttacked(6, WHITE)
            ) {
              moves.push(packMove(4, 6, 0, 0, FLAG_CASTLE_K))
            }
            if (
              (this.castle & CASTLE_BQ) &&
              this.squares[3] === EMPTY &&
              this.squares[2] === EMPTY &&
              this.squares[1] === EMPTY &&
              this.squares[0] === -ROOK &&
              !this.isSquareAttacked(4, WHITE) &&
              !this.isSquareAttacked(3, WHITE) &&
              !this.isSquareAttacked(2, WHITE)
            ) {
              moves.push(packMove(4, 2, 0, 0, FLAG_CASTLE_Q))
            }
          }
        }
      } else {
        // Sliders: Bishop, Rook, Queen
        const dirs =
          absP === BISHOP
            ? BISHOP_DIRS
            : absP === ROOK
              ? ROOK_DIRS
              : [...BISHOP_DIRS, ...ROOK_DIRS]
        for (let i = 0; i < dirs.length; i++) {
          const dr = dirs[i][0]
          const df = dirs[i][1]
          let nr = r + dr
          let nf = f + df
          while ((nr & ~7) === 0 && (nf & ~7) === 0) {
            const to = (nr << 3) | nf
            const target = this.squares[to]
            if (target === EMPTY) {
              if (!capturesOnly) moves.push(packMove(sq, to))
            } else {
              if ((target > 0 ? WHITE : BLACK) === opp) {
                moves.push(packMove(sq, to, target > 0 ? target : -target))
              }
              break
            }
            nr += dr
            nf += df
          }
        }
      }
    }

    return moves
  }

  generateLegalMoves(): number[] {
    const pseudo = this.generatePseudoMoves(false)
    const legal: number[] = []
    for (let i = 0; i < pseudo.length; i++) {
      const m = pseudo[i]
      if (this.makeMove(m)) {
        legal.push(m)
        this.unmakeMove(m)
      }
    }
    return legal
  }
}

function charToPiece(ch: string): number {
  switch (ch) {
    case 'P':
      return PAWN
    case 'N':
      return KNIGHT
    case 'B':
      return BISHOP
    case 'R':
      return ROOK
    case 'Q':
      return QUEEN
    case 'K':
      return KING
    case 'p':
      return -PAWN
    case 'n':
      return -KNIGHT
    case 'b':
      return -BISHOP
    case 'r':
      return -ROOK
    case 'q':
      return -QUEEN
    case 'k':
      return -KING
    default:
      return EMPTY
  }
}
