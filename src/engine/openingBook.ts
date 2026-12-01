import { Chess } from 'chess.js'

export interface BookMoveOption {
  uci: string
  san: string
  weight: number
}

export interface BookPositionInfo {
  eco: string
  name: string
  description: string
  moves: BookMoveOption[]
}

interface RawOpeningLine {
  eco: string
  name: string
  description: string
  weight: number
  moves: string[]
}

const RAW_OPENING_LINES: RawOpeningLine[] = [
  // Open Games (1.e4 e5)
  {
    eco: 'C50',
    name: 'Italian Game',
    description: 'Classical rapid development targeting f7 and controlling the d5 center square.',
    weight: 10,
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O'],
  },
  {
    eco: 'C54',
    name: 'Italian Game: Giuoco Piano',
    description: 'Deep maneuvering battle building a classical pawn center with c3 and d4.',
    weight: 8,
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4+'],
  },
  {
    eco: 'C55',
    name: 'Two Knights Defense',
    description: 'Black counterattacks e4 immediately, inviting sharp tactical complications.',
    weight: 8,
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bc5', 'O-O', 'd6'],
  },
  {
    eco: 'C57',
    name: 'Two Knights: Fried Liver Tension',
    description: 'Direct tactical assault on f7 met by the principled Polerio counterattack.',
    weight: 5,
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5', 'Bb5+', 'c6'],
  },
  {
    eco: 'C65',
    name: 'Ruy Lopez (Spanish Game)',
    description: 'The ultimate test of classical strategy: persistent pressure on the e5 defender.',
    weight: 10,
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'],
  },
  {
    eco: 'C65',
    name: 'Ruy Lopez: Berlin Defense',
    description: 'Ultra-solid Grandmaster fortress leading to subtle endgame maneuvering.',
    weight: 7,
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6', 'Bxc6', 'dxc6'],
  },
  {
    eco: 'C45',
    name: 'Scotch Game',
    description: 'Immediate central confrontation opening lines for rapid piece play.',
    weight: 7,
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5', 'Be3', 'Qf6', 'c3', 'Nge7'],
  },
  {
    eco: 'C42',
    name: 'Petrov Defense',
    description: 'Symmetrical counterattack prioritizing solid king safety and clear structure.',
    weight: 5,
    moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4', 'd5'],
  },
  {
    eco: 'C25',
    name: 'Vienna Game',
    description: 'Flexible queen-side knight development preparing a sharp f4 kingside strike.',
    weight: 6,
    moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3', 'Be7'],
  },
  {
    eco: 'C30',
    name: "King's Gambit",
    description: 'Romantic sacrifice of the f-pawn to seize the center and blast open the f-file.',
    weight: 4,
    moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'h4', 'g4', 'Ne5'],
  },

  // Sicilian Defense (1.e4 c5)
  {
    eco: 'B90',
    name: 'Sicilian Defense: Najdorf',
    description: 'Chess at its highest tension — asymmetrical counterattack with dynamic imbalance.',
    weight: 10,
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6'],
  },
  {
    eco: 'B70',
    name: 'Sicilian Defense: Dragon',
    description: 'Fianchettoed dark-squared bishop slices across the long diagonal in opposite-side castling battles.',
    weight: 7,
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6'],
  },
  {
    eco: 'B33',
    name: 'Sicilian: Sveshnikov',
    description: 'Bold central grab conceding d5 in exchange for raging piece activity.',
    weight: 6,
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6'],
  },
  {
    eco: 'B23',
    name: 'Sicilian: Closed / Alapin',
    description: 'Positional approach avoiding sharp Open Sicilian theory to build a rock-solid center.',
    weight: 5,
    moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3', 'Nc6'],
  },

  // French, Caro-Kann, Scandinavian
  {
    eco: 'C00',
    name: 'French Defense',
    description: 'Resilient pawn chain inviting White to overextend while Black undermines d4 with c5.',
    weight: 8,
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'e5', 'Nfd7', 'f4', 'c5', 'Nf3', 'Nc6'],
  },
  {
    eco: 'C02',
    name: 'French Defense: Advance',
    description: 'Fixed central pawn chain creating clear wing strategies for both sides.',
    weight: 6,
    moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6'],
  },
  {
    eco: 'B12',
    name: 'Caro-Kann Defense',
    description: 'Harmonious, low-risk defense preserving the light-squared bishop outside the pawn chain.',
    weight: 8,
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6', 'Nf3', 'Nd7'],
  },
  {
    eco: 'B12',
    name: 'Caro-Kann: Advance Variation',
    description: 'White gains space on the kingside while Black develops smoothly on light squares.',
    weight: 6,
    moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6', 'Be2', 'c5'],
  },
  {
    eco: 'B01',
    name: 'Scandinavian Defense',
    description: 'Direct central challenge clearing the d-file on move one.',
    weight: 4,
    moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'Bf5'],
  },

  // Queen's Pawn Openings (1.d4)
  {
    eco: 'D37',
    name: "Queen's Gambit Declined",
    description: 'Timeless classical warfare contesting central outposts and minority attacks.',
    weight: 10,
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'Nbd7'],
  },
  {
    eco: 'D10',
    name: 'Slav Defense',
    description: 'Sturdy support of d5 keeping the c8 bishop free to develop cleanly.',
    weight: 7,
    moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5'],
  },
  {
    eco: 'D02',
    name: 'London System',
    description: 'Reliable pyramidal structure offering effortless development and kingside attacking ideas.',
    weight: 8,
    moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'c5', 'c3', 'Nc6', 'Nd2', 'e6', 'Ngf3', 'Bd6'],
  },
  {
    eco: 'E60',
    name: "King's Indian Defense",
    description: 'Hypermodern counterattack conceding space early to unleash an explosive kingside storm.',
    weight: 9,
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6'],
  },
  {
    eco: 'E20',
    name: 'Nimzo-Indian Defense',
    description: 'Pins the c3 knight to dominate the e4 square and fracture White’s queenside pawns.',
    weight: 8,
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e3', 'O-O', 'Bd3', 'd5', 'Nf3', 'c5'],
  },
  {
    eco: 'D85',
    name: 'Grünfeld Defense',
    description: 'Invites a massive white center only to blast it apart with relentless piece pressure.',
    weight: 6,
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4', 'Nxc3', 'bxc3', 'Bg7'],
  },

  // Flank Openings (1.c4, 1.Nf3)
  {
    eco: 'A20',
    name: 'English Opening',
    description: 'Subtle flank control of d5 aiming for rich positional reversals.',
    weight: 7,
    moves: ['c4', 'e5', 'Nc3', 'Nf6', 'Nf3', 'Nc6', 'g3', 'Bb4', 'Bg2', 'O-O'],
  },
  {
    eco: 'A04',
    name: 'Réti Opening',
    description: 'Hypermodern control of the center from the wings before committing central pawns.',
    weight: 5,
    moves: ['Nf3', 'd5', 'c4', 'd4', 'g3', 'Nc6', 'Bg2', 'e5', 'd3', 'Nf6'],
  },
]

export function normalizeFenKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ')
}

let cachedBook: Map<string, BookPositionInfo> | null = null

export function getOpeningBook(): Map<string, BookPositionInfo> {
  if (cachedBook) return cachedBook
  const map = new Map<string, BookPositionInfo>()

  for (const line of RAW_OPENING_LINES) {
    const chess = new Chess()
    for (let i = 0; i < line.moves.length; i++) {
      const fenKeyBefore = normalizeFenKey(chess.fen())
      const sanMove = line.moves[i]
      const move = chess.move(sanMove)
      if (!move) break

      const uci = `${move.from}${move.to}${move.promotion ?? ''}`
      let entry = map.get(fenKeyBefore)
      if (!entry) {
        entry = {
          eco: i === 0 ? 'A00' : line.eco,
          name: i === 0 ? 'Starting Position' : line.name,
          description: line.description,
          moves: [],
        }
        map.set(fenKeyBefore, entry)
      }
      const existing = entry.moves.find((m) => m.uci === uci)
      if (existing) {
        existing.weight += line.weight
      } else {
        entry.moves.push({ uci, san: move.san, weight: line.weight })
      }

      // Record opening name for resulting position
      const fenKeyAfter = normalizeFenKey(chess.fen())
      const afterEntry = map.get(fenKeyAfter)
      if (!afterEntry) {
        map.set(fenKeyAfter, {
          eco: line.eco,
          name: line.name,
          description: line.description,
          moves: [],
        })
      } else if (i >= 2) {
        // More specific deeper line wins the naming
        afterEntry.eco = line.eco
        afterEntry.name = line.name
        afterEntry.description = line.description
      }
    }
  }

  cachedBook = map
  return map
}

export function lookupOpening(fen: string): BookPositionInfo | null {
  const book = getOpeningBook()
  return book.get(normalizeFenKey(fen)) ?? null
}

export function pickBookMove(fen: string): BookMoveOption | null {
  const info = lookupOpening(fen)
  if (!info || info.moves.length === 0) return null
  const totalWeight = info.moves.reduce((acc, m) => acc + m.weight, 0)
  let r = Math.random() * totalWeight
  for (const m of info.moves) {
    r -= m.weight
    if (r <= 0) return m
  }
  return info.moves[0]
}
