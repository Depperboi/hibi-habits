import { memo } from 'react'
import type { TimerStatusMap } from '../hooks/timerStatusStore'
import type { ColorPalette, TabId, ThemeMode, TimedHabitId } from '../types/app'
import type { DateKey } from '../types/habit'
import { formatHeaderDate } from '../utils/date'
import { getPaletteDefinition } from '../utils/palettes'
import {
  BackupIcon,
  ChevronDownIcon,
  MoonIcon,
  SunIcon,
  TimerIcon,
  TransFlagSwatchIcon,
} from './Icons'

const SECTION_TITLES: Record<TabId, string> = {
  japanese: 'Japanese Study',
  reading: 'Reading',
  drawing: 'Drawing',
  journaling: 'Journaling',
  voice: 'Voice Training',
}

const TIMED_LABELS: Record<TimedHabitId, string> = {
  japanese: 'Japanese',
  reading: 'Reading',
  drawing: 'Drawing',
  voice: 'Voice',
}

interface TopAppBarProps {
  activeTab: TabId
  todayKey: DateKey
  theme: ThemeMode
  palette: ColorPalette
  timerStatuses: TimerStatusMap
  onToggleTheme: () => void
  onOpenThemePicker: () => void
  onOpenBackup: () => void
  onOpenTodaySummary: () => void
  onSelectTab: (tab: TabId) => void
}

export const TopAppBar = memo(function TopAppBar({
  activeTab,
  todayKey,
  theme,
  palette,
  timerStatuses,
  onToggleTheme,
  onOpenThemePicker,
  onOpenBackup,
  onOpenTodaySummary,
  onSelectTab,
}: TopAppBarProps) {
  const otherActiveTimer = (['japanese', 'reading', 'drawing', 'voice'] as TimedHabitId[]).find(
    (id) =>
      id !== activeTab &&
      (timerStatuses[id] === 'running' || timerStatuses[id] === 'completed'),
  )

  const isTrans = palette === 'trans'
  const paletteDef = getPaletteDefinition(palette)

  return (
    <header
      className={`sticky top-0 z-20 bg-surface safe-pt ${
        isTrans ? '' : 'border-b border-outline-variant/40'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between gap-2 px-4">
        <div className="min-w-0">
          <h1 className="truncate text-[20px] font-semibold leading-tight tracking-tight text-on-surface sm:text-[21px]">
            {SECTION_TITLES[activeTab]}
          </h1>
          <button
            id="today-summary-button"
            type="button"
            onClick={onOpenTodaySummary}
            aria-label="Open Today Summary"
            className="-ml-1 inline-flex items-center gap-0.5 rounded-full px-1 py-0.5 text-xs font-medium text-on-surface-variant active:bg-surface-container"
          >
            <span>{formatHeaderDate(todayKey)}</span>
            <ChevronDownIcon size={13} className="opacity-75" />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {otherActiveTimer && (
            <button
              id="top-active-timer-jump"
              type="button"
              onClick={() => onSelectTab(otherActiveTimer)}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-tertiary-container px-2.5 text-xs font-medium text-on-tertiary-container active:opacity-85"
              aria-label={`Jump to ${TIMED_LABELS[otherActiveTimer]} timer`}
            >
              <TimerIcon size={14} />
              <span>
                {TIMED_LABELS[otherActiveTimer]}
                {timerStatuses[otherActiveTimer] === 'completed' ? ' • Done' : ' • Live'}
              </span>
            </button>
          )}

          <button
            id="backup-modal-button"
            type="button"
            onClick={onOpenBackup}
            aria-label="Backup and restore data"
            title="Backup & Restore"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-low text-on-surface-variant active:bg-surface-high"
          >
            <BackupIcon size={19} />
          </button>

          <button
            id="palette-picker-button"
            type="button"
            onClick={onOpenThemePicker}
            aria-label={`Open color theme picker (current: ${paletteDef.name})`}
            title={`Theme: ${paletteDef.name}`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-low text-on-surface-variant ring-1 ring-outline-variant/60 active:bg-surface-high"
          >
            {isTrans ? (
              <TransFlagSwatchIcon size={19} />
            ) : (
              <span className="inline-flex h-3.5 items-center overflow-hidden rounded-sm border border-black/15">
                <span
                  className="h-full w-2"
                  style={{ backgroundColor: paletteDef.swatches[0] }}
                />
                <span
                  className="h-full w-2"
                  style={{ backgroundColor: paletteDef.swatches[1] }}
                />
                <span
                  className="h-full w-2"
                  style={{ backgroundColor: paletteDef.swatches[2] }}
                />
              </span>
            )}
          </button>

          <button
            id="theme-toggle-button"
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-low text-on-surface-variant active:bg-surface-high"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <SunIcon size={19} /> : <MoonIcon size={19} />}
          </button>
        </div>
      </div>

      {isTrans && <div className="trans-accent-ribbon h-[2.5px] w-full" aria-hidden="true" />}
    </header>
  )
})
