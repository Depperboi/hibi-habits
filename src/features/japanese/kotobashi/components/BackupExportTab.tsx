import { memo, useMemo, useRef, useState } from 'react'
import { CheckIcon, DownloadIcon, ResetIcon } from '../../../../components/Icons'
import type { DateKey } from '../../../../types/habit'
import { exToHtmlString } from '../linguistics'
import type { KotobashiCard, KotobashiDataset, KotobashiPersistedState } from '../types'

interface BackupExportTabProps {
  dataset: KotobashiDataset
  state: KotobashiPersistedState
  todayKey: DateKey
  onLogFlashcardSession: (minutes: number, note?: string) => void
  onClearSitting: () => void
  onRestoreBackup: (raw: unknown) => boolean
  onResetProgress: () => void
  onToast: (message: string) => void
}

function downloadBlob(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`
}

function estimateSittingMinutes(state: KotobashiPersistedState): number {
  const { sittingCount, sittingStartedAt, sittingLastReviewAt } = state.session
  if (sittingCount <= 0) return 5
  if (sittingStartedAt && sittingLastReviewAt && sittingLastReviewAt > sittingStartedAt) {
    const mins = Math.round((sittingLastReviewAt - sittingStartedAt) / 60_000)
    return Math.max(1, Math.min(180, mins))
  }
  return Math.max(1, Math.min(60, Math.round(sittingCount / 4)))
}

export const BackupExportTab = memo(function BackupExportTab({
  dataset,
  state,
  todayKey,
  onLogFlashcardSession,
  onClearSitting,
  onRestoreBackup,
  onResetProgress,
  onToast,
}: BackupExportTabProps) {
  const suggestedMinutes = estimateSittingMinutes(state)
  const [customMinutes, setCustomMinutes] = useState<number | null>(null)
  const [customNote, setCustomNote] = useState('')
  const [exportScope, setExportScope] = useState('all')
  const [confirmReset, setConfirmReset] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const minutesToLog = customMinutes ?? suggestedMinutes
  const defaultNote =
    state.session.sittingCount > 0
      ? `Kotobashi 3000 (${state.session.sittingCount} kart)`
      : state.todayCount > 0
        ? `Kotobashi 3000 (${state.todayCount} kart)`
        : 'Kotobashi 3000 flashcards'

  const scopedCards = useMemo<KotobashiCard[]>(() => {
    const starredSet = new Set(state.starred)
    if (exportScope === 'all') return dataset.cards
    if (exportScope === 'set1') return dataset.cards.filter((c) => c.setNum === 1)
    if (exportScope === 'set2') return dataset.cards.filter((c) => c.setNum === 2)
    if (exportScope === 'set3') return dataset.cards.filter((c) => c.setNum === 3)
    if (exportScope === 'starred') return dataset.cards.filter((c) => starredSet.has(c.id))
    if (exportScope === 'mastered') {
      return dataset.cards.filter((c) => Boolean(state.srs[String(c.id)]?.mastered))
    }
    if (exportScope.startsWith('d')) {
      const deckId = Number(exportScope.slice(1))
      return dataset.cards.filter((c) => c.deck === deckId)
    }
    return dataset.cards
  }, [dataset.cards, exportScope, state.srs, state.starred])

  const handleLogSitting = () => {
    const safeMinutes = Math.max(1, Math.min(720, Math.round(minutesToLog)))
    const note = customNote.trim() || defaultNote
    onLogFlashcardSession(safeMinutes, note)
    onClearSitting()
    setCustomMinutes(null)
    setCustomNote('')
    onToast(`${safeMinutes} dk Japanese Study günlüğüne kaydedildi`)
  }

  const handleDownloadBackup = () => {
    const payload = {
      version: 'kotobashi-3000-v3',
      exportedAt: new Date().toISOString(),
      srs: state.srs,
      starred: state.starred,
      xp: state.xp,
      todayDate: state.todayDate,
      todayCount: state.todayCount,
      prefs: state.prefs,
      session: state.session,
    }
    downloadBlob(
      `kotobashi_3000_ilerleme_${todayKey}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    )
    onToast('SRS ilerleme yedeği indirildi')
  }

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const parsed: unknown = JSON.parse(text)
      const ok = onRestoreBackup(parsed)
      if (ok) {
        onToast('Kotobashi ilerleme yedeği geri yüklendi')
      } else {
        onToast('Geçersiz yedek dosyası (srs alanı bulunamadı)')
      }
    } catch {
      onToast('JSON dosyası okunamadı')
    }
  }

  const handleExportTsv = () => {
    if (scopedCards.length === 0) {
      onToast('Bu kapsamda dışa aktarılacak kart yok')
      return
    }
    const cleanField = (s: string) => s.replace(/[\t\r\n]+/g, ' ').trim()
    const lines = scopedCards.map((c) => {
      const tags = `kotobashi set${c.setNum} d${c.deck} ${c.level} ${c.pos}`
      return [
        cleanField(c.jp),
        cleanField(c.kana),
        cleanField(c.trRead),
        cleanField(c.romaji),
        cleanField(c.tr),
        cleanField(c.posTr),
        cleanField(c.level),
        cleanField(c.tip),
        cleanField(exToHtmlString(c.exJp)),
        cleanField(c.exTr),
        tags,
      ].join('\t')
    })
    downloadBlob(
      `kotobashi_3000_${exportScope}_${todayKey}.tsv`,
      lines.join('\n'),
      'text/tab-separated-values;charset=utf-8',
    )
    onToast(`${scopedCards.length} kart Anki (.tsv) olarak indirildi`)
  }

  const handleExportCsv = () => {
    if (scopedCards.length === 0) {
      onToast('Bu kapsamda dışa aktarılacak kart yok')
      return
    }
    const header = [
      'ID',
      'Set',
      'Deste',
      'Japonca',
      'Kana',
      'TR Okunuş',
      'Romaji',
      'Türkçe',
      'Tür',
      'JLPT',
      'Türkçe Köprü',
      'Örnek (JP)',
      'Örnek (TR)',
    ]
    const rows = scopedCards.map((c) =>
      [
        c.id,
        c.setNum,
        c.deck,
        c.jp,
        c.kana,
        c.trRead,
        c.romaji,
        c.tr,
        c.posTr,
        c.level,
        c.tip,
        c.exPlain,
        c.exTr,
      ]
        .map(csvCell)
        .join(','),
    )
    downloadBlob(
      `kotobashi_3000_${exportScope}_${todayKey}.csv`,
      `\uFEFF${[header.map(csvCell).join(','), ...rows].join('\n')}`,
      'text/csv;charset=utf-8',
    )
    onToast(`${scopedCards.length} kart Excel (.csv) olarak indirildi`)
  }

  const handleExportJson = () => {
    if (scopedCards.length === 0) {
      onToast('Bu kapsamda dışa aktarılacak kart yok')
      return
    }
    const payload = scopedCards.map((c) => ({
      id: c.id,
      set: c.setNum,
      deck: c.deck,
      jp: c.jp,
      kana: c.kana,
      trRead: c.trRead,
      romaji: c.romaji,
      tr: c.tr,
      pos: c.pos,
      level: c.level,
      tip: c.tip,
      exJp: c.exJp,
      exTr: c.exTr,
    }))
    downloadBlob(
      `kotobashi_3000_${exportScope}_${todayKey}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    )
    onToast(`${scopedCards.length} kart JSON olarak indirildi`)
  }

  const reviewedTotal = Object.keys(state.srs).length

  return (
    <div className="space-y-3">
      {/* Log Flashcard Sitting to Hibi Japanese Study */}
      <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              Hibi Japanese Study Entegrasyonu
            </p>
            <h3 className="mt-0.5 text-base font-semibold text-on-surface">
              Oturumu Günlüğe Kaydet
            </h3>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Kart oturumunu tek dokunuşla Japanese Study serisine ve günlük çalışma geçmişine ekle.
            </p>
          </div>
          {state.session.sittingCount > 0 && (
            <span className="shrink-0 rounded-full bg-primary-container px-2.5 py-1 text-xs font-semibold text-on-primary-container tabular-nums">
              {state.session.sittingCount} kart
            </span>
          )}
        </div>

        <div className="mt-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 rounded-m3-md border border-outline-variant/45 bg-surface-lowest px-3 py-2">
            <span className="text-xs font-medium text-on-surface-variant">Süre (dakika)</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCustomMinutes(Math.max(1, minutesToLog - 5))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-sm font-semibold text-on-surface active:opacity-80"
                aria-label="5 dakika azalt"
              >
                −
              </button>
              <input
                id="kotobashi-log-minutes"
                type="number"
                min={1}
                max={720}
                value={minutesToLog}
                onChange={(e) => {
                  const val = Number(e.target.value)
                  setCustomMinutes(Number.isFinite(val) ? Math.max(1, Math.min(720, val)) : 1)
                }}
                aria-label="Kaydedilecek dakika"
                className="h-8 w-16 rounded-m3-sm border border-outline-variant/70 bg-surface-low text-center text-sm font-semibold text-on-surface tabular-nums focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCustomMinutes(Math.min(720, minutesToLog + 5))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-sm font-semibold text-on-surface active:opacity-80"
                aria-label="5 dakika artır"
              >
                +
              </button>
            </div>
          </div>

          <input
            id="kotobashi-log-note"
            type="text"
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder={defaultNote}
            className="h-10 w-full rounded-m3-md border border-outline-variant/70 bg-surface-lowest px-3 text-xs text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none"
          />

          <button
            id="kotobashi-log-study-btn"
            type="button"
            onClick={handleLogSitting}
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary active:opacity-90"
          >
            <CheckIcon size={16} />
            <span>Japanese Study&apos;ye Kaydet ({minutesToLog} dk)</span>
          </button>
        </div>
      </section>

      {/* SRS Backup & Restore */}
      <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-4">
        <h3 className="text-base font-semibold text-on-surface">SRS İlerleme Yedeği</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">
          Tüm kart konumu, SRS aralıkları ve yıldızlar her dokunuşta yerel depolamaya kaydedilir.
          Eski <span className="font-mono">kotobashi_3000.html</span> yedek JSON dosyalarını da
          doğrudan buraya yükleyebilirsin.
        </p>

        <div className="mt-3 grid grid-cols-3 gap-2 rounded-m3-md bg-surface-lowest p-2.5 text-center border border-outline-variant/35">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-on-surface-variant">Görülen</p>
            <p className="text-sm font-semibold text-on-surface tabular-nums">{reviewedTotal}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-on-surface-variant">Yıldızlı</p>
            <p className="text-sm font-semibold text-on-surface tabular-nums">
              {state.starred.length}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-on-surface-variant">XP</p>
            <p className="text-sm font-semibold text-primary tabular-nums">{state.xp}</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            id="kotobashi-backup-download"
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-secondary-container px-3 text-xs font-semibold text-on-secondary-container active:opacity-85"
          >
            <DownloadIcon size={15} />
            <span>Yedek İndir (.json)</span>
          </button>
          <button
            id="kotobashi-backup-upload-btn"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface-lowest px-3 text-xs font-semibold text-on-surface active:bg-surface-container"
          >
            <span>Yedek Yükle (.json)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFile}
            className="hidden"
          />
        </div>
      </section>

      {/* Deck Export (Anki / Excel / JSON) */}
      <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-on-surface">Kartları Dışa Aktar</h3>
          <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
            {scopedCards.length} kart
          </span>
        </div>
        <p className="mt-0.5 text-xs text-on-surface-variant">
          Anki (furigana HTML&apos;li TSV), Excel (UTF-8 CSV) veya ham JSON olarak indir.
        </p>

        <select
          id="kotobashi-export-scope"
          aria-label="Dışa aktarma kapsamı"
          value={exportScope}
          onChange={(e) => setExportScope(e.target.value)}
          className="mt-3 h-10 w-full rounded-m3-md border border-outline-variant/70 bg-surface-lowest px-3 text-xs font-medium text-on-surface focus:border-primary focus:outline-none"
        >
          <option value="all">Tüm 3000 Kelime</option>
          <option value="set3">Set 3 (2001–3000)</option>
          <option value="set2">Set 2 (1001–2000)</option>
          <option value="set1">Set 1 (1–1000)</option>
          <option value="starred">Yıldızlı Kartlar ({state.starred.length})</option>
          <option value="mastered">Ustalaşılan Kartlar</option>
          {dataset.decks.map((d) => (
            <option key={d.id} value={`d${d.id}`}>
              D{d.id}: {d.title}
            </option>
          ))}
        </select>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleExportTsv}
            className="inline-flex h-10 items-center justify-center rounded-full bg-surface-container px-2.5 text-xs font-semibold text-on-surface active:opacity-85"
          >
            Anki .tsv
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-10 items-center justify-center rounded-full bg-surface-container px-2.5 text-xs font-semibold text-on-surface active:opacity-85"
          >
            Excel .csv
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex h-10 items-center justify-center rounded-full bg-surface-container px-2.5 text-xs font-semibold text-on-surface active:opacity-85"
          >
            JSON
          </button>
        </div>
      </section>

      {/* Safe 2-Step Reset */}
      <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-on-surface">Kotobashi İlerlemesini Sıfırla</h3>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Hibi çalışma günlüğün ve serin etkilenmez; yalnızca SRS kutuları ve yıldızlar temizlenir.
            </p>
          </div>
        </div>

        {!confirmReset ? (
          <button
            id="kotobashi-reset-trigger"
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-outline-variant px-3.5 text-xs font-semibold text-danger active:bg-surface-container"
          >
            <ResetIcon size={14} />
            <span>İlerlemeyi Sıfırla</span>
          </button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-m3-md border border-danger/35 bg-surface-lowest p-3">
            <p className="w-full text-xs font-medium text-danger">
              Emin misin? Önce JSON yedeği indirmen önerilir.
            </p>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="inline-flex h-9 items-center rounded-full bg-surface-container px-3.5 text-xs font-semibold text-on-surface active:opacity-85"
            >
              Vazgeç
            </button>
            <button
              id="kotobashi-reset-confirm"
              type="button"
              onClick={() => {
                onResetProgress()
                setConfirmReset(false)
                onToast('Kotobashi SRS ilerlemesi sıfırlandı')
              }}
              className="inline-flex h-9 items-center rounded-full bg-danger px-3.5 text-xs font-semibold text-white active:opacity-85"
            >
              Evet, Sıfırla
            </button>
          </div>
        )}
      </section>
    </div>
  )
})
