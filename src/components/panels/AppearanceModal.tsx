import { Moon, Sun, Volume2, VolumeX, X } from 'lucide-react'
import type { BoardThemeId, PieceSetId, UiTheme } from '../../types/chess.ts'
import { PieceSVG } from '../pieces/PieceSVG.tsx'

interface AppearanceModalProps {
  open: boolean
  onClose: () => void
  uiTheme: UiTheme
  boardTheme: BoardThemeId
  pieceSet: PieceSetId
  soundEnabled: boolean
  onChangeUiTheme: (t: UiTheme) => void
  onChangeBoardTheme: (t: BoardThemeId) => void
  onChangePieceSet: (p: PieceSetId) => void
  onToggleSound: () => void
}

const BOARD_THEMES: { id: BoardThemeId; name: string; light: string; dark: string }[] = [
  { id: 'walnut', name: 'Smoked Walnut', light: '#D8C3A5', dark: '#8B6547' },
  { id: 'marble', name: 'Carrara Slate', light: '#E3E1DB', dark: '#636D7A' },
  { id: 'cedar', name: 'Kyoto Moss', light: '#DCE2D5', dark: '#54705D' },
  { id: 'obsidian', name: 'Obsidian Brass', light: '#474D5C', dark: '#282C36' },
]

const PIECE_SETS: { id: PieceSetId; name: string; desc: string }[] = [
  { id: 'sculpted', name: 'Sculpted Staunton', desc: 'Ivory & obsidian gradients' },
  { id: 'bauhaus', name: 'Bauhaus 1923', desc: 'Hartwig geometric forms' },
  { id: 'classic', name: 'Tournament Serif', desc: 'Crisp high-contrast ink' },
]

export function AppearanceModal({
  open,
  onClose,
  uiTheme,
  boardTheme,
  pieceSet,
  soundEnabled,
  onChangeUiTheme,
  onChangeBoardTheme,
  onChangePieceSet,
  onToggleSound,
}: AppearanceModalProps) {
  if (!open) return null

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="appearance-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>Atelier & Board Craft</h3>
            <p>Customize tactile materials, piece geometry, and acoustic feedback.</p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-section">
          <span className="eyebrow">Atmosphere</span>
          <div className="segmented-two">
            <button
              type="button"
              className={`seg-btn ${uiTheme === 'studio' ? 'active' : ''}`}
              onClick={() => onChangeUiTheme('studio')}
            >
              <Moon size={15} /> Studio Carbon (Dark)
            </button>
            <button
              type="button"
              className={`seg-btn ${uiTheme === 'atelier' ? 'active' : ''}`}
              onClick={() => onChangeUiTheme('atelier')}
            >
              <Sun size={15} /> Daylight Atelier (Light)
            </button>
          </div>
        </div>

        <div className="modal-section">
          <span className="eyebrow">Board Surface Material</span>
          <div className="swatch-grid">
            {BOARD_THEMES.map((bt) => (
              <button
                key={bt.id}
                type="button"
                className={`board-swatch ${boardTheme === bt.id ? 'active' : ''}`}
                onClick={() => onChangeBoardTheme(bt.id)}
              >
                <div className="swatch-preview">
                  <span style={{ background: bt.light }} />
                  <span style={{ background: bt.dark }} />
                  <span style={{ background: bt.dark }} />
                  <span style={{ background: bt.light }} />
                </div>
                <span>{bt.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="modal-section">
          <span className="eyebrow">Piece Architecture</span>
          <div className="piece-set-grid">
            {PIECE_SETS.map((ps) => (
              <button
                key={ps.id}
                type="button"
                className={`piece-set-card ${pieceSet === ps.id ? 'active' : ''}`}
                onClick={() => onChangePieceSet(ps.id)}
              >
                <div className="piece-preview-pair">
                  <PieceSVG type="n" color="w" pieceSet={ps.id} className="preview-piece-svg" />
                  <PieceSVG type="q" color="b" pieceSet={ps.id} className="preview-piece-svg" />
                </div>
                <strong>{ps.name}</strong>
                <span>{ps.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="modal-section row-between">
          <div>
            <span className="eyebrow">Tactile Walnut Acoustics</span>
            <p className="muted-sm">Procedural Web Audio wooden knocks & tactical chimes</p>
          </div>
          <button type="button" className="btn-secondary" onClick={onToggleSound}>
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {soundEnabled ? 'Enabled' : 'Muted'}
          </button>
        </div>
      </div>
    </div>
  )
}
