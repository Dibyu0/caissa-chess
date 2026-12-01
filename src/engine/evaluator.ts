import {
  BISHOP,
  EMPTY,
  FastBoard,
  KING,
  PAWN,
  ROOK,
  WHITE,
} from './fastBoard.ts'

// Tapered PeSTO-inspired material values [0, P, N, B, R, Q, K]
const MG_VALUE = [0, 82, 337, 365, 477, 1025, 0]
const EG_VALUE = [0, 94, 281, 297, 512, 936, 0]
const PHASE_WEIGHT = [0, 0, 1, 1, 2, 4, 0]

// Piece-Square Tables from White's perspective (index 0 = a8 ... index 63 = h1)
const MG_PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  98, 134, 61, 95, 68, 126, 34, -11,
  -6, 7, 26, 31, 65, 56, 25, -20,
  -14, 13, 6, 21, 23, 12, 17, -23,
  -27, -2, -5, 12, 17, 6, 10, -25,
  -26, -4, -4, -10, 3, 3, 33, -12,
  -35, -1, -20, -23, -15, 24, 38, -22,
  0, 0, 0, 0, 0, 0, 0, 0,
]

const EG_PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  178, 173, 158, 134, 147, 132, 165, 187,
  94, 100, 85, 67, 56, 53, 82, 84,
  32, 24, 13, 5, -2, 4, 17, 17,
  13, 9, -3, -7, -7, -8, 3, -1,
  4, 7, -6, 1, 0, -5, -1, -8,
  13, 8, 8, 10, 13, 0, 2, -7,
  0, 0, 0, 0, 0, 0, 0, 0,
]

const MG_KNIGHT_PST = [
  -167, -89, -34, -49, 61, -97, -15, -107,
  -73, -41, 72, 36, 23, 62, 7, -17,
  -47, 60, 37, 65, 84, 129, 73, 44,
  -9, 17, 19, 53, 37, 69, 18, 22,
  -13, 4, 16, 13, 28, 19, 21, -8,
  -23, -9, 12, 10, 19, 17, 25, -16,
  -29, -53, -12, -3, -1, 18, -14, -19,
  -105, -21, -58, -33, -17, -28, -19, -23,
]

const EG_KNIGHT_PST = [
  -58, -38, -13, -28, -31, -27, -63, -99,
  -25, -8, -25, -2, -9, -25, -24, -52,
  -24, -20, 10, 9, -1, -9, -19, -41,
  -17, 3, 22, 22, 22, 11, 8, -18,
  -18, -6, 16, 25, 16, 17, 4, -18,
  -23, -3, -1, 15, 10, -3, -20, -22,
  -42, -20, -10, -5, -2, -20, -23, -44,
  -29, -51, -23, -15, -22, -18, -50, -64,
]

const MG_BISHOP_PST = [
  -29, 4, -82, -37, -25, -42, 7, -8,
  -26, 16, -18, -13, 30, 59, 18, -47,
  -16, 37, 43, 40, 35, 50, 37, -2,
  -4, 5, 19, 50, 37, 37, 7, -2,
  -6, 13, 13, 26, 34, 12, 10, 4,
  0, 15, 15, 15, 14, 27, 18, 10,
  4, 15, 16, 0, 7, 21, 33, 1,
  -33, -3, -14, -21, -13, -12, -39, -21,
]

const EG_BISHOP_PST = [
  -14, -21, -11, -8, -7, -9, -17, -24,
  -8, -4, 7, -12, -3, -13, -4, -14,
  2, -8, 0, -1, -2, 6, 0, 4,
  -3, 9, 12, 9, 14, 10, 3, 2,
  -6, 3, 13, 19, 7, 10, -3, -9,
  -12, -3, 8, 10, 13, 3, -7, -15,
  -14, -18, -7, -1, 4, -9, -15, -27,
  -23, -9, -23, -5, -9, -16, -5, -17,
]

const MG_ROOK_PST = [
  32, 42, 32, 51, 63, 9, 31, 43,
  27, 32, 58, 62, 80, 67, 26, 44,
  -5, 19, 26, 36, 17, 45, 61, 16,
  -24, -11, 7, 26, 24, 35, -8, -20,
  -36, -26, -12, -1, 9, -7, 6, -23,
  -45, -25, -16, -17, 3, 0, -5, -33,
  -44, -16, -20, -9, -1, 11, -6, -71,
  -19, -13, 1, 17, 16, 7, -37, -26,
]

const EG_ROOK_PST = [
  13, 10, 18, 15, 12, 12, 8, 5,
  11, 13, 13, 11, -3, 3, 8, 3,
  7, 7, 7, 5, 4, -3, -5, -3,
  4, 3, 13, 1, 2, 1, -1, 2,
  3, 5, 8, 4, -5, -6, -8, -11,
  -4, 0, -5, -1, -7, -12, -8, -16,
  -6, -6, 0, 2, -9, -9, -11, -3,
  -9, 2, 3, -1, -5, -13, 4, -20,
]

const MG_QUEEN_PST = [
  -28, 0, 29, 12, 59, 44, 43, 45,
  -24, -39, -5, 1, -16, 57, 28, 54,
  -13, -17, 7, 8, 29, 56, 47, 57,
  -27, -27, -16, -16, -1, 17, -2, 1,
  -9, -26, -9, -10, -2, -4, 3, -3,
  -14, 2, -11, -2, -5, 2, 14, 5,
  -35, -8, 11, 2, 8, 15, -3, 1,
  -1, -18, -9, 10, -15, -25, -31, -50,
]

const EG_QUEEN_PST = [
  -9, 22, 22, 27, 27, 19, 10, 20,
  -17, 20, 32, 41, 58, 25, 30, 0,
  -20, 6, 9, 49, 47, 35, 19, 9,
  3, 22, 24, 45, 57, 40, 57, 36,
  -18, 28, 19, 47, 31, 34, 39, 23,
  -16, -27, 15, 6, 9, 17, 10, 5,
  -22, -23, -30, -16, -16, -23, -36, -32,
  -33, -28, -22, -43, -5, -32, -20, -41,
]

const MG_KING_PST = [
  -65, 23, 16, -15, -56, -34, 2, 13,
  29, -1, -20, -7, -8, -4, -38, -29,
  -9, 24, 2, -16, -20, 6, 22, -22,
  -17, -20, -12, -27, -30, -25, -14, -36,
  -49, -1, -27, -39, -46, -44, -33, -51,
  -14, -14, -22, -46, -44, -30, -15, -27,
  1, 7, -8, -64, -43, -16, 9, 8,
  -15, 36, 12, -54, 8, -28, 24, 14,
]

const EG_KING_PST = [
  -74, -35, -18, -18, -11, 15, 4, -17,
  -12, 17, 14, 17, 17, 38, 23, 11,
  10, 17, 23, 15, 20, 45, 44, 13,
  -8, 22, 24, 27, 26, 33, 26, 3,
  -18, -4, 21, 24, 27, 23, 9, -11,
  -19, -3, 11, 21, 23, 16, 7, -9,
  -27, -11, 4, 13, 14, 4, -5, -17,
  -53, -34, -21, -11, -28, -14, -24, -43,
]

const MG_TABLES = [
  null,
  MG_PAWN_PST,
  MG_KNIGHT_PST,
  MG_BISHOP_PST,
  MG_ROOK_PST,
  MG_QUEEN_PST,
  MG_KING_PST,
]
const EG_TABLES = [
  null,
  EG_PAWN_PST,
  EG_KNIGHT_PST,
  EG_BISHOP_PST,
  EG_ROOK_PST,
  EG_QUEEN_PST,
  EG_KING_PST,
]

const PASSED_BONUS_BY_ADVANCE = [0, 5, 10, 22, 42, 75, 135, 0]

/**
 * Evaluate board from side-to-move's perspective in centipawns.
 */
export function evaluateBoard(board: FastBoard, aggression = 0): number {
  let mgWhite = 0
  let egWhite = 0
  let mgBlack = 0
  let egBlack = 0
  let phase = 0

  let wBishops = 0
  let bBishops = 0

  // Per-file pawn counts and most advanced rank per file
  const wPawnCount = new Uint8Array(8)
  const bPawnCount = new Uint8Array(8)
  const wPawnMinRank = new Int8Array(8).fill(8) // White moves toward rank 0
  const bPawnMaxRank = new Int8Array(8).fill(-1) // Black moves toward rank 7

  const wRookFiles: number[] = []
  const bRookFiles: number[] = []

  const squares = board.squares

  for (let sq = 0; sq < 64; sq++) {
    const p = squares[sq]
    if (p === EMPTY) continue

    const f = sq & 7
    const r = sq >> 3

    if (p > 0) {
      const absP = p
      phase += PHASE_WEIGHT[absP]
      mgWhite += MG_VALUE[absP] + MG_TABLES[absP]![sq]
      egWhite += EG_VALUE[absP] + EG_TABLES[absP]![sq]

      if (absP === PAWN) {
        wPawnCount[f]++
        if (r < wPawnMinRank[f]) wPawnMinRank[f] = r
      } else if (absP === BISHOP) {
        wBishops++
      } else if (absP === ROOK) {
        wRookFiles.push(f)
      }
    } else {
      const absP = -p
      const mirrorSq = ((7 - r) << 3) | f
      phase += PHASE_WEIGHT[absP]
      mgBlack += MG_VALUE[absP] + MG_TABLES[absP]![mirrorSq]
      egBlack += EG_VALUE[absP] + EG_TABLES[absP]![mirrorSq]

      if (absP === PAWN) {
        bPawnCount[f]++
        if (r > bPawnMaxRank[f]) bPawnMaxRank[f] = r
      } else if (absP === BISHOP) {
        bBishops++
      } else if (absP === ROOK) {
        bRookFiles.push(f)
      }
    }
  }

  // Bishop pair bonus
  if (wBishops >= 2) {
    mgWhite += 30
    egWhite += 48
  }
  if (bBishops >= 2) {
    mgBlack += 30
    egBlack += 48
  }

  // Pawn structure: doubled, isolated, passed
  for (let f = 0; f < 8; f++) {
    if (wPawnCount[f] > 0) {
      if (wPawnCount[f] > 1) {
        mgWhite -= 12 * (wPawnCount[f] - 1)
        egWhite -= 20 * (wPawnCount[f] - 1)
      }
      const leftFriendly = f > 0 && wPawnCount[f - 1] > 0
      const rightFriendly = f < 7 && wPawnCount[f + 1] > 0
      if (!leftFriendly && !rightFriendly) {
        mgWhite -= 14
        egWhite -= 16
      }
      // Check if most advanced white pawn on file f is passed
      const wr = wPawnMinRank[f]
      let blocked = false
      for (let df = -1; df <= 1; df++) {
        const nf = f + df
        if (nf >= 0 && nf < 8 && bPawnCount[nf] > 0 && bPawnMaxRank[nf] < wr) {
          // Wait: black pawn ahead of white pawn means black rank < white rank (since 0 is top)
          blocked = true
          break
        }
      }
      // More precise: check if ANY black pawn is in front of wr on adjacent or same files
      if (!blocked) {
        let enemyAhead = false
        for (let df = -1; df <= 1 && !enemyAhead; df++) {
          const nf = f + df
          if (nf < 0 || nf > 7 || bPawnCount[nf] === 0) continue
          for (let rr = wr - 1; rr >= 1; rr--) {
            if (squares[(rr << 3) | nf] === -PAWN) {
              enemyAhead = true
              break
            }
          }
        }
        if (!enemyAhead) {
          const adv = 7 - wr
          mgWhite += PASSED_BONUS_BY_ADVANCE[adv] >> 1
          egWhite += PASSED_BONUS_BY_ADVANCE[adv]
        }
      }
    }

    if (bPawnCount[f] > 0) {
      if (bPawnCount[f] > 1) {
        mgBlack -= 12 * (bPawnCount[f] - 1)
        egBlack -= 20 * (bPawnCount[f] - 1)
      }
      const leftFriendly = f > 0 && bPawnCount[f - 1] > 0
      const rightFriendly = f < 7 && bPawnCount[f + 1] > 0
      if (!leftFriendly && !rightFriendly) {
        mgBlack -= 14
        egBlack -= 16
      }
      const br = bPawnMaxRank[f]
      let enemyAhead = false
      for (let df = -1; df <= 1 && !enemyAhead; df++) {
        const nf = f + df
        if (nf < 0 || nf > 7 || wPawnCount[nf] === 0) continue
        for (let rr = br + 1; rr <= 6; rr++) {
          if (squares[(rr << 3) | nf] === PAWN) {
            enemyAhead = true
            break
          }
        }
      }
      if (!enemyAhead) {
        const adv = br
        mgBlack += PASSED_BONUS_BY_ADVANCE[adv] >> 1
        egBlack += PASSED_BONUS_BY_ADVANCE[adv]
      }
    }
  }

  // Rooks on open / semi-open files
  for (let i = 0; i < wRookFiles.length; i++) {
    const rf = wRookFiles[i]
    if (wPawnCount[rf] === 0) {
      mgWhite += bPawnCount[rf] === 0 ? 22 : 11
      egWhite += bPawnCount[rf] === 0 ? 12 : 6
    }
  }
  for (let i = 0; i < bRookFiles.length; i++) {
    const rf = bRookFiles[i]
    if (bPawnCount[rf] === 0) {
      mgBlack += wPawnCount[rf] === 0 ? 22 : 11
      egBlack += wPawnCount[rf] === 0 ? 12 : 6
    }
  }

  // Middlegame King pawn shield bonus
  const wkR = board.wKingSq >> 3
  const wkF = board.wKingSq & 7
  if (wkR >= 6) {
    let shield = 0
    for (let df = -1; df <= 1; df++) {
      const nf = wkF + df
      if (nf >= 0 && nf < 8) {
        if (squares[(6 << 3) | nf] === PAWN) shield += 14
        else if (squares[(5 << 3) | nf] === PAWN) shield += 7
      }
    }
    mgWhite += shield
  }
  const bkR = board.bKingSq >> 3
  const bkF = board.bKingSq & 7
  if (bkR <= 1) {
    let shield = 0
    for (let df = -1; df <= 1; df++) {
      const nf = bkF + df
      if (nf >= 0 && nf < 8) {
        if (squares[(1 << 3) | nf] === -PAWN) shield += 14
        else if (squares[(2 << 3) | nf] === -PAWN) shield += 7
      }
    }
    mgBlack += shield
  }

  // Personality aggression tweak (encourages forward presence / king attacks)
  if (aggression > 0) {
    // Reward advancing pieces toward opponent half
    let wForward = 0
    let bForward = 0
    for (let sq = 0; sq < 64; sq++) {
      const p = squares[sq]
      if (p === EMPTY || p === KING || p === -KING) continue
      const r = sq >> 3
      if (p > 0) wForward += 7 - r
      else bForward += r
    }
    mgWhite += Math.round(wForward * aggression * 1.5)
    mgBlack += Math.round(bForward * aggression * 1.5)
  }

  const mgPhase = Math.min(24, phase)
  const egPhase = 24 - mgPhase

  const mgScore = mgWhite - mgBlack
  const egScore = egWhite - egBlack
  const whiteScore = Math.round((mgScore * mgPhase + egScore * egPhase) / 24)

  // Tempo bonus
  const tempo = 12
  return board.turn === WHITE ? whiteScore + tempo : -whiteScore + tempo
}
