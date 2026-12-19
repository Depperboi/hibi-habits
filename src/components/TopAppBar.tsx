import { memo } from 'react'
import type { TimerStatusMap } from '../hooks/timerStatusStore'
import type { TabId, ThemeMode, TimedHabitId } from '../types/app'
import type { DateKey } from '../types/habit'
import { formatHeaderDate } from '../utils/date'
import { MoonIcon, SunIcon, TimerIcon } from './Icons'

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
  timerStatuses: TimerStatusMap
  onToggleTheme: () => void
  onSelectTab: (tab: TabId) => void
}

export const TopAppBar = memo(function TopAppBar({
  activeTab,
  todayKey,
  theme,
  timerStatuses,
  onToggleTheme,
  onSelectTab,
}: TopAppBarProps) {
  const otherActiveTimer = (['japanese', 'reading', 'drawing', 'voice'] as TimedHabitId[]).find(
    (id) =>
      id !== activeTab &&
      (timerStatuses[id] === 'running' || timerStatuses[id] === 'completed'),
  )

  return (
    <header className="sticky top-0 z-20 border-b border-outline-variant/40 bg-surface safe-pt">
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between gap-2 px-4">
        <div className="min-w-0">
          <h1 className="truncate text-[21px] font-semibold leading-tight tracking-tight text-on-surface">
            {SECTION_TITLES[activeTab]}
          </h1>
          <p className="text-xs font-medium text-on-surface-variant">
            {formatHeaderDate(todayKey)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {otherActiveTimer && (
            <button
              id="top-active-timer-jump"
              type="button"
              onClick={() => onSelectTab(otherActiveTimer)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-tertiary-container px-3 text-xs font-medium text-on-tertiary-container active:opacity-85"
              aria-label={`Jump to ${TIMED_LABELS[otherActiveTimer]} timer`}
            >
              <TimerIcon size={15} />
              <span>
                {TIMED_LABELS[otherActiveTimer]}
                {timerStatuses[otherActiveTimer] === 'completed' ? ' • Done' : ' • Live'}
              </span>
            </button>
          )}

          <button
            id="theme-toggle-button"
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface-low text-on-surface-variant active:bg-surface-high"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <SunIcon size={20} /> : <MoonIcon size={20} />}
          </button>
        </div>
      </div>
    </header>
  )
})
