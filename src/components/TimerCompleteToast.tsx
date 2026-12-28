import { memo, useEffect, useState } from 'react'
import type { TabId } from '../types/app'
import { formatDurationCompact } from '../utils/format'
import {
  subscribeTimerCompletions,
  type TimerCompletionNotice,
} from '../utils/timerAlerts'
import { BellIcon, CloseIcon } from './Icons'

interface TimerCompleteToastProps {
  activeTab: TabId
  onSelectTab: (tab: TabId) => void
}

const AUTO_DISMISS_MS = 6500

export const TimerCompleteToast = memo(function TimerCompleteToast({
  activeTab,
  onSelectTab,
}: TimerCompleteToastProps) {
  const [notice, setNotice] = useState<TimerCompletionNotice | null>(null)

  useEffect(() => {
    let dismissTimer: number | null = null

    const unsubscribe = subscribeTimerCompletions((nextNotice) => {
      setNotice(nextNotice)
      if (dismissTimer !== null) {
        window.clearTimeout(dismissTimer)
      }
      dismissTimer = window.setTimeout(() => {
        setNotice((curr) => (curr?.id === nextNotice.id ? null : curr))
      }, AUTO_DISMISS_MS)
    })

    return () => {
      unsubscribe()
      if (dismissTimer !== null) {
        window.clearTimeout(dismissTimer)
      }
    }
  }, [])

  if (!notice) return null

  const isOnOtherTab = activeTab !== notice.habitId

  return (
    <div
      id="hibi-timer-complete-toast"
      role="status"
      aria-live="polite"
      className="fixed top-[68px] left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-2.5 rounded-full border border-primary/35 bg-surface-lowest px-3.5 py-2 text-on-surface"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
          <BellIcon size={14} />
        </span>
        <span className="truncate text-xs font-semibold tabular-nums">
          {notice.habitLabel} done · {formatDurationCompact(notice.durationMs)}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {isOnOtherTab && (
          <button
            id="hibi-timer-toast-open"
            type="button"
            onClick={() => {
              onSelectTab(notice.habitId)
              setNotice(null)
            }}
            className="inline-flex h-7 items-center rounded-full bg-primary px-2.5 text-[11px] font-semibold text-on-primary active:opacity-90"
          >
            Open
          </button>
        )}
        <button
          id="hibi-timer-toast-dismiss"
          type="button"
          onClick={() => setNotice(null)}
          aria-label="Dismiss timer notice"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant active:bg-surface-container"
        >
          <CloseIcon size={14} />
        </button>
      </div>
    </div>
  )
})
