import type { PlayerProfile } from '../types/chess.ts'

const STORAGE_KEY = 'caissa_chess_profile_v1'

export const DEFAULT_PROFILE: PlayerProfile = {
  dojoRating: 1200,
  puzzlesSolved: [],
  lessonsCompleted: [],
  openingsDrilled: [],
  gamesPlayed: 0,
  gamesWon: 0,
  streak: 0,
  bestStreak: 0,
  soundEnabled: true,
  boardTheme: 'walnut',
  pieceSet: 'sculpted',
  uiTheme: 'studio',
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PROFILE
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      puzzlesSolved: Array.isArray(parsed.puzzlesSolved) ? parsed.puzzlesSolved : [],
      lessonsCompleted: Array.isArray(parsed.lessonsCompleted) ? parsed.lessonsCompleted : [],
      openingsDrilled: Array.isArray(parsed.openingsDrilled) ? parsed.openingsDrilled : [],
    }
  } catch {
    return DEFAULT_PROFILE
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
  } catch {
    // Ignore quota errors in private browsing
  }
}
