import { Chess } from 'chess.js'
import type { OpeningBranch } from '../types/chess.ts'

interface RawOpeningSpec {
  id: string
  eco: string
  name: string
  variation?: string
  movesSan: string[]
  character: OpeningBranch['character']
  winStats: { white: number; draw: number; black: number }
  summary: string
  whitePlan: string
  blackPlan: string
  keyIdea: string
  trapWarning?: string
  children?: RawOpeningSpec[]
}

const RAW_OPENING_ATLAS: RawOpeningSpec[] = [
  {
    id: 'italian',
    eco: 'C50',
    name: 'Italian Game',
    movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
    character: 'Classical Positional',
    winStats: { white: 39, draw: 32, black: 29 },
    summary:
      'One of chess’s oldest and noblest battlegrounds. White aims the light-squared Bishop directly at Black’s vulnerable f7 square while preparing rapid castling.',
    whitePlan: 'Build a classical pawn center with c3 and d4, or play calmly with d3, O-O, and a knight maneuver Nbd2-f1-g3.',
    blackPlan: 'Develop smoothly with Bc5 or Nf6, castle quickly, and contest the d4 break with counterplay on e4.',
    keyIdea: 'Harmonious development and laser pressure along the a2–g8 diagonal.',
    trapWarning: 'Watch out for the Fried Liver Attack (4. Ng5) if Black plays 3... Nf6 without knowing 4... d5!',
    children: [
      {
        id: 'italian-giuoco',
        eco: 'C54',
        name: 'Italian Game',
        variation: 'Giuoco Piano (c3 & d4)',
        movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4+'],
        character: 'Sharp Tactical',
        winStats: { white: 41, draw: 31, black: 28 },
        summary: 'White immediately blasts open the center, seizing a massive pawn duo in exchange for active Black piece play.',
        whitePlan: 'Maintain central momentum with Bd2 or Nc3 and target Black’s king before it castles.',
        blackPlan: 'Counterstrike White’s e4 pawn with Nxe4 and strike back with d5.',
        keyIdea: 'Seize space and open diagonals while Black’s King lingers on e8.',
      },
      {
        id: 'italian-two-knights',
        eco: 'C55',
        name: 'Italian Game',
        variation: 'Two Knights Defense',
        movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bc5', 'O-O', 'd6'],
        character: 'Classical Positional',
        winStats: { white: 38, draw: 35, black: 27 },
        summary: 'A rich modern Grandmaster struggle full of subtle knight maneuvers and kingside attacking ideas.',
        whitePlan: 'Play c3, Re1, Bb3, and eventually prepare d4 or a kingside assault via Ng3.',
        blackPlan: 'Secure the bishop with a6/Ba7 and prepare the thematic ...d5 break or ...Na5.',
        keyIdea: 'Patience and prophylactic pawn play before opening the center.',
      },
    ],
  },
  {
    id: 'ruy-lopez',
    eco: 'C65',
    name: 'Ruy Lopez (Spanish Game)',
    movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7'],
    character: 'Classical Positional',
    winStats: { white: 40, draw: 36, black: 24 },
    summary:
      'The ultimate strategic crucible played in virtually every World Championship match since 1886. White exerts enduring pressure against the defender of e5.',
    whitePlan: 'Support e4 with Re1, build c3 + d4, and slowly squeeze Black’s queenside and kingside.',
    blackPlan: 'Expand on the queenside with b5 and Na5, solidify e5 with d6, and counterattack in the center.',
    keyIdea: 'Long-term structural pressure rather than immediate knockout tactics.',
    trapWarning: 'Beware the Noah’s Ark Trap — don’t let your precious Spanish Bishop get trapped on b3 by ...c5 and ...c4!',
    children: [
      {
        id: 'ruy-berlin',
        eco: 'C65',
        name: 'Ruy Lopez',
        variation: 'Berlin Defense',
        movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6', 'Bxc6', 'dxc6', 'dxe5', 'Nf5', 'Qxd8+', 'Kxd8'],
        character: 'Solid System',
        winStats: { white: 32, draw: 48, black: 20 },
        summary: 'Vladimir Kramnik’s famous World Championship wall — trades Queens early to test pure endgame mastery.',
        whitePlan: 'Mobilize the 4-vs-3 kingside pawn majority to create a passed pawn.',
        blackPlan: 'Activate the powerful Bishop pair and centralize the King on e8/d7.',
        keyIdea: 'King safety becomes king activity the instant Queens leave the board.',
      },
    ],
  },
  {
    id: 'sicilian',
    eco: 'B20',
    name: 'Sicilian Defense',
    movesSan: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3'],
    character: 'Sharp Tactical',
    winStats: { white: 38, draw: 29, black: 33 },
    summary:
      'Black refuses symmetry on move one! By trading a flank c-pawn for White’s central d-pawn, Black creates an imbalanced, combative fight for the win.',
    whitePlan: 'Leverage superior development and central space to launch a ferocious kingside pawn storm.',
    blackPlan: 'Use the half-open c-file, queenside majority, and ...d5 break to seize the initiative.',
    keyIdea: 'Asymmetry guarantees fighting chess where every tempo counts.',
    children: [
      {
        id: 'sicilian-najdorf',
        eco: 'B90',
        name: 'Sicilian Defense',
        variation: 'Najdorf Variation',
        movesSan: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6'],
        character: 'Sharp Tactical',
        winStats: { white: 39, draw: 30, black: 31 },
        summary: 'The Cadillac of chess openings — favored by Fischer, Kasparov, and MVL. 5...a6 controls b5 and prepares queenside expansion.',
        whitePlan: 'Castle queenside (f3, Qd2, O-O-O) and storm Black’s king with g4–g5.',
        blackPlan: 'Counterattack on the queenside with b5, Nbd7, Rc8, and sacrifice the exchange on c3 if needed!',
        keyIdea: 'Dynamic piece activity compensates for the backward d6 pawn.',
      },
      {
        id: 'sicilian-dragon',
        eco: 'B70',
        name: 'Sicilian Defense',
        variation: 'Dragon Variation',
        movesSan: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6'],
        character: 'Sharp Tactical',
        winStats: { white: 42, draw: 25, black: 33 },
        summary: 'Pure adrenaline: Black fianchettoes the dark-squared dragon bishop on g7 while both sides race to checkmate opposite-side castled kings.',
        whitePlan: 'Trade off the g7 bishop via Bh6, push h4-h5, and rip open the h-file.',
        blackPlan: 'Blast open the queenside using Rc8, Ne5-c4, and the fearsome g7 diagonal.',
        keyIdea: 'In opposite-side castling races, speed matters more than pawns.',
      },
    ],
  },
  {
    id: 'queens-gambit',
    eco: 'D37',
    name: "Queen's Gambit Declined",
    movesSan: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3'],
    character: 'Classical Positional',
    winStats: { white: 40, draw: 37, black: 23 },
    summary:
      'The pillar of classical 1.d4 strategy. White offers the c4 flank pawn to deflect Black’s d5 center and claim enduring central influence.',
    whitePlan: 'Develop cleanly, castle, and execute either a queenside minority attack (b4-b5) or central e4 break.',
    blackPlan: 'Free the light-squared c8 bishop with ...c5 or ...b6/...Bb7 while maintaining rock-solid central control.',
    keyIdea: 'Pawn structure dictates every piece maneuver in the middlegame.',
    trapWarning: 'The Elephant Trap: after 4. Bg5 Nbd7 5. cxd5 exd5 6. Nxd5?? Nxd5! 7. Bxd8 Bb4+ wins White’s Queen back with an extra piece!',
  },
  {
    id: 'london',
    eco: 'D02',
    name: 'London System',
    movesSan: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'c5', 'c3', 'Nc6', 'Nd2', 'e6', 'Ngf3'],
    character: 'Solid System',
    winStats: { white: 38, draw: 34, black: 28 },
    summary:
      'A sleek, resilient pyramid structure that avoids heavy opening memorization while unleashing venomous kingside attacks via Ne5 and Bd3.',
    whitePlan: 'Plant a monster Knight on e5, support it with f4, and build a direct kingside attack.',
    blackPlan: 'Challenge the dark-squared bishop with ...Bd6 or target b2 quickly with ...Qb6.',
    keyIdea: 'Consistent, reliable piece harmony that scales from club play to super-GM events.',
  },
  {
    id: 'kings-indian',
    eco: 'E60',
    name: "King's Indian Defense",
    movesSan: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5'],
    character: 'Hypermodern',
    winStats: { white: 40, draw: 28, black: 32 },
    summary:
      'Kasparov and Fischer’s beloved hypermodern weapon! Black willingly invites White to build a giant pawn center — only to unleash a volcanic kingside storm with ...f5.',
    whitePlan: 'Lock the center with d5 and crash through on the queenside with b4 and c5.',
    blackPlan: 'Reroute the f6 knight and throw f5-f4, g5-g4 straight at White’s castled King!',
    keyIdea: 'Control the center from afar first, then counterattack on the wing where your pawns point.',
  },
  {
    id: 'french',
    eco: 'C00',
    name: 'French Defense',
    movesSan: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'e5', 'Nfd7', 'f4', 'c5'],
    character: 'Classical Positional',
    winStats: { white: 39, draw: 32, black: 29 },
    summary:
      'A clash of rival pawn chains. White grabs kingside space with e5 while Black relentlessly undermines the base of White’s chain on d4.',
    whitePlan: 'Defend d4 solidly and prepare a lethal kingside f5 pawn break.',
    blackPlan: 'Pile pressure onto d4 with ...c5, ...Nc6, and ...Qb6, then undermine e5 with ...f6.',
    keyIdea: 'Attack the base of the opponent’s pawn chain!',
  },
  {
    id: 'caro-kann',
    eco: 'B12',
    name: 'Caro-Kann Defense',
    movesSan: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6'],
    character: 'Solid System',
    winStats: { white: 37, draw: 36, black: 27 },
    summary:
      'Combines the structural toughness of the French with total freedom for Black’s light-squared bishop — a favorite of Karpov and Firouzja.',
    whitePlan: 'Gain kingside space with h4-h5 to harass the g6 bishop and dominate central squares.',
    blackPlan: 'Consolidate with ...Nd7, ...e6, ...Ngf6, and aim for a superior pawn structure in the endgame.',
    keyIdea: 'Develop the light-squared bishop BEFORE locking it behind ...e6.',
  },
  {
    id: 'vienna-gambit',
    eco: 'C29',
    name: 'Vienna Gambit',
    movesSan: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4'],
    character: 'Gambit',
    winStats: { white: 44, draw: 24, black: 32 },
    summary:
      'A modern, razor-sharp refinement of the King’s Gambit! White blasts open the f-file with rapid development and lethal tactical traps.',
    whitePlan: 'Seize open f-file pressure, develop Nf3 and d3, and overwhelm Black’s center.',
    blackPlan: 'Always meet 3. f4 with the counter-punch 3... d5! Never greedily accept 3... exf4 without preparation.',
    keyIdea: 'Strike early on the f-file before Black’s King can castle to safety.',
    trapWarning: 'If Black mistakenly plays 3... exf4?, White unleashes 4. e5! driving the f6 knight all the way back to g8!',
  },
]

function hydrateOpening(raw: RawOpeningSpec): OpeningBranch {
  const chess = new Chess()
  const movesUci: string[] = []
  for (const san of raw.movesSan) {
    const m = chess.move(san)
    if (!m) {
      throw new Error(`Invalid opening move ${san} in ${raw.id}`)
    }
    movesUci.push(`${m.from}${m.to}${m.promotion ?? ''}`)
  }
  return {
    id: raw.id,
    eco: raw.eco,
    name: raw.name,
    variation: raw.variation,
    movesSan: raw.movesSan,
    movesUci,
    fen: chess.fen(),
    character: raw.character,
    winStats: raw.winStats,
    summary: raw.summary,
    whitePlan: raw.whitePlan,
    blackPlan: raw.blackPlan,
    keyIdea: raw.keyIdea,
    trapWarning: raw.trapWarning,
    children: raw.children?.map(hydrateOpening),
  }
}

export const OPENING_ATLAS: OpeningBranch[] = RAW_OPENING_ATLAS.map(hydrateOpening)
