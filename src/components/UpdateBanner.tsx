import { memo, useState } from 'react'
import { applyServiceWorkerUpdate, useServiceWorkerUpdate } from '../utils/swUpdater'
import { CloseIcon } from './Icons'

export const UpdateBanner = memo(function UpdateBanner() {
  const updateAvailable = useServiceWorkerUpdate()
  const [dismissed, setDismissed] = useState(false)

  if (!updateAvailable || dismissed) return null

  return (
    <div
      id="hibi-update-banner"
      role="status"
      aria-live="polite"
      className="fixed bottom-[82px] left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-2.5 rounded-full border border-outline-variant/60 bg-on-surface px-4 py-2 text-surface"
    >
      <span className="truncate text-xs font-medium">New Hibi update ready</span>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          id="hibi-sw-refresh-btn"
          type="button"
          onClick={applyServiceWorkerUpdate}
          className="inline-flex h-8 items-center rounded-full bg-primary px-3 text-xs font-semibold text-on-primary active:opacity-90"
        >
          Refresh
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss update banner"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-surface/75 active:opacity-80"
        >
          <CloseIcon size={14} />
        </button>
      </div>
    </div>
  )
})
