import { memo } from 'react'
import type { TimerStatusMap } from '../hooks/timerStatusStore'
import type { TabId, TimedHabitId } from '../types/app'
import {
  DrawingIcon,
  JapaneseIcon,
  JournalingIcon,
  ReadingIcon,
  VoiceIcon,
} from './Icons'

interface BottomNavProps {
  activeTab: TabId
  timerStatuses: TimerStatusMap
  onSelectTab: (tab: TabId) => void
}

interface NavDestination {
  id: TabId
  label: string
  timedId?: TimedHabitId
}

const DESTINATIONS: NavDestination[] = [
  { id: 'japanese', label: 'Japanese', timedId: 'japanese' },
  { id: 'reading', label: 'Reading', timedId: 'reading' },
  { id: 'drawing', label: 'Drawing', timedId: 'drawing' },
  { id: 'journaling', label: 'Journal' },
  { id: 'voice', label: 'Voice', timedId: 'voice' },
]

function renderIcon(id: TabId, filled: boolean) {
  switch (id) {
    case 'japanese':
      return <JapaneseIcon size={22} filled={filled} />
    case 'reading':
      return <ReadingIcon size={22} filled={filled} />
    case 'drawing':
      return <DrawingIcon size={22} filled={filled} />
    case 'journaling':
      return <JournalingIcon size={22} filled={filled} />
    case 'voice':
      return <VoiceIcon size={22} filled={filled} />
  }
}

export const BottomNav = memo(function BottomNav({
  activeTab,
  timerStatuses,
  onSelectTab,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant/50 bg-surface-container safe-pb"
    >
      <div className="mx-auto grid h-[72px] max-w-lg grid-cols-5">
        {DESTINATIONS.map((item) => {
          const isActive = activeTab === item.id
          const timerStatus = item.timedId ? timerStatuses[item.timedId] : 'idle'
          const showBadge = timerStatus === 'running' || timerStatus === 'completed'

          return (
            <button
              key={item.id}
              id={`nav-tab-${item.id}`}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-1 px-0.5 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
            >
              <span
                className={`relative flex h-8 w-14 items-center justify-center rounded-full ${
                  isActive
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'text-on-surface-variant'
                }`}
              >
                {renderIcon(item.id, isActive)}
                {showBadge && (
                  <span
                    className={`absolute right-2.5 top-1 h-2 w-2 rounded-full ${
                      timerStatus === 'completed' ? 'bg-primary' : 'bg-tertiary'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </span>
              <span
                className={`text-[11px] leading-none tracking-[0.01em] sm:text-xs ${
                  isActive ? 'font-semibold text-on-surface' : 'font-medium text-on-surface-variant'
                }`}
              >
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
})
