import type { LessonItem } from '../types/chess.ts'

export const INTERACTIVE_LESSONS: LessonItem[] = [
  {
    id: 'lesson-center-control',
    title: 'Commanding the Center',
    subtitle: 'Why Grandmasters fight for e4, d4, e5, and d5 from move one',
    category: 'Opening Principles',
    durationMin: 3,
    steps: [
      {
        instruction: 'Observe the Control Field over the central four squares.',
        explanation:
          'Pieces placed in the center control up to twice as many squares as pieces on the rim. Notice how the Control Field lens illuminates territory claimed by each army.',
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        highlightSquares: ['d4', 'e4', 'd5', 'e5'],
        autoLens: { controlField: true, tacticalRays: false, xrayPins: false, weaknesses: false },
      },
      {
        instruction: 'Stake your claim: play 1. e4 or 1. d4 to seize central space.',
        explanation:
          'Advancing a central pawn opens diagonals for your Queen and Bishop while clamping down on key opponent squares.',
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        highlightSquares: ['e4', 'd4'],
        arrows: [
          { from: 'e2', to: 'e4', kind: 'hint' },
          { from: 'd2', to: 'd4', kind: 'hint' },
        ],
        expectedMovesUci: ['e2e4', 'd2d4'],
        autoLens: { controlField: true },
        successFeedback:
          'Excellent! Notice how the Control Field immediately shifts amber-gold across d5 and f5 (or c5 and e5), restricting Black’s replies.',
      },
      {
        instruction: 'Develop with purpose: bring your kingside Knight out to attack e5.',
        explanation:
          'After 1. e4 e5, develop your Knight toward the center with Nf3 — simultaneously developing a piece, attacking Black’s e5 pawn, and preparing kingside castling.',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2',
        highlightSquares: ['f3', 'e5'],
        arrows: [{ from: 'g1', to: 'f3', kind: 'hint' }],
        expectedMovesUci: ['g1f3'],
        autoLens: { controlField: true, tacticalRays: true },
        successFeedback:
          'Textbook! Nf3 develops with tempo — Black must now spend a move defending e5 instead of seizing the initiative.',
      },
      {
        instruction: 'Complete harmony: Castle kingside (O-O) to protect your King and activate the Rook.',
        explanation:
          'Once your kingside minor pieces are out, castling achieves two vital goals in a single move: tucking the King behind three pawns and swinging the Rook toward the center.',
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
        highlightSquares: ['g1', 'f1'],
        arrows: [{ from: 'e1', to: 'g1', kind: 'hint' }],
        expectedMovesUci: ['e1g1'],
        autoLens: { controlField: true, weaknesses: true },
        successFeedback:
          'Masterful opening harmony! Your King is safe, your Rook enters the fight, and your army is ready to strike in the center.',
      },
    ],
  },
  {
    id: 'lesson-xray-pins',
    title: 'X-Ray Geometry: Pins & Skewers',
    subtitle: 'See through enemy pieces along files, ranks, and diagonals',
    category: 'Tactical Vision',
    durationMin: 3,
    steps: [
      {
        instruction: 'Activate your X-Ray Vision to spot hidden piece alignments.',
        explanation:
          'Bishops, Rooks, and Queens project force *through* the first piece they hit. Whenever two valuable enemy pieces sit on the same line, a pin or skewer waits to strike.',
        fen: 'r1bqk2r/pppp1ppp/2n2n2/4p3/1b2P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 4 4',
        highlightSquares: ['b4', 'c3', 'e1'],
        autoLens: { xrayPins: true, controlField: false, tacticalRays: true },
      },
      {
        instruction: 'Freeze the Queen: play Re1 to create an absolute pin along the e-file.',
        explanation:
          'Black’s Queen stands in front of the uncastled Black King on the open e-file. Swing your Rook to e1 to lock the Queen in place.',
        fen: 'r3k2r/ppp1qppp/3p4/8/8/2P5/PP3PPP/R4RK1 w kq - 0 15',
        highlightSquares: ['e1', 'e7', 'e8'],
        arrows: [{ from: 'f1', to: 'e1', kind: 'hint' }],
        expectedMovesUci: ['f1e1'],
        autoLens: { xrayPins: true },
        successFeedback:
          'Locked solid! The X-Ray sightline now pierces straight from e1 through the Black Queen to the King — Black loses the Queen!',
      },
      {
        instruction: 'Now execute a Skewer: play Bh3+ to attack the King and win the Queen behind it!',
        explanation:
          'In a skewer, the more valuable piece (the King) stands in front. Checking it forces it to step aside, leaving the Queen helpless behind.',
        fen: '2q5/pp3ppp/4k3/8/8/6P1/PP3P1P/5BK1 w - - 0 26',
        highlightSquares: ['h3', 'e6', 'c8'],
        arrows: [{ from: 'f1', to: 'h3', kind: 'hint' }],
        expectedMovesUci: ['f1h3'],
        autoLens: { xrayPins: true, tacticalRays: true },
        successFeedback:
          'Clinical! You just mastered both halves of X-Ray geometry — pins and skewers will transform your tactical eye.',
      },
    ],
  },
  {
    id: 'lesson-double-attack',
    title: 'The Art of the Double Attack',
    subtitle: 'Overwhelm your opponent by creating two threats in a single move',
    category: 'Tactical Vision',
    durationMin: 2,
    steps: [
      {
        instruction: 'Spot the Royal Fork: leap your Knight to c7 to hit King, Queen, and Rook at once.',
        explanation:
          'One threat can usually be parried. Two simultaneous threats — especially when one is check — crack even the strongest defenses.',
        fen: 'r3k2r/pp3ppp/4q3/1N6/8/8/PPP2PPP/R4RK1 w kq - 0 14',
        highlightSquares: ['c7', 'e8', 'e6', 'a8'],
        arrows: [{ from: 'b5', to: 'c7', kind: 'hint' }],
        expectedMovesUci: ['b5c7'],
        autoLens: { tacticalRays: true, controlField: false },
        successFeedback:
          'Boom! A triple family fork! Notice the amber fork rays radiating from c7 to three major Black pieces at once.',
      },
      {
        instruction: 'Unleash a Queen Double Attack: play Qe5+ to check the King and trap the Knight on h5.',
        explanation:
          'Queens are terrifying double-attackers because they combine Rook and Bishop geometry across the entire board.',
        fen: 'r3k3/pp3pp1/2p4p/7n/3Q4/2P5/PP3PPP/R5K1 w - - 0 18',
        highlightSquares: ['e5', 'e8', 'h5'],
        arrows: [{ from: 'd4', to: 'e5', kind: 'hint' }],
        expectedMovesUci: ['d4e5'],
        autoLens: { tacticalRays: true },
        successFeedback:
          'Precision strike! Black must rescue the King, letting you sweep the Knight off h5 for free.',
      },
    ],
  },
  {
    id: 'lesson-endgame-outposts',
    title: 'Passed Pawns & Dominant Outposts',
    subtitle: 'Converting positional edges into unstoppable endgame wins',
    category: 'Strategic Mastery',
    durationMin: 3,
    steps: [
      {
        instruction: 'Inspect the Weaknesses & Outposts lens to read pawn structure like a Grandmaster.',
        explanation:
          'A square in enemy territory that can never be attacked by enemy pawns is an "Outpost". A pawn with no enemy pawns able to block or capture it is a "Passed Pawn".',
        fen: 'r2q1rk1/pp3ppp/2p5/3pN3/3P4/8/PP3PPP/R2Q1RK1 w - - 0 16',
        highlightSquares: ['e5'],
        autoLens: { weaknesses: true, controlField: true },
      },
      {
        instruction: 'Anchor your Knight on the eternal d5 outpost (Nd5)!',
        explanation:
          'Black’s pawns on c6 and e6 are gone — play Nc3-d5 to plant an unassailable octopus Knight in the heart of Black’s camp.',
        fen: 'r2q1rk1/pp3ppp/8/4p3/4P3/2N5/PPP2PPP/R2Q1RK1 w - - 0 14',
        highlightSquares: ['d5'],
        arrows: [{ from: 'c3', to: 'd5', kind: 'hint' }],
        expectedMovesUci: ['c3d5'],
        autoLens: { weaknesses: true, controlField: true },
        successFeedback:
          'Unstoppable! A Knight on d5 radiates pressure into eight squares deep inside enemy territory.',
      },
      {
        instruction: 'Launch the legendary 3-vs-3 Pawn Breakthrough with g6!!',
        explanation:
          'In pure pawn endgames, speed beats material. Push g6 to break Black’s defensive wall and guarantee an unstoppable passed pawn.',
        fen: '8/5ppp/8/5PPP/8/8/1k6/6K1 w - - 0 45',
        highlightSquares: ['g6', 'f6', 'h6'],
        arrows: [{ from: 'g5', to: 'g6', kind: 'hint' }],
        expectedMovesUci: ['g5g6'],
        autoLens: { weaknesses: true },
        successFeedback:
          'Breakthrough achieved! No matter how Black recaptures, one of your pawns sprints straight to queening.',
      },
    ],
  },
]
