import { Chess } from 'chess.js'
import type { Color, PieceSymbol, Square } from 'chess.js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { computeSpatialAnalysis } from '../../engine/spatialAnalysis.ts'
import type {
  BoardThemeId,
  CustomArrow,
  MoveClassification,
  PieceSetId,
  SpatialAnalysis,
  TacticalArrow,
  VisionLenses,
} from '../../types/chess.ts'
import { PieceSVG } from '../pieces/PieceSVG.tsx'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const

const BADGE_META: Record<
  MoveClassification,
  { symbol: string; bg: string; fg: string } | null
> = {
  brilliant: { symbol: '!!', bg: '#1BB5A0', fg: '#061A17' },
  great: { symbol: '!', bg: '#5B8DEF', fg: '#FFFFFF' },
  best: { symbol: '★', bg: '#5CA984', fg: '#091A11' },
  book: { symbol: '📖', bg: '#A68A64', fg: '#FFFFFF' },
  good: null,
  inaccuracy: { symbol: '?!', bg: '#E3B341', fg: '#1A1304' },
  mistake: { symbol: '?', bg: '#E07A3F', fg: '#FFFFFF' },
  blunder: { symbol: '??', bg: '#D94B43', fg: '#FFFFFF' },
}

interface ChessBoardProps {
  fen: string
  orientation: Color
  boardTheme: BoardThemeId
  pieceSet: PieceSetId
  lenses: VisionLenses
  spatial: SpatialAnalysis
  interactive?: boolean
  allowedColor?: Color | 'both'
  lastMove?: { from: Square; to: Square; classification?: MoveClassification } | null
  highlightSquares?: Square[]
  overlayArrows?: TacticalArrow[]
  onMove: (from: Square, to: Square, promotion?: PieceSymbol) => boolean | void
  onHoverEvalPreview?: (preview: { target: Square; tag: string; tone: 'good' | 'warn' | 'neutral' } | null) => void
}

function sqToGridCoords(sq: Square, orientation: Color): { col: number; row: number } {
  const fileIdx = sq.charCodeAt(0) - 97
  const rankIdx = 8 - parseInt(sq[1], 10)
  if (orientation === 'w') {
    return { col: fileIdx, row: rankIdx }
  }
  return { col: 7 - fileIdx, row: 7 - rankIdx }
}

function gridCoordsToSq(col: number, row: number, orientation: Color): Square {
  const fileIdx = orientation === 'w' ? col : 7 - col
  const rankIdx = orientation === 'w' ? row : 7 - row
  return `${FILES[fileIdx]}${RANKS[rankIdx]}` as Square
}

function sqCenterPercent(sq: Square, orientation: Color): { x: number; y: number } {
  const { col, row } = sqToGridCoords(sq, orientation)
  return { x: col * 12.5 + 6.25, y: row * 12.5 + 6.25 }
}

export function ChessBoard({
  fen,
  orientation,
  boardTheme,
  pieceSet,
  lenses,
  spatial,
  interactive = true,
  allowedColor = 'both',
  lastMove = null,
  highlightSquares = [],
  overlayArrows = [],
  onMove,
  onHoverEvalPreview,
}: ChessBoardProps) {
  const boardRef = useRef<HTMLDivElement | null>(null)
  const [selectionState, setSelectionState] = useState<{ fen: string; sq: Square | null }>({
    fen,
    sq: null,
  })
  const selectedSq = selectionState.fen === fen ? selectionState.sq : null
  const setSelectedSq = useCallback(
    (sq: Square | null) => setSelectionState({ fen, sq }),
    [fen],
  )

  const [hoverState, setHoverState] = useState<{ fen: string; sq: Square | null }>({
    fen,
    sq: null,
  })
  const hoverTargetSq = hoverState.fen === fen ? hoverState.sq : null
  const setHoverTargetSq = useCallback(
    (sq: Square | null) => setHoverState({ fen, sq }),
    [fen],
  )

  const [pendingPromoState, setPendingPromoState] = useState<{
    fen: string
    promo: { from: Square; to: Square; color: Color } | null
  }>({ fen, promo: null })
  const pendingPromo = pendingPromoState.fen === fen ? pendingPromoState.promo : null
  const setPendingPromo = useCallback(
    (promo: { from: Square; to: Square; color: Color } | null) =>
      setPendingPromoState({ fen, promo }),
    [fen],
  )

  // Dragging state
  const [dragState, setDragState] = useState<{
    from: Square
    piece: PieceSymbol
    color: Color
    x: number
    y: number
    started: boolean
    originX: number
    originY: number
  } | null>(null)

  // User right-click arrows & square markings (scoped to current FEN)
  const [marksState, setMarksState] = useState<{
    fen: string
    arrows: CustomArrow[]
    squares: Square[]
  }>({ fen, arrows: [], squares: [] })
  const userArrows = useMemo(
    () => (marksState.fen === fen ? marksState.arrows : []),
    [marksState, fen],
  )
  const userMarkedSqs = useMemo(
    () => new Set<Square>(marksState.fen === fen ? marksState.squares : []),
    [marksState, fen],
  )
  const clearUserMarks = useCallback(
    () => setMarksState({ fen, arrows: [], squares: [] }),
    [fen],
  )
  const toggleUserSquare = useCallback(
    (sq: Square) => {
      setMarksState((prev) => {
        const curSquares = prev.fen === fen ? prev.squares : []
        const curArrows = prev.fen === fen ? prev.arrows : []
        const exists = curSquares.includes(sq)
        return {
          fen,
          arrows: curArrows,
          squares: exists ? curSquares.filter((s) => s !== sq) : [...curSquares, sq],
        }
      })
    },
    [fen],
  )
  const toggleUserArrow = useCallback(
    (arrow: CustomArrow) => {
      setMarksState((prev) => {
        const curSquares = prev.fen === fen ? prev.squares : []
        const curArrows = prev.fen === fen ? prev.arrows : []
        const exists = curArrows.findIndex((a) => a.from === arrow.from && a.to === arrow.to)
        return {
          fen,
          squares: curSquares,
          arrows:
            exists >= 0 ? curArrows.filter((_, idx) => idx !== exists) : [...curArrows, arrow],
        }
      })
    },
    [fen],
  )
  const rightDragStart = useRef<Square | null>(null)

  const chess = useMemo(() => new Chess(fen), [fen])

  const pieceMap = useMemo(() => {
    const map = new Map<Square, { type: PieceSymbol; color: Color }>()
    const b = chess.board()
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = b[r][f]
        if (cell) map.set(cell.square, { type: cell.type, color: cell.color })
      }
    }
    return map
  }, [chess])

  const legalMovesFromSelected = useMemo(() => {
    if (!selectedSq || !interactive) return new Map<Square, { isCapture: boolean; isPromo: boolean }>()
    const p = pieceMap.get(selectedSq)
    if (!p) return new Map<Square, { isCapture: boolean; isPromo: boolean }>()
    if (p.color !== chess.turn()) return new Map<Square, { isCapture: boolean; isPromo: boolean }>()
    if (allowedColor !== 'both' && p.color !== allowedColor) {
      return new Map<Square, { isCapture: boolean; isPromo: boolean }>()
    }
    const moves = chess.moves({ square: selectedSq, verbose: true })
    const map = new Map<Square, { isCapture: boolean; isPromo: boolean }>()
    for (const m of moves) {
      map.set(m.to, {
        isCapture: Boolean(m.captured) || m.flags.includes('e'),
        isPromo: Boolean(m.promotion),
      })
    }
    return map
  }, [selectedSq, interactive, pieceMap, chess, allowedColor])

  // Hover "What-If" Spatial Preview: compute simulated board force field when hovering a legal destination!
  const simulatedPreview = useMemo(() => {
    if (!lenses.hoverPreview || !selectedSq || !hoverTargetSq) return null
    if (!legalMovesFromSelected.has(hoverTargetSq)) return null
    try {
      const sim = new Chess(fen)
      const moveInfo = legalMovesFromSelected.get(hoverTargetSq)
      const moved = sim.move({
        from: selectedSq,
        to: hoverTargetSq,
        promotion: moveInfo?.isPromo ? 'q' : undefined,
      })
      if (!moved) return null
      const simSpatial = computeSpatialAnalysis(sim.fen())
      const moverColor = moved.color

      // Determine concise tactical preview badge for the hovered square
      let tag = 'Safe'
      let tone: 'good' | 'warn' | 'neutral' = 'neutral'
      if (sim.isCheckmate()) {
        tag = 'Checkmate!'
        tone = 'good'
      } else if (simSpatial.forks.some((f) => f.attackerColor === moverColor && f.attackerSq === hoverTargetSq)) {
        tag = 'Fork!'
        tone = 'good'
      } else if (
        simSpatial.hangingPieces.some((h) => h.color === moverColor && h.square === hoverTargetSq)
      ) {
        tag = 'Hanging!'
        tone = 'warn'
      } else if (
        simSpatial.pinsAndSkewers.some(
          (p) =>
            p.attackerColor === moverColor &&
            p.attackerSq === hoverTargetSq,
        )
      ) {
        tag = 'Pin!'
        tone = 'good'
      } else if (sim.inCheck()) {
        tag = 'Check!'
        tone = 'good'
      } else if (moved.captured) {
        tag = 'Capture'
        tone = 'good'
      }

      return { spatial: simSpatial, tag, tone, target: hoverTargetSq }
    } catch {
      return null
    }
  }, [lenses.hoverPreview, selectedSq, hoverTargetSq, legalMovesFromSelected, fen])

  useEffect(() => {
    onHoverEvalPreview?.(
      simulatedPreview
        ? {
            target: simulatedPreview.target,
            tag: simulatedPreview.tag,
            tone: simulatedPreview.tone,
          }
        : null,
    )
  }, [simulatedPreview, onHoverEvalPreview])

  // Active spatial layer switches seamlessly to the hovered what-if simulation!
  const activeSpatial = simulatedPreview ? simulatedPreview.spatial : spatial

  const checkedKingSq = useMemo<Square | null>(() => {
    if (!chess.inCheck()) return null
    const turn = chess.turn()
    for (const [sq, p] of pieceMap.entries()) {
      if (p.type === 'k' && p.color === turn) return sq
    }
    return null
  }, [chess, pieceMap])

  const attemptMove = useCallback(
    (from: Square, to: Square) => {
      const piece = pieceMap.get(from)
      if (!piece) return
      const legal = chess.moves({ square: from, verbose: true }).filter((m) => m.to === to)
      if (legal.length === 0) return

      if (legal.some((m) => m.promotion)) {
        setPendingPromo({ from, to, color: piece.color })
        return
      }
      setSelectedSq(null)
      setHoverTargetSq(null)
      onMove(from, to)
    },
    [pieceMap, chess, onMove, setPendingPromo, setSelectedSq, setHoverTargetSq],
  )

  const getSquareFromClientPoint = useCallback(
    (clientX: number, clientY: number): Square | null => {
      const el = boardRef.current
      if (!el) return null
      const rect = el.getBoundingClientRect()
      const relX = clientX - rect.left
      const relY = clientY - rect.top
      if (relX < 0 || relY < 0 || relX >= rect.width || relY >= rect.height) return null
      const col = Math.min(7, Math.max(0, Math.floor((relX / rect.width) * 8)))
      const row = Math.min(7, Math.max(0, Math.floor((relY / rect.height) * 8)))
      return gridCoordsToSq(col, row, orientation)
    },
    [orientation],
  )

  const handleSquarePointerDown = (sq: Square, e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button === 2) {
      rightDragStart.current = sq
      return
    }
    if (e.button !== 0) return

    // Clear right-click annotations on normal click
    if (userArrows.length > 0 || userMarkedSqs.size > 0) {
      clearUserMarks()
    }

    if (!interactive) return

    // If clicking a valid destination of the already-selected piece, move immediately
    if (selectedSq && legalMovesFromSelected.has(sq)) {
      attemptMove(selectedSq, sq)
      return
    }

    const p = pieceMap.get(sq)
    const canGrab =
      p &&
      p.color === chess.turn() &&
      (allowedColor === 'both' || p.color === allowedColor)

    if (canGrab && p) {
      setSelectedSq(sq)
      setDragState({
        from: sq,
        piece: p.type,
        color: p.color,
        x: e.clientX,
        y: e.clientY,
        started: false,
        originX: e.clientX,
        originY: e.clientY,
      })
    } else {
      setSelectedSq(null)
    }
  }

  // Global pointer move / up listeners for ultra-smooth drag-and-drop
  useEffect(() => {
    if (!dragState) return

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.originX
      const dy = e.clientY - dragState.originY
      const started = dragState.started || Math.hypot(dx, dy) > 5
      setDragState((prev) =>
        prev ? { ...prev, x: e.clientX, y: e.clientY, started } : null,
      )
      if (started) {
        const sq = getSquareFromClientPoint(e.clientX, e.clientY)
        setHoverTargetSq(sq)
      }
    }

    const handleUp = (e: PointerEvent) => {
      const targetSq = getSquareFromClientPoint(e.clientX, e.clientY)
      if (dragState.started && targetSq && targetSq !== dragState.from) {
        attemptMove(dragState.from, targetSq)
      }
      setDragState(null)
      setHoverTargetSq(null)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    return () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
    }
  }, [dragState, getSquareFromClientPoint, attemptMove, setHoverTargetSq])

  const handleSquarePointerUp = (sq: Square, e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button === 2 && rightDragStart.current) {
      const start = rightDragStart.current
      rightDragStart.current = null
      if (start === sq) {
        toggleUserSquare(sq)
      } else {
        const color: CustomArrow['color'] = e.shiftKey
          ? 'crimson'
          : e.altKey
            ? 'cobalt'
            : e.ctrlKey
              ? 'emerald'
              : 'amber'
        toggleUserArrow({ from: start, to: sq, color })
      }
    }
  }

  // Build ordered 64 squares for rendering
  const renderedSquares = useMemo(() => {
    const list: { sq: Square; row: number; col: number; isLight: boolean }[] = []
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const sq = gridCoordsToSq(col, row, orientation)
        const fileIdx = sq.charCodeAt(0) - 97
        const rankNum = parseInt(sq[1], 10)
        const isLight = (fileIdx + rankNum) % 2 === 1
        list.push({ sq, row, col, isLight })
      }
    }
    return list
  }, [orientation])

  const highlightSet = useMemo(() => new Set(highlightSquares), [highlightSquares])

  // Aggregate all SVG arrows (tactical rays + overlay hints/best lines + user right-click arrows)
  const combinedArrows = useMemo(() => {
    const arrows: {
      key: string
      from: Square
      to: Square
      color: string
      dashed?: boolean
      opacity: number
      width: number
    }[] = []

    if (lenses.tacticalRays) {
      activeSpatial.tacticalArrows.slice(0, 6).forEach((a, i) => {
        arrows.push({
          key: `tac-${i}-${a.from}-${a.to}`,
          from: a.from,
          to: a.to,
          color: a.kind === 'fork' ? '#E4B14C' : '#E05A50',
          opacity: 0.78,
          width: 1.55,
        })
      })
    }

    overlayArrows.forEach((a, i) => {
      const colorMap: Record<TacticalArrow['kind'], string> = {
        best: '#5CA984',
        hint: '#D4A853',
        threat: '#E05A50',
        fork: '#E4B14C',
        pin: '#A57BFF',
        defense: '#5B8DEF',
        user: '#D4A853',
      }
      arrows.push({
        key: `ov-${i}-${a.from}-${a.to}`,
        from: a.from,
        to: a.to,
        color: a.color ?? colorMap[a.kind],
        opacity: 0.88,
        width: 1.9,
      })
    })

    userArrows.forEach((a, i) => {
      const cMap: Record<CustomArrow['color'], string> = {
        amber: '#E4B14C',
        emerald: '#5CA984',
        crimson: '#E05A50',
        cobalt: '#5B8DEF',
      }
      arrows.push({
        key: `usr-${i}-${a.from}-${a.to}`,
        from: a.from,
        to: a.to,
        color: cMap[a.color],
        opacity: 0.85,
        width: 1.85,
      })
    })

    return arrows
  }, [lenses.tacticalRays, activeSpatial.tacticalArrows, overlayArrows, userArrows])

  const hangingSqSet = useMemo(() => {
    const map = new Map<Square, 'undefended' | 'losing-trade'>()
    for (const h of activeSpatial.hangingPieces) {
      map.set(h.square, h.severity)
    }
    return map
  }, [activeSpatial.hangingPieces])

  const weaknessMap = useMemo(() => {
    const map = new Map<Square, { kind: string; label: string }>()
    for (const w of activeSpatial.weaknesses) {
      if (!map.has(w.square)) map.set(w.square, { kind: w.kind, label: w.label })
    }
    return map
  }, [activeSpatial.weaknesses])

  const lastMoveBadge = lastMove?.classification ? BADGE_META[lastMove.classification] : null

  return (
    <div className="chess-board-shell">
      <div
        ref={boardRef}
        className={`chess-board theme-${boardTheme}`}
        onContextMenu={(e) => e.preventDefault()}
        onPointerLeave={() => {
          if (!dragState) setHoverTargetSq(null)
        }}
      >
        {/* 64 Squares Grid */}
        {renderedSquares.map(({ sq, row, col, isLight }) => {
          const piece = pieceMap.get(sq)
          const isSelected = selectedSq === sq
          const isLastFrom = lastMove?.from === sq
          const isLastTo = lastMove?.to === sq
          const legalInfo = legalMovesFromSelected.get(sq)
          const isCheck = checkedKingSq === sq
          const isUserMarked = userMarkedSqs.has(sq)
          const isLessonHighlight = highlightSet.has(sq)
          const isBeingDragged = dragState?.started && dragState.from === sq
          const isHoverTarget = hoverTargetSq === sq && Boolean(legalInfo)

          // Spatial Control Field tint
          const ctrl = activeSpatial.squares[sq]
          let controlStyle: React.CSSProperties | undefined
          if (lenses.controlField && ctrl) {
            if (ctrl.contested && ctrl.balance === 0) {
              controlStyle = {
                backgroundImage:
                  'repeating-linear-gradient(135deg, rgba(228,177,76,0.28) 0px, rgba(228,177,76,0.28) 4px, rgba(228,177,76,0.06) 4px, rgba(228,177,76,0.06) 9px)',
              }
            } else if (ctrl.balance > 0) {
              const alpha = Math.min(0.42, 0.14 + ctrl.balance * 0.1)
              controlStyle = { backgroundColor: `rgba(92, 169, 132, ${alpha})` }
            } else if (ctrl.balance < 0) {
              const alpha = Math.min(0.42, 0.14 + Math.abs(ctrl.balance) * 0.1)
              controlStyle = { backgroundColor: `rgba(91, 141, 239, ${alpha})` }
            }
          }

          const hangingSeverity = lenses.tacticalRays ? hangingSqSet.get(sq) : undefined
          const weakness = lenses.weaknesses ? weaknessMap.get(sq) : undefined

          return (
            <div
              key={sq}
              data-square={sq}
              className={[
                'board-sq',
                isLight ? 'light' : 'dark',
                isSelected ? 'selected' : '',
                isLastFrom || isLastTo ? 'last-move' : '',
                isCheck ? 'in-check' : '',
                isUserMarked ? 'user-marked' : '',
                isLessonHighlight ? 'lesson-highlight' : '',
                isHoverTarget ? 'hover-legal-target' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onPointerDown={(e) => handleSquarePointerDown(sq, e)}
              onPointerUp={(e) => handleSquarePointerUp(sq, e)}
              onPointerEnter={() => {
                if (!dragState && selectedSq && legalMovesFromSelected.has(sq)) {
                  setHoverTargetSq(sq)
                }
              }}
              onPointerLeave={() => {
                if (!dragState && hoverTargetSq === sq) {
                  setHoverTargetSq(null)
                }
              }}
            >
              {/* Spatial Control Field Tint */}
              {controlStyle && <div className="sq-control-overlay" style={controlStyle} />}

              {/* Control Field Attacker Ratio Micro-Chip (when contested) */}
              {lenses.controlField && ctrl && ctrl.contested && (
                <span className="sq-tension-badge" title={`White controls: ${ctrl.whiteAttackers} · Black controls: ${ctrl.blackAttackers}`}>
                  {ctrl.whiteAttackers}:{ctrl.blackAttackers}
                </span>
              )}

              {/* Hanging Piece Halo */}
              {hangingSeverity && (
                <div
                  className={`sq-hanging-ring ${hangingSeverity}`}
                  title={hangingSeverity === 'undefended' ? 'Undefended hanging piece!' : 'Vulnerable to winning capture'}
                />
              )}

              {/* Structural Weakness / Outpost Marker */}
              {weakness && (
                <span
                  className={`sq-weakness-dot kind-${weakness.kind}`}
                  title={weakness.label}
                >
                  {weakness.kind === 'outpost'
                    ? '◆'
                    : weakness.kind === 'passed-pawn'
                      ? '▲'
                      : weakness.kind === 'king-exposure'
                        ? '!'
                        : '•'}
                </span>
              )}

              {/* Coordinates on left & bottom edges */}
              {col === 0 && <span className="sq-coord rank-coord">{sq[1]}</span>}
              {row === 7 && <span className="sq-coord file-coord">{sq[0]}</span>}

              {/* Legal move indicator dot or capture ring */}
              {legalInfo && !isHoverTarget && (
                <span className={legalInfo.isCapture ? 'legal-capture-ring' : 'legal-move-dot'} />
              )}

              {/* Piece rendering */}
              {piece && !isBeingDragged && (
                <div className={`board-piece ${interactive && piece.color === chess.turn() ? 'draggable' : ''}`}>
                  <PieceSVG type={piece.type} color={piece.color} pieceSet={pieceSet} />
                </div>
              )}

              {/* Ghost piece preview when hovering a legal move target */}
              {isHoverTarget && selectedSq && pieceMap.get(selectedSq) && (
                <div className="board-piece ghost-preview">
                  <PieceSVG
                    type={pieceMap.get(selectedSq)!.type}
                    color={pieceMap.get(selectedSq)!.color}
                    pieceSet={pieceSet}
                  />
                </div>
              )}

              {/* Floating What-If Tactical Tag on Hovered Destination */}
              {isHoverTarget && simulatedPreview && (
                <span className={`hover-whatif-pill tone-${simulatedPreview.tone}`}>
                  {simulatedPreview.tag}
                </span>
              )}

              {/* Last-move quality badge (!!, !, ?!, ?, ??) */}
              {isLastTo && lastMoveBadge && !isHoverTarget && (
                <span
                  className="move-quality-stamp"
                  style={{ backgroundColor: lastMoveBadge.bg, color: lastMoveBadge.fg }}
                  title={lastMove?.classification}
                >
                  {lastMoveBadge.symbol}
                </span>
              )}
            </div>
          )
        })}

        {/* SVG Spatial Force Overlay: X-Ray Pin Sightlines + Tactical & User Arrows */}
        <svg className="board-svg-overlay" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            {combinedArrows.map((a) => (
              <marker
                key={`head-${a.key}`}
                id={`ah-${a.key}`}
                markerWidth="4.2"
                markerHeight="4.2"
                refX="2.7"
                refY="2.1"
                orient="auto"
              >
                <polygon points="0 0.3, 4 2.1, 0 3.9" fill={a.color} />
              </marker>
            ))}
          </defs>

          {/* X-Ray Pins & Skewers Laser Rays */}
          {lenses.xrayPins &&
            activeSpatial.pinsAndSkewers.map((pin, idx) => {
              const start = sqCenterPercent(pin.attackerSq, orientation)
              const mid = sqCenterPercent(pin.middleSq, orientation)
              const end = sqCenterPercent(pin.behindSq, orientation)
              const rayColor =
                pin.type === 'absolute-pin'
                  ? '#E05A50'
                  : pin.type === 'skewer'
                    ? '#E4B14C'
                    : '#A57BFF'
              return (
                <g key={`xray-${idx}-${pin.attackerSq}-${pin.behindSq}`}>
                  <line
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke={rayColor}
                    strokeWidth="1.05"
                    strokeDasharray="2.4 1.6"
                    strokeOpacity="0.88"
                    strokeLinecap="round"
                  />
                  {/* Target reticle over the pinned/skewered middle piece */}
                  <circle
                    cx={mid.x}
                    cy={mid.y}
                    r="4.7"
                    fill="none"
                    stroke={rayColor}
                    strokeWidth="0.75"
                    strokeDasharray="2 1.2"
                    strokeOpacity="0.92"
                  />
                  {/* Glow anchor on the king/valuable target behind */}
                  <circle
                    cx={end.x}
                    cy={end.y}
                    r="2.1"
                    fill={rayColor}
                    fillOpacity="0.6"
                  />
                </g>
              )
            })}

          {/* Tactical & User Arrows */}
          {combinedArrows.map((a) => {
            const p1 = sqCenterPercent(a.from, orientation)
            const p2 = sqCenterPercent(a.to, orientation)
            const dx = p2.x - p1.x
            const dy = p2.y - p1.y
            const dist = Math.hypot(dx, dy) || 1
            // Shorten start slightly & stop arrowhead cleanly before target center
            const sx = p1.x + (dx / dist) * 2.1
            const sy = p1.y + (dy / dist) * 2.1
            const ex = p2.x - (dx / dist) * 3.1
            const ey = p2.y - (dy / dist) * 3.1
            return (
              <line
                key={a.key}
                x1={sx}
                y1={sy}
                x2={ex}
                y2={ey}
                stroke={a.color}
                strokeWidth={a.width}
                strokeOpacity={a.opacity}
                strokeLinecap="round"
                markerEnd={`url(#ah-${a.key})`}
              />
            )
          })}
        </svg>

        {/* Promotion Picker Popover */}
        {pendingPromo && (
          <div className="promo-backdrop" onClick={() => setPendingPromo(null)}>
            <div
              className="promo-picker"
              style={{
                left: `${sqToGridCoords(pendingPromo.to, orientation).col * 12.5}%`,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((sym) => (
                <button
                  key={sym}
                  type="button"
                  className="promo-option"
                  onClick={() => {
                    const { from, to } = pendingPromo
                    setPendingPromo(null)
                    setSelectedSq(null)
                    onMove(from, to, sym)
                  }}
                >
                  <PieceSVG type={sym} color={pendingPromo.color} pieceSet={pieceSet} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Floating Dragged Piece */}
      {dragState && dragState.started && (
        <div
          className="floating-drag-piece"
          style={{
            transform: `translate3d(${dragState.x}px, ${dragState.y}px, 0) translate(-50%, -50%) scale(1.12)`,
          }}
        >
          <PieceSVG type={dragState.piece} color={dragState.color} pieceSet={pieceSet} />
        </div>
      )}
    </div>
  )
}
