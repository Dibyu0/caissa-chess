import type { Color, PieceSymbol } from 'chess.js'
import type { PieceSetId } from '../../types/chess.ts'

interface PieceSVGProps {
  type: PieceSymbol
  color: Color
  pieceSet?: PieceSetId
  className?: string
}

/**
 * Custom original museum-grade SVG chess piece sets:
 * - sculpted: Architectural Staunton with warm porcelain ivory & smoked obsidian gradients
 * - bauhaus: Josef Hartwig 1923 geometric pieces whose silhouettes encode their movement geometry
 * - classic: Crisp high-contrast tournament contours
 */
export function PieceSVG({ type, color, pieceSet = 'sculpted', className }: PieceSVGProps) {
  if (pieceSet === 'bauhaus') {
    return <BauhausPiece type={type} color={color} className={className} />
  }

  const isWhite = color === 'w'
  const isClassic = pieceSet === 'classic'

  const gradId = `pgrad-${pieceSet}-${color}-${type}`
  const fill = isClassic
    ? isWhite
      ? '#FBF8F1'
      : '#1E2028'
    : `url(#${gradId})`
  const stroke = isWhite ? '#2A2520' : '#0A0B0F'
  const detailStroke = isWhite ? '#3E362E' : '#B9B0A0'
  const highlight = isWhite ? 'rgba(255,255,255,0.68)' : 'rgba(212,168,83,0.34)'

  return (
    <svg
      viewBox="0 0 45 45"
      className={className}
      style={{
        filter: isWhite
          ? 'drop-shadow(0 2.5px 2.5px rgba(0,0,0,0.38))'
          : 'drop-shadow(0 2.8px 2.8px rgba(0,0,0,0.52))',
        userSelect: 'none',
        pointerEvents: 'none',
      }}
    >
      {!isClassic && (
        <defs>
          <linearGradient id={gradId} x1="15%" y1="8%" x2="85%" y2="95%">
            {isWhite ? (
              <>
                <stop offset="0%" stopColor="#FFFDF8" />
                <stop offset="55%" stopColor="#F2E9D8" />
                <stop offset="100%" stopColor="#D6C7AF" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#3B3E4B" />
                <stop offset="50%" stopColor="#21232C" />
                <stop offset="100%" stopColor="#121319" />
              </>
            )}
          </linearGradient>
        </defs>
      )}

      {type === 'p' && (
        <g stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M22.5 9.2c-2.3 0-4.2 1.85-4.2 4.15 0 1.45.75 2.73 1.9 3.47-1.95 1.15-3.3 3.2-3.3 5.58 0 1.95.88 3.68 2.26 4.82-3.1 1.15-6.66 4.95-6.66 11.78h20c0-6.83-3.56-10.63-6.66-11.78 1.38-1.14 2.26-2.87 2.26-4.82 0-2.38-1.35-4.43-3.3-5.58 1.15-.74 1.9-2.02 1.9-3.47 0-2.3-1.9-4.15-4.2-4.15z"
            fill={fill}
          />
          <path d="M11.5 39h22" stroke={detailStroke} strokeWidth="1.15" />
          <path d="M19.8 12.2c.6-1 1.6-1.5 2.7-1.5" fill="none" stroke={highlight} strokeWidth="1.2" />
        </g>
      )}

      {type === 'r' && (
        <g stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"
            fill={fill}
          />
          <path d="M34 14l-3 3H14l-3-3" fill={fill} />
          <path d="M31 17v12.5H14V17" fill={fill} />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" fill={fill} />
          <path d="M12 35.5h21M14 29.5h17M14 17h17" fill="none" stroke={detailStroke} strokeWidth="1.05" />
          <path d="M15.5 18.5v9.5" fill="none" stroke={highlight} strokeWidth="1.3" />
        </g>
      )}

      {type === 'n' && (
        <g stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"
            fill={fill}
          />
          <path
            d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3"
            fill={fill}
          />
          <circle cx="15" cy="15.5" r="1.05" fill={detailStroke} stroke="none" />
          <path
            d="M24.8 11.2c6.2 1.8 10.6 7.8 11.2 24.8"
            fill="none"
            stroke={highlight}
            strokeWidth="1.25"
          />
          <path d="M14.5 38.8h23" fill="none" stroke={detailStroke} strokeWidth="1.05" />
        </g>
      )}

      {type === 'b' && (
        <g stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"
            fill={fill}
          />
          <path
            d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"
            fill={fill}
          />
          <circle cx="22.5" cy="8" r="2.5" fill={fill} />
          <path d="M17.5 26h10M15.5 30h14" fill="none" stroke={detailStroke} strokeWidth="1.15" />
          <path d="M22.5 15.2v5.6M19.8 18h5.4" fill="none" stroke={detailStroke} strokeWidth="1.35" />
          <path d="M18.2 14.5c1-1.2 2.4-2.1 4-2.7" fill="none" stroke={highlight} strokeWidth="1.2" />
        </g>
      )}

      {type === 'q' && (
        <g stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6.2" cy="12.2" r="2.2" fill={fill} />
          <circle cx="14" cy="9.2" r="2.2" fill={fill} />
          <circle cx="22.5" cy="8" r="2.3" fill={fill} />
          <circle cx="31" cy="9.2" r="2.2" fill={fill} />
          <circle cx="38.8" cy="12.2" r="2.2" fill={fill} />
          <path
            d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"
            fill={fill}
          />
          <path
            d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 2-1 .5-2.5 0 0 0-1.5-1.5-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"
            fill={fill}
          />
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke={detailStroke} strokeWidth="1.1" />
          <path d="M11 26.2c5-0.8 10-0.9 15-0.7" fill="none" stroke={highlight} strokeWidth="1.15" />
        </g>
      )}

      {type === 'k' && (
        <g stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 11.6V6M20 8h5" fill="none" stroke={stroke} strokeWidth="1.8" />
          <path
            d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"
            fill={fill}
          />
          <path
            d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 5 10 5 10V37z"
            fill={fill}
          />
          <path
            d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0"
            fill="none"
            stroke={detailStroke}
            strokeWidth="1.1"
          />
          <path d="M10.5 21.5c1.2-3.5 4.5-4.5 7.2-3.5" fill="none" stroke={highlight} strokeWidth="1.2" />
        </g>
      )}
    </svg>
  )
}

/**
 * Josef Hartwig (1923) inspired Bauhaus geometric chess pieces:
 * Pure architectural forms symbolizing each piece's movement vector!
 */
function BauhausPiece({
  type,
  color,
  className,
}: {
  type: PieceSymbol
  color: Color
  className?: string
}) {
  const isWhite = color === 'w'
  const fill = isWhite ? '#F4EEE2' : '#1E212B'
  const accent = isWhite ? '#C49543' : '#D4A853'
  const stroke = isWhite ? '#2C2824' : '#0B0C10'
  const inner = isWhite ? '#2C2824' : '#ECE4D5'

  return (
    <svg
      viewBox="0 0 45 45"
      className={className}
      style={{
        filter: 'drop-shadow(0 2.5px 2.8px rgba(0,0,0,0.4))',
        userSelect: 'none',
        pointerEvents: 'none',
      }}
    >
      {type === 'p' && (
        <g stroke={stroke} strokeWidth="1.6">
          <rect x="14.5" y="21" width="16" height="15" rx="2.5" fill={fill} />
          <circle cx="22.5" cy="14.5" r="4.8" fill={accent} />
        </g>
      )}
      {type === 'r' && (
        <g stroke={stroke} strokeWidth="1.6">
          <rect x="10.5" y="10.5" width="24" height="24" rx="2.5" fill={fill} />
          <path d="M22.5 15v15M15 22.5h15" stroke={inner} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {type === 'n' && (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <path
            d="M11 11h23v11H22v13H11V11z"
            fill={fill}
          />
          <circle cx="17" cy="16.5" r="2.2" fill={accent} stroke="none" />
          <path d="M26 16.5h4" stroke={inner} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {type === 'b' && (
        <g stroke={stroke} strokeWidth="1.6">
          <polygon points="22.5,8.5 36.5,22.5 22.5,36.5 8.5,22.5" fill={fill} />
          <path d="M16.5 16.5l12 12M28.5 16.5l-12 12" stroke={inner} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
      {type === 'q' && (
        <g stroke={stroke} strokeWidth="1.6">
          <rect x="10" y="18" width="25" height="18" rx="3" fill={fill} />
          <circle cx="22.5" cy="14" r="7.5" fill={accent} />
          <circle cx="22.5" cy="14" r="2.6" fill={fill} stroke="none" />
        </g>
      )}
      {type === 'k' && (
        <g stroke={stroke} strokeWidth="1.6">
          <rect x="9.5" y="17" width="26" height="19.5" rx="2.5" fill={fill} />
          <polygon points="22.5,6.5 29,13 22.5,19.5 16,13" fill={accent} />
          <path d="M22.5 22v10M17.5 27h10" stroke={inner} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  )
}
