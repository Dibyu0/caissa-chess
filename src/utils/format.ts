import type { TimeControl, TimeControlId } from '../types/chess.ts'

export const TIME_CONTROLS: Record<TimeControlId, TimeControl> = {
  bullet: { id: 'bullet', label: '1+0', category: 'Bullet', initialSeconds: 60, incrementSeconds: 0 },
  blitz: { id: 'blitz', label: '3+2', category: 'Blitz', initialSeconds: 180, incrementSeconds: 2 },
  rapid: { id: 'rapid', label: '10+0', category: 'Rapid', initialSeconds: 600, incrementSeconds: 0 },
  classical: { id: 'classical', label: '15+10', category: 'Classical', initialSeconds: 900, incrementSeconds: 10 },
  unlimited: { id: 'unlimited', label: 'Zen', category: 'Unlimited', initialSeconds: 0, incrementSeconds: 0 },
}

export function formatEvalScore(scoreCp: number, mateIn?: number): string {
  if (mateIn !== undefined) {
    return `${mateIn > 0 ? '+' : '-'}M${Math.abs(mateIn)}`
  }
  const pawns = scoreCp / 100
  if (Math.abs(pawns) < 0.05) return '0.0'
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`
}
