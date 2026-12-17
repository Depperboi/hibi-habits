import { memo, useCallback, useEffect, useRef, useState } from 'react'
import {
  BoltIcon,
  BridgeIcon,
  CardsIcon,
  DownloadIcon,
  SearchIcon,
} from '../../../components/Icons'
import type { CapturedTimerSession } from '../../../hooks/useAccurateTimer'
import type { DateKey } from '../../../types/habit'
import { BridgeLabTab } from './components/BridgeLabTab'
import { BackupExportTab } from './components/BackupExportTab'
import { CardDetailModal } from './components/CardDetailModal'
import { DictionaryTab } from './components/DictionaryTab'
import { KotobashiMiniTimerBar } from './components/KotobashiMiniTimerBar'
import { SpeedQuizTab } from './components/SpeedQuizTab'
import { StudyFlashcardsTab } from './components/StudyFlashcardsTab'
import { getCachedKotobashiDataset, loadKotobashiDataset } from './dataset'
import type { KotobashiCard, KotobashiDataset, KotobashiSection } from './types'
import { useKotobashiState } from './useKotobashiState'

interface KotobashiStudioProps {
  todayKey: DateKey
  onSaveTimerSession: (session: CapturedTimerSession, note?: string) => void
  onLogFlashcardSession: (minutes: number, note?: string) => void
}

interface SectionDef {
  id: KotobashiSection
  label: string
}

const SECTIONS: readonly SectionDef[] = [
  { id: 'cards', label: 'Kartlar' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'bridge', label: 'Köprü' },
  { id: 'dict', label: 'Sözlük' },
  { id: 'backup', label: 'Yedek' },
]

function renderSectionIcon(section: KotobashiSection) {
  switch (section) {
    case 'cards':
      return <CardsIcon size={15} />
    case 'quiz':
      return <BoltIcon size={15} />
    case 'bridge':
      return <BridgeIcon size={15} />
    case 'dict':
      return <SearchIcon size={15} />
    case 'backup':
      return <DownloadIcon size={15} />
  }
}

export const KotobashiStudio = memo(function KotobashiStudio({
  todayKey,
  onSaveTimerSession,
  onLogFlashcardSession,
}: KotobashiStudioProps) {
  const [dataset, setDataset] = useState<KotobashiDataset | null>(() =>
    getCachedKotobashiDataset(),
  )
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [modalCardId, setModalCardId] = useState<number | null>(null)
  const [activeKanjiFilter, setActiveKanjiFilter] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const {
    state,
    starredSet,
    stats,
    nowMs,
    canUndo,
    updatePrefs,
    updateSession,
    selectDeck,
    toggleStar,
    ensureStarred,
    addXp,
    rateCard,
    undoLastRating,
    clearSittingCounter,
    restoreFromBackup,
    resetAllProgress,
  } = useKotobashiState(todayKey)

  useEffect(() => {
    if (dataset) return
    let active = true
    loadKotobashiDataset()
      .then((loaded) => {
        if (active) setDataset(loaded)
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Veri seti yüklenemedi')
        }
      })
    return () => {
      active = false
    }
  }, [dataset, reloadNonce])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, 2400)
  }, [])

  const activeSection = state.prefs.activeSection

  const handleOpenKanji = useCallback(
    (kanji: string) => {
      setActiveKanjiFilter(kanji)
      updatePrefs({ activeSection: 'dict' })
    },
    [updatePrefs],
  )

  const handleStudyCard = useCallback(
    (card: KotobashiCard) => {
      setModalCardId(null)
      selectDeck(`d${card.deck}`, card.id)
      updatePrefs({ activeSection: 'cards' })
      showToast(`Deste ${card.deck} · ${card.jp} kartına geçildi`)
    },
    [selectDeck, updatePrefs, showToast],
  )

  const handleJumpToDeck30 = useCallback(() => {
    selectDeck('d30', null)
    updatePrefs({ activeSection: 'cards' })
    showToast('Deste 30 (Yojijukugo & Atasözleri) açıldı')
  }, [selectDeck, updatePrefs, showToast])

  const handleCloseModal = useCallback(() => {
    setModalCardId(null)
  }, [])

  const handleClearKanjiFilter = useCallback(() => {
    setActiveKanjiFilter(null)
  }, [])

  const handleModalToggleStar = useCallback(
    (cardId: number) => {
      const nowStarred = toggleStar(cardId)
      showToast(nowStarred ? 'Yıldızlılara eklendi' : 'Yıldızlılardan çıkarıldı')
    },
    [toggleStar, showToast],
  )

  const modalCard = dataset && modalCardId !== null ? dataset.cardById[modalCardId] ?? null : null

  return (
    <div className="space-y-3">
      {/* Studio Overview Header */}
      <section className="rounded-m3-xl border border-outline-variant/45 bg-surface-low p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="jp-font flex h-10 w-10 shrink-0 items-center justify-center rounded-m3-md bg-primary text-lg font-bold text-on-primary">
              橋
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold tracking-tight text-on-surface">
                Kotobashi 3000
              </h2>
              <p className="truncate text-xs text-on-surface-variant">
                Offline Türkçe ↔ Japonca · 30 Deste
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-secondary-container px-2.5 py-1 text-[11px] font-semibold text-on-secondary-container tabular-nums">
            {stats.xp} XP
          </span>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1.5">
          <div className="rounded-m3-md bg-surface-lowest px-2 py-2 text-center border border-outline-variant/35">
            <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
              Usta
            </p>
            <p className="mt-0.5 text-sm font-semibold text-primary tabular-nums">
              {stats.masteredCount}
              <span className="text-[10px] font-normal text-on-surface-variant">/3k</span>
            </p>
          </div>
          <div className="rounded-m3-md bg-surface-lowest px-2 py-2 text-center border border-outline-variant/35">
            <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
              Bugün
            </p>
            <p className="mt-0.5 text-sm font-semibold text-on-surface tabular-nums">
              {stats.todayCount}
            </p>
          </div>
          <div className="rounded-m3-md bg-surface-lowest px-2 py-2 text-center border border-outline-variant/35">
            <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
              Bekleyen
            </p>
            <p
              className={`mt-0.5 text-sm font-semibold tabular-nums ${
                stats.dueCount > 0 ? 'text-tertiary' : 'text-on-surface'
              }`}
            >
              {stats.dueCount}
            </p>
          </div>
          <div className="rounded-m3-md bg-surface-lowest px-2 py-2 text-center border border-outline-variant/35">
            <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
              Yıldız
            </p>
            <p className="mt-0.5 text-sm font-semibold text-on-surface tabular-nums">
              {stats.starredCount}
            </p>
          </div>
        </div>
      </section>

      {/* Shared Live Japanese Study Timer Quick Bar */}
      <KotobashiMiniTimerBar
        sittingCount={stats.sittingCount}
        onSaveTimerSession={onSaveTimerSession}
        onToast={showToast}
      />

      {/* 5-Tab Studio Switcher */}
      <nav
        aria-label="Kotobashi bölümleri"
        className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5"
      >
        {SECTIONS.map((sec) => {
          const active = activeSection === sec.id
          return (
            <button
              key={sec.id}
              id={`kotobashi-tab-${sec.id}`}
              type="button"
              onClick={() => updatePrefs({ activeSection: sec.id })}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex h-10 shrink-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant active:bg-surface-high'
              }`}
            >
              {renderSectionIcon(sec.id)}
              <span>{sec.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Dataset Loading / Error / Active Content */}
      {loadError ? (
        <div className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-6 text-center">
          <p className="text-sm font-semibold text-on-surface">
            Kotobashi 3000 veri seti yüklenemedi
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoadError(null)
              setReloadNonce((n) => n + 1)
            }}
            className="mt-3 inline-flex h-10 items-center rounded-full bg-primary px-4 text-xs font-semibold text-on-primary active:opacity-90"
          >
            Tekrar Dene
          </button>
        </div>
      ) : !dataset ? (
        <div className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-6 text-center">
          <p className="text-sm font-semibold text-on-surface">
            3.000 kartlık çevrimdışı paket hazırlanıyor...
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">
            Kanji ağı ve Türkçe okunuş indeksleri cihazında oluşturuluyor.
          </p>
        </div>
      ) : (
        <>
          {activeSection === 'cards' && (
            <StudyFlashcardsTab
              dataset={dataset}
              state={state}
              starredSet={starredSet}
              nowMs={nowMs}
              canUndo={canUndo}
              modalOpen={modalCardId !== null}
              onUpdatePrefs={updatePrefs}
              onUpdateSession={updateSession}
              onSelectDeck={selectDeck}
              onToggleStar={toggleStar}
              onRateCard={rateCard}
              onUndoRating={undoLastRating}
              onOpenKanji={handleOpenKanji}
              onOpenCardModal={setModalCardId}
              onToast={showToast}
            />
          )}

          {activeSection === 'quiz' && (
            <SpeedQuizTab
              dataset={dataset}
              srs={state.srs}
              starredSet={starredSet}
              showFurigana={state.prefs.furigana}
              onAwardXp={addXp}
              onEnsureStarred={ensureStarred}
              onToast={showToast}
            />
          )}

          {activeSection === 'bridge' && (
            <BridgeLabTab
              dataset={dataset}
              onAwardXp={addXp}
              onOpenCardModal={setModalCardId}
              onJumpToDeck30={handleJumpToDeck30}
              onToast={showToast}
            />
          )}

          {activeSection === 'dict' && (
            <DictionaryTab
              dataset={dataset}
              srs={state.srs}
              starredSet={starredSet}
              nowMs={nowMs}
              activeKanjiFilter={activeKanjiFilter}
              onClearKanjiFilter={handleClearKanjiFilter}
              onOpenCardModal={setModalCardId}
              onToggleStar={toggleStar}
              onToast={showToast}
            />
          )}

          {activeSection === 'backup' && (
            <BackupExportTab
              dataset={dataset}
              state={state}
              todayKey={todayKey}
              onLogFlashcardSession={onLogFlashcardSession}
              onClearSitting={clearSittingCounter}
              onRestoreBackup={restoreFromBackup}
              onResetProgress={resetAllProgress}
              onToast={showToast}
            />
          )}

          <CardDetailModal
            card={modalCard}
            dataset={dataset}
            showFurigana={state.prefs.furigana}
            isStarred={modalCard ? starredSet.has(modalCard.id) : false}
            onClose={handleCloseModal}
            onToggleStar={handleModalToggleStar}
            onStudyCard={handleStudyCard}
            onOpenKanji={handleOpenKanji}
            onSelectCard={setModalCardId}
            onToast={showToast}
          />
        </>
      )}

      {/* Transient Toast Pill */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 left-1/2 z-40 w-max max-w-[90vw] -translate-x-1/2 rounded-full bg-on-surface px-4 py-2 text-center text-xs font-medium text-surface"
        >
          {toast}
        </div>
      )}
    </div>
  )
})
