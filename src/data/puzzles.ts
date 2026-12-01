import type { PuzzleItem } from '../types/chess.ts'

export const CURATED_PUZZLES: PuzzleItem[] = [
  // === FORK & DOUBLE ATTACK ===
  {
    id: 'puz-triple-family-fork',
    title: 'The Royal Family Fork',
    theme: 'Fork & Double Attack',
    difficulty: 'Foundations',
    rating: 950,
    fen: 'r3k2r/pp3ppp/4q3/1N6/8/8/PPP2PPP/R4RK1 w kq - 0 14',
    solutionUci: ['b5c7', 'e8d7', 'c7e6'],
    playerColor: 'w',
    socraticHints: [
      'Your knight on b5 sits one leap away from an undefended outpost deep in Black’s camp.',
      'Look at the geometry linking Black’s King on e8, Queen on e6, and Rook on a8.',
      'Play Nc7+ to deliver a devastating royal fork, then capture the Queen on e6!',
    ],
    conceptExplanation:
      'Knights are the supreme forking piece because no slider can block a knight check — leaving the opponent helpless to rescue the second target.',
    focusLens: 'tacticalRays',
  },
  {
    id: 'puz-queen-rank-fork',
    title: 'Fifth-Rank Queen Double Attack',
    theme: 'Fork & Double Attack',
    difficulty: 'Foundations',
    rating: 1080,
    fen: 'r3k3/pp3pp1/2p4p/7n/3Q4/2P5/PP3PPP/R5K1 w - - 0 18',
    solutionUci: ['d4e5', 'e8f8', 'e5h5'],
    playerColor: 'w',
    socraticHints: [
      'Black’s knight on h5 is completely undefended on the edge of the board.',
      'Find a central square where your Queen checks the King on e8 while eyeing h5.',
      'Play Qe5+! After Black’s King flees, capture the stranded knight on h5.',
    ],
    conceptExplanation:
      'An uncastled King in the center creates lethal double-attack geometry whenever a loose enemy piece sits on the same rank or diagonal.',
    focusLens: 'tacticalRays',
  },
  {
    id: 'puz-black-knight-fork',
    title: 'Counter-Strike on c2',
    theme: 'Fork & Double Attack',
    difficulty: 'Club',
    rating: 1260,
    fen: 'r4rk1/ppp2ppp/8/8/1n6/2N2N2/PP3PPP/R3K2R b KQ - 0 14',
    solutionUci: ['b4c2', 'e1d2', 'c2a1'],
    playerColor: 'b',
    socraticHints: [
      'White’s King has not castled yet, leaving the c2 square lightly guarded.',
      'Check if c2 simultaneously targets White’s King and the Rook in the corner.',
      'Leap into c2 with Nxc2+ (Nc2+) to fork King and Rook, then win the Rook on a1!',
    ],
    conceptExplanation:
      'Playing from Black’s perspective trains you to punish delayed castling by invading weak squares around the enemy King.',
    focusLens: 'tacticalRays',
  },

  // === PIN & SKEWER ===
  {
    id: 'puz-absolute-pin-queen',
    title: 'The E-File Absolute Pin',
    theme: 'Pin & Skewer',
    difficulty: 'Foundations',
    rating: 1020,
    fen: 'r3k2r/ppp1qppp/3p4/8/8/2P5/PP3PPP/R4RK1 w kq - 0 15',
    solutionUci: ['f1e1', 'e7e1', 'a1e1'],
    playerColor: 'w',
    socraticHints: [
      'Look along the open e-file: Black’s Queen stands directly in front of the Black King.',
      'Turn on X-Ray Pins to see which White Rook can freeze the Queen on the e-file.',
      'Play Rfe1! The Queen is pinned to the King and must be surrendered for the Rook.',
    ],
    conceptExplanation:
      'An absolute pin immobilizes a piece completely because moving it would illegally expose its own King to check.',
    focusLens: 'xrayPins',
  },
  {
    id: 'puz-bishop-skewer',
    title: 'Diagonal Royal Skewer',
    theme: 'Pin & Skewer',
    difficulty: 'Foundations',
    rating: 1150,
    fen: '2q5/pp3ppp/4k3/8/8/6P1/PP3P1P/5BK1 w - - 0 26',
    solutionUci: ['f1h3', 'e6f6', 'h3c8'],
    playerColor: 'w',
    socraticHints: [
      'Trace the light-squared diagonal running through Black’s King on e6 and Queen on c8.',
      'Can your Bishop attack the King first so that when it steps away, the Queen falls?',
      'Play Bh3+! The King must step off the diagonal, surrendering the Queen on c8.',
    ],
    conceptExplanation:
      'A skewer is the mirror image of a pin: the more valuable piece stands in front and is forced to flee, exposing the piece behind it.',
    focusLens: 'xrayPins',
  },
  {
    id: 'puz-black-rook-skewer',
    title: 'Endgame Rook Skewer',
    theme: 'Pin & Skewer',
    difficulty: 'Club',
    rating: 1320,
    fen: '6k1/pp3ppp/8/8/3K3Q/8/1PP2PPP/r7 b - - 0 31',
    solutionUci: ['a1a4', 'd4c3', 'a4h4'],
    playerColor: 'b',
    socraticHints: [
      'White’s King on d4 and Queen on h4 share the exact same fourth rank!',
      'Can your Rook deliver a check from the far left edge of the fourth rank?',
      'Play Ra4+! White’s King must step off the fourth rank, surrendering the Queen on h4.',
    ],
    conceptExplanation:
      'Long-range Rook skewers are lethal in open endgames — always strike from far enough away that the enemy King cannot simply capture your Rook.',
    focusLens: 'xrayPins',
  },

  // === DISCOVERED ATTACK ===
  {
    id: 'puz-discovered-queen-win',
    title: 'Unmasking the D-File',
    theme: 'Discovered Attack',
    difficulty: 'Foundations',
    rating: 1180,
    fen: 'r2q2k1/pp3ppp/8/3B4/8/8/PP3PPP/3R2K1 w - - 0 22',
    solutionUci: ['d5f7', 'g8f7', 'd1d8'],
    playerColor: 'w',
    socraticHints: [
      'Look at your Rook on d1: only your own Bishop on d5 stands between it and Black’s Queen!',
      'If your Bishop moves with CHECK, Black has no time to rescue the Queen on d8.',
      'Play Bxf7+! After Black answers the check, Rxd8 wins the Black Queen cleanly.',
    ],
    conceptExplanation:
      'A discovered check is chess’s closest equivalent to taking two moves in a row — the opponent must answer the check while your unmasked piece strikes.',
    focusLens: 'xrayPins',
  },
  {
    id: 'puz-black-discovered-check',
    title: 'Shadow Strike on f2',
    theme: 'Discovered Attack',
    difficulty: 'Club',
    rating: 1340,
    fen: '3r2k1/pp3ppp/8/8/3b4/8/PP3PPP/R2Q2K1 b - - 0 24',
    solutionUci: ['d4f2', 'g1f2', 'd8d1'],
    playerColor: 'b',
    socraticHints: [
      'Your Rook on d8 secretly aims straight down the d-file at White’s Queen on d1.',
      'How can your Bishop on d4 clear the d-file *with check* so White cannot save the Queen?',
      'Play Bxf2+! After Kxf2, Rxd1 wins White’s Queen cleanly.',
    ],
    conceptExplanation:
      'Seeing discovered attacks from Black’s side sharpens both your offensive tactics and your defensive radar.',
    focusLens: 'xrayPins',
  },

  // === BACK-RANK & MATE ===
  {
    id: 'puz-back-rank-sac',
    title: 'Back-Rank Queen Deflection',
    theme: 'Back-Rank & Mate',
    difficulty: 'Foundations',
    rating: 1100,
    fen: '2r3k1/pp3ppp/1q6/8/8/4Q2P/PP3PP1/4R1K1 w - - 0 24',
    solutionUci: ['e3e8', 'c8e8', 'e1e8'],
    playerColor: 'w',
    socraticHints: [
      'Black’s King on g8 is boxed in by its own three pawns with zero escape squares.',
      'Only Black’s Rook on c8 guards the e8 square. How can you overload it?',
      'Sacrifice the Queen with Qe8+! After Rxe8, Rxe8# is forced checkmate.',
    ],
    conceptExplanation:
      'When an opponent’s King lacks "luft" (breathing room), a single overworked back-rank defender can be deflected with a bold sacrifice.',
    focusLens: 'weaknesses',
  },
  {
    id: 'puz-opera-finale',
    title: 'Morphy’s Opera Finale (1858)',
    theme: 'Back-Rank & Mate',
    difficulty: 'Club',
    rating: 1380,
    fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16',
    solutionUci: ['b3b8', 'd7b8', 'd1d8'],
    playerColor: 'w',
    socraticHints: [
      'Notice how your Bishop on g5 seals the d8 square and traps Black’s King.',
      'Only Black’s Knight on d7 defends d8. Can you lure that Knight away by force?',
      'Play Paul Morphy’s immortal 16. Qb8+!! After Nxb8, 17. Rd8# is checkmate.',
    ],
    conceptExplanation:
      'Played at the Paris Opera House in 1858, this sacrifice demonstrates the supreme power of piece coordination over raw material.',
    focusLens: 'controlField',
  },
  {
    id: 'puz-black-back-rank',
    title: 'Punishing the Sealed Back Rank',
    theme: 'Back-Rank & Mate',
    difficulty: 'Foundations',
    rating: 1140,
    fen: '4r1k1/pp3pp1/7p/8/8/1Q6/PP2qPPP/2R3K1 b - - 0 25',
    solutionUci: ['e2e1', 'c1e1', 'e8e1'],
    playerColor: 'b',
    socraticHints: [
      'White’s King on g1 is trapped behind f2, g2, and h2 while your Rook controls the e-file.',
      'Only White’s Rook on c1 defends the e1 square. Lure it away with a bold sacrifice!',
      'Play Qe1+!! After Rxe1, finish with Rxe1# checkmate.',
    ],
    conceptExplanation:
      'Always check back-rank geometry before pushing pawns carelessly — one deflection sacrifice decides the entire game.',
    focusLens: 'weaknesses',
  },

  // === SACRIFICE & BRILLIANCY ===
  {
    id: 'puz-philidor-smothered',
    title: 'Philidor’s Legacy (Smothered Mate)',
    theme: 'Sacrifice & Brilliancy',
    difficulty: 'Master',
    rating: 1680,
    fen: '3r2k1/pp3Npp/8/q7/8/1Q6/PP3PPP/6K1 w - - 0 28',
    solutionUci: ['f7h6', 'g8h8', 'b3g8', 'd8g8', 'h6f7'],
    playerColor: 'w',
    socraticHints: [
      'Your Knight on f7 currently shields Black’s King from your Queen on b3 — moving it creates a double check!',
      'Jump to h6 with double check. Once the King retreats to the corner, force Black’s own Rook to suffocate its King!',
      'Play Nh6+ Kh8, then the brilliant Qg8+!! Rxg8, and finish with Nf7# Smothered Mate!',
    ],
    conceptExplanation:
      'Philidor’s Legacy is the most celebrated checkmate motif in chess: a Queen sacrifice forces the enemy Rook onto the King’s final escape square.',
    focusLens: 'tacticalRays',
  },
  {
    id: 'puz-anastasia-mate',
    title: 'Anastasia’s Mate Sacrifice',
    theme: 'Sacrifice & Brilliancy',
    difficulty: 'Club',
    rating: 1490,
    fen: '3r3k/ppq1N1pp/8/7Q/8/5R2/PP3PP1/6K1 w - - 0 25',
    solutionUci: ['h5h7', 'h8h7', 'f3h3'],
    playerColor: 'w',
    socraticHints: [
      'Your Knight on e7 already seals both g8 and g6 — the Black King cannot escape to the g-file!',
      'How can you drag the Black King onto the open h-file for your Rook to strike?',
      'Sacrifice the Queen with Qxh7+!! After Kxh7, swing the Rook with Rh3#!',
    ],
    conceptExplanation:
      'Anastasia’s Mate pairs a Knight sealing the g-file escape squares with a Rook delivering checkmate along the open edge file.',
    focusLens: 'controlField',
  },
  {
    id: 'puz-bodens-mate',
    title: 'Boden’s Criss-Cross Mate',
    theme: 'Sacrifice & Brilliancy',
    difficulty: 'Master',
    rating: 1620,
    fen: '2kr4/pp1n1ppp/2n5/8/5B2/5Q2/PP3PPP/5BK1 w - - 0 20',
    solutionUci: ['f3c6', 'b7c6', 'f1a6'],
    playerColor: 'w',
    socraticHints: [
      'Look at your Bishop on f4 — it already slices across c7 and b8, trapping Black’s King.',
      'Only Black’s b7 pawn blocks the a6–c8 diagonal. Can you rip that diagonal open by force?',
      'Sacrifice the Queen with Qxc6+!! After bxc6, deliver Ba6# for Boden’s Mate!',
    ],
    conceptExplanation:
      'Boden’s Mate showcases the lethal geometry of the Bishop pair criss-crossing on opposite color complexes.',
    focusLens: 'controlField',
  },

  // === ENDGAME MASTERY ===
  {
    id: 'puz-pawn-breakthrough',
    title: 'The Classic 3-vs-3 Pawn Breakthrough',
    theme: 'Endgame Mastery',
    difficulty: 'Master',
    rating: 1740,
    fen: '8/5ppp/8/5PPP/8/8/1k6/6K1 w - - 0 45',
    solutionUci: ['g5g6', 'f7g6', 'f5f6', 'g7f6', 'h5h6'],
    playerColor: 'w',
    socraticHints: [
      'Black’s King on b2 is far too slow to stop a promoted pawn if you can force one through!',
      'Sacrifice the middle pawn first to lure Black’s defending pawns off their files.',
      'Push g6!! After fxg6, sacrifice again with f6! After gxf6, h6 marches straight to promotion!',
    ],
    conceptExplanation:
      'The 3-vs-3 breakthrough is a legendary endgame pattern: sacrificing two pawns clears an unstoppable highway for the third.',
    focusLens: 'weaknesses',
  },
  {
    id: 'puz-king-opposition',
    title: 'Seizing Direct Opposition',
    theme: 'Endgame Mastery',
    difficulty: 'Club',
    rating: 1350,
    fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 50',
    solutionUci: ['e6f6', 'e8f8', 'e5e6', 'f8e8', 'e6e7'],
    playerColor: 'w',
    socraticHints: [
      'Never push the pawn prematurely to e6 when the Kings face each other — that leads to stalemate!',
      'Step your King forward and to the side (Kf6 or Kd6) so you outflank Black’s King.',
      'Play Kf6! After Kf8, advance e6 and guide the pawn cleanly to promotion.',
    ],
    conceptExplanation:
      'In King-and-Pawn endgames, placing your King in front of your pawn and seizing key squares guarantees victory.',
    focusLens: 'controlField',
  },
]
