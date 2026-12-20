import { memo, useEffect, useRef, useState } from 'react'
import type { ColorPalette, ThemeMode } from '../types/app'
import type { DateKey } from '../types/habit'
import {
  applyParsedHibiBackup,
  buildCurrentHibiBackup,
  downloadHibiBackupFile,
  parseHibiBackupFile,
  summarizeCurrentHibiData,
  type HibiBackupSummary,
  type ParsedHibiBackup,
} from '../utils/backup'
import { CheckIcon, CloseIcon, DownloadIcon } from './Icons'

interface BackupRestoreModalProps {
  todayKey: DateKey
  onClose: () => void
  onRestored: (theme: ThemeMode | null, palette: ColorPalette | null) => void
}

function SummaryGrid({ summary }: { summary: HibiBackupSummary }) {
  return (
    <div className="grid grid-cols-3 gap-1.5 text-center">
      <div className="rounded-m3-sm border border-outline-variant/35 bg-surface-lowest px-2 py-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
          Japanese
        </p>
        <p className="mt-0.5 text-sm font-semibold text-on-surface tabular-nums">
          {summary.japaneseSessions}
        </p>
      </div>
      <div className="rounded-m3-sm border border-outline-variant/35 bg-surface-lowest px-2 py-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
          Reading
        </p>
        <p className="mt-0.5 text-sm font-semibold text-on-surface tabular-nums">
          {summary.readingSessions}
        </p>
      </div>
      <div className="rounded-m3-sm border border-outline-variant/35 bg-surface-lowest px-2 py-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
          Voice
        </p>
        <p className="mt-0.5 text-sm font-semibold text-on-surface tabular-nums">
          {summary.voiceSessions}
        </p>
      </div>
      <div className="rounded-m3-sm border border-outline-variant/35 bg-surface-lowest px-2 py-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
          Drawing
        </p>
        <p className="mt-0.5 text-sm font-semibold text-on-surface tabular-nums">
          {summary.drawingDays}d
        </p>
      </div>
      <div className="rounded-m3-sm border border-outline-variant/35 bg-surface-lowest px-2 py-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
          Journal
        </p>
        <p className="mt-0.5 text-sm font-semibold text-on-surface tabular-nums">
          {summary.journalingDays}d
        </p>
      </div>
      <div className="rounded-m3-sm border border-outline-variant/35 bg-surface-lowest px-2 py-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
          Kotobashi
        </p>
        <p className="mt-0.5 text-sm font-semibold text-primary tabular-nums">
          {summary.kotobashiCards}
        </p>
      </div>
    </div>
  )
}

export const BackupRestoreModal = memo(function BackupRestoreModal({
  todayKey,
  onClose,
  onRestored,
}: BackupRestoreModalProps) {
  const [currentSummary, setCurrentSummary] = useState<HibiBackupSummary>(() =>
    summarizeCurrentHibiData(todayKey),
  )
  const [pendingImport, setPendingImport] = useState<ParsedHibiBackup | null>(null)
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleDownloadBackup = () => {
    const payload = buildCurrentHibiBackup(todayKey)
    const filename = downloadHibiBackupFile(payload, todayKey)
    setStatusMessage({
      tone: 'success',
      text: `Saved ${filename} to your device Downloads folder.`,
    })
  }

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const parsedJson: unknown = JSON.parse(text)
      const parsed = parseHibiBackupFile(parsedJson, todayKey)
      if (!parsed) {
        setPendingImport(null)
        setStatusMessage({
          tone: 'error',
          text: 'That file does not look like a valid Hibi or Kotobashi JSON backup.',
        })
        return
      }
      setStatusMessage(null)
      setPendingImport(parsed)
    } catch {
      setPendingImport(null)
      setStatusMessage({
        tone: 'error',
        text: 'Could not read that JSON file.',
      })
    }
  }

  const handleConfirmRestore = () => {
    if (!pendingImport) return
    const isKotobashiOnly = pendingImport.kind === 'kotobashi-only'
    const applied = applyParsedHibiBackup(pendingImport)
    setPendingImport(null)
    setCurrentSummary(summarizeCurrentHibiData(todayKey))
    onRestored(applied.theme, applied.palette)
    setStatusMessage({
      tone: 'success',
      text: isKotobashiOnly
        ? 'Kotobashi 3000 progress restored (your other habits were kept).'
        : 'All Hibi habits, streaks, Kotobashi progress, and theme settings restored!',
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Backup and Restore Hibi Data"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-m3-xl border border-outline-variant/50 bg-surface-lowest p-5 pb-7 sm:rounded-m3-xl">
        <div className="flex items-start justify-between gap-2 border-b border-outline-variant/40 pb-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-on-surface">
              Backup &amp; Restore
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Save all 5 habits, streaks, Kotobashi 3000 SRS, and theme to a file before
              reinstalling or switching devices.
            </p>
          </div>
          <button
            id="hibi-backup-close"
            type="button"
            onClick={onClose}
            aria-label="Close backup modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant active:bg-surface-high"
          >
            <CloseIcon size={17} />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {statusMessage && (
            <div
              role="status"
              className={`rounded-m3-md px-3.5 py-2.5 text-xs font-medium ${
                statusMessage.tone === 'success'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-error-container text-on-error-container'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {/* Current Device Summary */}
          <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-3.5 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Saved on this device
            </p>
            <SummaryGrid summary={currentSummary} />
            <p className="text-[11px] text-on-surface-variant">
              Counts show logged sessions (Japanese, Reading, Voice), checked-in days (Drawing,
              Journal), and reviewed cards (Kotobashi).
            </p>
          </section>

          {/* Export */}
          <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-3.5 space-y-2.5">
            <div>
              <h3 className="text-sm font-semibold text-on-surface">1. Export Full Backup</h3>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Downloads a single <span className="font-mono">hibi-backup-{todayKey}.json</span>{' '}
                file with everything in Hibi.
              </p>
            </div>
            <button
              id="hibi-backup-download"
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary active:opacity-90"
            >
              <DownloadIcon size={17} />
              <span>Download Full Backup (.json)</span>
            </button>
          </section>

          {/* Import */}
          <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-3.5 space-y-2.5">
            <div>
              <h3 className="text-sm font-semibold text-on-surface">2. Import / Restore Backup</h3>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Choose a previously exported Hibi backup file to restore all your progress.
              </p>
            </div>

            {!pendingImport ? (
              <button
                id="hibi-backup-pick-file"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-secondary-container px-4 text-sm font-semibold text-on-secondary-container active:opacity-85"
              >
                <span>Choose Backup File (.json)</span>
              </button>
            ) : (
              <div className="space-y-3 rounded-m3-md border border-primary/40 bg-surface-lowest p-3">
                <div>
                  <p className="text-xs font-semibold text-primary">
                    {pendingImport.kind === 'full'
                      ? 'Ready to restore full Hibi backup'
                      : 'Kotobashi-only backup detected'}
                  </p>
                  {pendingImport.exportedAt && (
                    <p className="mt-0.5 text-[11px] text-on-surface-variant">
                      Exported: {new Date(pendingImport.exportedAt).toLocaleString()}
                    </p>
                  )}
                </div>

                <SummaryGrid summary={pendingImport.summary} />

                <p className="text-[11px] text-on-surface-variant">
                  {pendingImport.kind === 'full'
                    ? 'This will replace the current data on this device with the backup above.'
                    : 'This will restore Kotobashi 3000 progress while keeping your other Hibi habits intact.'}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="hibi-backup-cancel-restore"
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-surface-container px-3 text-xs font-semibold text-on-surface active:opacity-85"
                  >
                    Cancel
                  </button>
                  <button
                    id="hibi-backup-confirm-restore"
                    type="button"
                    onClick={handleConfirmRestore}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-3 text-xs font-semibold text-on-primary active:opacity-90"
                  >
                    <CheckIcon size={15} />
                    <span>Restore Now</span>
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              id="hibi-backup-file-input"
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelected}
              className="hidden"
            />
          </section>
        </div>
      </div>
    </div>
  )
})
