import { memo, useEffect } from 'react'
import type { ColorPalette, ThemeMode } from '../types/app'
import { PALETTE_LIST, type PaletteDefinition } from '../utils/palettes'
import { CheckIcon, CloseIcon, MoonIcon, SunIcon, TransFlagSwatchIcon } from './Icons'

interface ThemePickerModalProps {
  theme: ThemeMode
  palette: ColorPalette
  onSelectTheme: (theme: ThemeMode) => void
  onSelectPalette: (palette: ColorPalette) => void
  onClose: () => void
}

function PalettePreviewSwatch({ def }: { def: PaletteDefinition }) {
  if (def.id === 'trans') {
    return <TransFlagSwatchIcon size={28} />
  }
  return (
    <span className="inline-flex h-5 items-center overflow-hidden rounded-md border border-black/15">
      <span className="h-full w-3" style={{ backgroundColor: def.swatches[0] }} />
      <span className="h-full w-3" style={{ backgroundColor: def.swatches[1] }} />
      <span className="h-full w-3" style={{ backgroundColor: def.swatches[2] }} />
    </span>
  )
}

export const ThemePickerModal = memo(function ThemePickerModal({
  theme,
  palette,
  onSelectTheme,
  onSelectPalette,
  onClose,
}: ThemePickerModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Theme and color palette picker"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="max-h-[86dvh] w-full max-w-lg overflow-y-auto rounded-t-m3-xl border border-outline-variant/50 bg-surface-lowest p-5 pb-7 sm:rounded-m3-xl">
        <div className="flex items-start justify-between gap-2 border-b border-outline-variant/40 pb-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-on-surface">
              Theme &amp; Colors
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Pick a color palette and Light or AMOLED Dark mode.
            </p>
          </div>
          <button
            id="theme-picker-close"
            type="button"
            onClick={onClose}
            aria-label="Close theme picker"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant active:bg-surface-high"
          >
            <CloseIcon size={17} />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Light / Dark Segmented Mode */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Appearance
            </p>
            <div className="grid grid-cols-2 gap-1.5 rounded-full border border-outline-variant/60 bg-surface-container p-1">
              <button
                id="theme-mode-light"
                type="button"
                onClick={() => onSelectTheme('light')}
                aria-pressed={theme === 'light'}
                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-semibold ${
                  theme === 'light'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant active:bg-surface-high'
                }`}
              >
                <SunIcon size={16} />
                <span>Light</span>
              </button>
              <button
                id="theme-mode-dark"
                type="button"
                onClick={() => onSelectTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-semibold ${
                  theme === 'dark'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant active:bg-surface-high'
                }`}
              >
                <MoonIcon size={16} />
                <span>AMOLED Dark</span>
              </button>
            </div>
          </div>

          {/* 6 Curated Palettes Grid */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Color Palette
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {PALETTE_LIST.map((item) => {
                const selected = palette === item.id
                return (
                  <button
                    key={item.id}
                    id={`palette-option-${item.id}`}
                    type="button"
                    onClick={() => onSelectPalette(item.id)}
                    aria-pressed={selected}
                    className={`flex flex-col items-start gap-2 rounded-m3-lg border p-3 text-left transition-colors active:opacity-85 ${
                      selected
                        ? 'border-primary bg-primary-container/45 ring-1 ring-primary/40'
                        : 'border-outline-variant/50 bg-surface-low'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <PalettePreviewSwatch def={item} />
                      {selected && (
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-on-primary">
                          <CheckIcon size={12} />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface">{item.name}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-on-surface-variant">
                        {item.tagline}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
})
