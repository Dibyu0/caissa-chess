import type { Color, PieceSymbol, Square } from 'chess.js'

export type AppMode = 'play' | 'dojo' | 'atlas' | 'review'

export type BoardThemeId = 'walnut' | 'marble' | 'cedar' | 'obsidian'
export type PieceSetId = 'sculpted' | 'bauhaus' | 'classic'
export type UiTheme = 'studio' | 'atelier'

export type BotPersonalityId =
  | 'apprentice'
  | 'tactician'
  | 'architect'
  | 'ironmaster'
  | 'adaptive'
  | 'local2p'

export type TimeControlId = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'unlimited'

export type MoveClassification =
  | 'book'
  | 'brilliant'
  | 'great'
  | 'best'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'

export interface VisionLenses {
  controlField: boolean
  tacticalRays: boolean
  xrayPins: boolean
  weaknesses: boolean
  hoverPreview: boolean
  blunderGuard: boolean
}

export interface BotPersonality {
  id: BotPersonalityId
  name: string
  epithet: string
  elo: number
  description: string
  styleTag: string
  depth: number
  moveTimeMs: number
  blunderChance: number
  noiseCp: number
  aggression: number
}

export interface TimeControl {
  id: TimeControlId
  label: string
  category: string
  initialSeconds: number
  incrementSeconds: number
}

export interface EngineLine {
  multipv: number
  scoreCp: number // Always from White's perspective
  mateIn?: number // Positive = White mates in N, Negative = Black mates in N
  pvUci: string[]
  pvSan: string[]
  depth: number
  nodes?: number
}

export interface MoveRecord {
  ply: number // 1-based half-move index
  moveNumber: number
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
  evalBefore: number // White perspective centipawns
  evalAfter: number
  mateBefore?: number
  mateAfter?: number
  bestMoveUci?: string
  bestMoveSan?: string
  bestLineUci?: string[]
  bestLineSan?: string[]
  cpLoss: number
  classification: MoveClassification
  coachHeadline: string
  coachExplanation: string
  motifs: string[]
  openingName?: string
  openingEco?: string
}

export interface SquareControlInfo {
  square: Square
  whiteAttackers: number
  blackAttackers: number
  whiteMinAttackerVal: number
  blackMinAttackerVal: number
  balance: number // >0 White dominates, <0 Black dominates
  contested: boolean
}

export interface HangingPiece {
  square: Square
  color: Color
  piece: PieceSymbol
  severity: 'undefended' | 'losing-trade'
  attackedBy: Square[]
}

export interface PinOrSkewer {
  type: 'absolute-pin' | 'relative-pin' | 'skewer'
  attackerSq: Square
  middleSq: Square
  behindSq: Square
  attackerColor: Color
  raySquares: Square[]
  description: string
}

export interface ForkMotif {
  attackerSq: Square
  attackerColor: Color
  attackerPiece: PieceSymbol
  targets: Square[]
  description: string
}

export interface WeaknessHighlight {
  square: Square
  color: Color
  kind: 'outpost' | 'passed-pawn' | 'isolated-pawn' | 'doubled-pawn' | 'king-exposure' | 'open-file'
  label: string
}

export interface TacticalArrow {
  from: Square
  to: Square
  kind: 'threat' | 'fork' | 'pin' | 'defense' | 'best' | 'hint' | 'user'
  color?: string
  label?: string
}

export interface PositionalRadar {
  white: {
    material: number
    space: number
    activity: number
    kingSafety: number
    structure: number
  }
  black: {
    material: number
    space: number
    activity: number
    kingSafety: number
    structure: number
  }
}

export interface SpatialAnalysis {
  squares: Record<Square, SquareControlInfo>
  hangingPieces: HangingPiece[]
  pinsAndSkewers: PinOrSkewer[]
  forks: ForkMotif[]
  weaknesses: WeaknessHighlight[]
  tacticalArrows: TacticalArrow[]
  radar: PositionalRadar
  materialBalance: number // White - Black in pawns
  capturedByWhite: PieceSymbol[]
  capturedByBlack: PieceSymbol[]
  inCheck: boolean
  activeMotifTags: string[]
}

export interface CustomArrow {
  from: Square
  to: Square
  color: 'amber' | 'emerald' | 'crimson' | 'cobalt'
}

export interface PuzzleItem {
  id: string
  title: string
  theme:
    | 'Fork & Double Attack'
    | 'Pin & Skewer'
    | 'Back-Rank & Mate'
    | 'Discovered Attack'
    | 'Sacrifice & Brilliancy'
    | 'Endgame Mastery'
  difficulty: 'Foundations' | 'Club' | 'Master'
  rating: number
  fen: string
  solutionUci: string[] // Alternating player move, opponent response, player move...
  playerColor: Color
  socraticHints: [string, string, string]
  conceptExplanation: string
  focusLens: keyof VisionLenses
}

export interface LessonStep {
  instruction: string
  explanation: string
  fen: string
  highlightSquares?: Square[]
  arrows?: TacticalArrow[]
  expectedMovesUci?: string[] // If present, user must play one of these moves to continue
  autoLens?: Partial<VisionLenses>
  successFeedback?: string
}

export interface LessonItem {
  id: string
  title: string
  subtitle: string
  category: string
  durationMin: number
  steps: LessonStep[]
}

export interface OpeningBranch {
  id: string
  eco: string
  name: string
  variation?: string
  movesSan: string[]
  movesUci: string[]
  fen: string
  character: 'Sharp Tactical' | 'Classical Positional' | 'Hypermodern' | 'Gambit' | 'Solid System'
  winStats: { white: number; draw: number; black: number }
  summary: string
  whitePlan: string
  blackPlan: string
  keyIdea: string
  trapWarning?: string
  children?: OpeningBranch[]
}

export interface ImmortalGame {
  id: string
  title: string
  players: string
  event: string
  year: number
  result: string
  opening: string
  tagline: string
  pgn: string
  keyMoments: Record<number, string> // ply -> annotation
}

export interface GameReviewReport {
  whiteAccuracy: number
  blackAccuracy: number
  whiteEstElo: number
  blackEstElo: number
  whiteCounts: Record<MoveClassification, number>
  blackCounts: Record<MoveClassification, number>
  turningPoints: {
    ply: number
    san: string
    color: Color
    classification: MoveClassification
    headline: string
    evalSwing: number
  }[]
  summaryNarrative: string
}

export interface PlayerProfile {
  dojoRating: number
  puzzlesSolved: string[]
  lessonsCompleted: string[]
  openingsDrilled: string[]
  gamesPlayed: number
  gamesWon: number
  streak: number
  bestStreak: number
  soundEnabled: boolean
  boardTheme: BoardThemeId
  pieceSet: PieceSetId
  uiTheme: UiTheme
}
