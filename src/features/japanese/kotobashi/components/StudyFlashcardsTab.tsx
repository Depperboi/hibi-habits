import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ShuffleIcon,
  SlidersIcon,
  StarIcon,
  UndoIcon,
  VolumeIcon,
} from '../../../../components/Icons'
import { conjugateCard } from '../linguistics'
import { speakJapanese } from '../speech'
import type {
  KotobashiCard,
  KotobashiDataset,
  KotobashiPersistedState,
  ReadingMode,
  SetViewFilter,
  SrsRating,
  StudyDirection,
} from '../types'
import { computeQueueIds, previewNextIntervals } from '../useKotobashiState'
import { RubyText } from './RubyText'

interface StudyFlashcardsTabProps {
  dataset: KotobashiDataset
  state: KotobashiPersistedState
  starredSet: Set<number>
  nowMs: number
  canUndo: boolean
  modalOpen: boolean
  onUpdatePrefs: (patch: Partial<KotobashiPersistedState['prefs']>) => void
  onUpdateSession: (patch: Partial<KotobashiPersistedState['session']>) => void
  onSelectDeck: (deckKey: string, focusCardId?: number | null) => void
  onToggleStar: (cardId: number) => boolean
  onRateCard: (cardId: number, rating: SrsRating, nextCardId: number | null) => void
  onUndoRating: () => boolean
  onOpenKanji: (kanji: string) => void
  onOpenCardModal: (cardId: number) => void
  onToast: (message: string) => void
}

function formatReadingLine(card: KotobashiCard, mode: ReadingMode): string {
  if (mode === 'none') return ''
  if (mode === 'tr') return `TR: ${card.trRead}`
  if (mode === 'romaji') return `Romaji: ${card.romaji}`
  return `TR: ${card.trRead} · ${card.romaji}`
}

export const StudyFlashcardsTab = memo(function StudyFlashcardsTab({
  dataset,
  state,
  starredSet,
  nowMs,
  canUndo,
  modalOpen,
  onUpdatePrefs,
  onUpdateSession,
  onSelectDeck,
  onToggleStar,
  onRateCard,
  onUndoRating,
  onOpenKanji,
  onOpenCardModal,
  onToast,
}: StudyFlashcardsTabProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [decksExpanded, setDecksExpanded] = useState(false)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)
  const lastSwipeAtRef = useRef<number>(0)
  const lastAutoSpokenRef = useRef<string | null>(null)

  const deckKey = state.session.deckKey || state.prefs.deck || 'daily'
  const isFlipped = state.session.isFlipped

  const queueIds = useMemo(() => {
    return computeQueueIds(dataset, state, deckKey, nowMs)
  }, [dataset, state, deckKey, nowMs])

  // Resolve current index from persisted currentCardId so browser kills never lose position.
  const currentIdx = useMemo(() => {
    if (queueIds.length === 0) return -1
    if (state.session.currentCardId !== null) {
      const found = queueIds.indexOf(state.session.currentCardId)
      if (found >= 0) return found
    }
    return 0
  }, [queueIds, state.session.currentCardId])

  const currentCard: KotobashiCard | null =
    currentIdx >= 0 ? dataset.cardById[queueIds[currentIdx]] ?? null : null

  // Keep persisted currentCardId anchored once queue resolves (e.g. first open or after deck switch).
  useEffect(() => {
    if (currentCard && state.session.currentCardId !== currentCard.id) {
      onUpdateSession({ currentCardId: currentCard.id })
    }
  }, [currentCard, state.session.currentCardId, onUpdateSession])

  const handleSpeak = useCallback(
    (text: string, rate = 0.94) => {
      if (!speakJapanese(text, rate)) {
        onToast('Tarayıcı sesli okumayı desteklemiyor')
      }
    },
    [onToast],
  )

  // Auto-speak in audio-tr mode or when autoSpeak preference is turned on.
  useEffect(() => {
    if (!currentCard || isFlipped || modalOpen) return
    const shouldSpeak = state.prefs.dir === 'audio-tr' || state.prefs.autoSpeak
    if (!shouldSpeak) return
    const token = `${deckKey}:${currentCard.id}:${state.prefs.dir}`
    if (lastAutoSpokenRef.current === token) return
    lastAutoSpokenRef.current = token
    speakJapanese(currentCard.kana, 0.94)
  }, [currentCard, isFlipped, modalOpen, state.prefs.dir, state.prefs.autoSpeak, deckKey])

  const masteredInQueue = useMemo(() => {
    let count = 0
    for (const id of queueIds) {
      if (state.srs[String(id)]?.mastered) count++
    }
    return count
  }, [queueIds, state.srs])

  const masteryPct =
    queueIds.length > 0 ? Math.round((masteredInQueue / queueIds.length) * 100) : 0

  const setFlipped = useCallback(
    (next: boolean) => {
      onUpdateSession({ isFlipped: next })
    },
    [onUpdateSession],
  )

  const navigateRelative = useCallback(
    (delta: number) => {
      if (queueIds.length === 0 || currentIdx < 0) return
      const nextIdx = (currentIdx + delta + queueIds.length) % queueIds.length
      lastAutoSpokenRef.current = null
      onUpdateSession({
        currentCardId: queueIds[nextIdx],
        isFlipped: false,
      })
    },
    [queueIds, currentIdx, onUpdateSession],
  )

  const handleRate = useCallback(
    (rating: SrsRating) => {
      if (!currentCard || queueIds.length === 0) return
      const nextIdx = currentIdx + 1
      let nextCardId: number | null = null
      if (nextIdx < queueIds.length) {
        nextCardId = queueIds[nextIdx]
      } else if (queueIds.length > 1) {
        nextCardId = queueIds[0]
        onToast('Oturum tamamlandı, başa dönüldü')
      } else {
        nextCardId = currentCard.id
      }
      lastAutoSpokenRef.current = null
      onRateCard(currentCard.id, rating, nextCardId)
    },
    [currentCard, queueIds, currentIdx, onRateCard, onToast],
  )

  const handleShuffle = useCallback(() => {
    const seed = Math.floor(Math.random() * 2_000_000_000) + 1
    lastAutoSpokenRef.current = null
    onUpdateSession({
      shuffleSeed: seed,
      currentCardId: null,
      isFlipped: false,
    })
    onToast('Deste karıştırıldı')
  }, [onUpdateSession, onToast])

  const handleUndo = useCallback(() => {
    if (onUndoRating()) {
      onToast('Son değerlendirme geri alındı')
    }
  }, [onUndoRating, onToast])

  // Keyboard shortcuts for desktop/tablet users.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (modalOpen) return
      const tag = (document.activeElement?.tagName || '').toUpperCase()
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.code === 'Space') {
        e.preventDefault()
        setFlipped(!isFlipped)
      } else if (e.key === 'ArrowRight') {
        navigateRelative(1)
      } else if (e.key === 'ArrowLeft') {
        navigateRelative(-1)
      } else if (e.key.toLowerCase() === 'a' && currentCard) {
        handleSpeak(currentCard.kana, 0.94)
      } else if (e.key.toLowerCase() === 'f') {
        onUpdatePrefs({ furigana: !state.prefs.furigana })
      } else if (e.key.toLowerCase() === 's' && currentCard) {
        const added = onToggleStar(currentCard.id)
        onToast(added ? 'Yıldızlılara eklendi' : 'Yıldızlılardan çıkarıldı')
      } else if (isFlipped && (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')) {
        handleRate(Number(e.key) as SrsRating)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    modalOpen,
    isFlipped,
    currentCard,
    state.prefs.furigana,
    setFlipped,
    navigateRelative,
    handleSpeak,
    onUpdatePrefs,
    onToggleStar,
    onToast,
    handleRate,
  ])

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]
    if (!t) return
    touchStartRef.current = { x: t.clientX, y: t.clientY }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current
    touchStartRef.current = null
    const t = e.changedTouches[0]
    if (!start || !t) return
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    if (Math.abs(dx) > 60 && Math.abs(dy) < 40) {
      lastSwipeAtRef.current = Date.now()
      if (dx < 0) navigateRelative(1)
      else navigateRelative(-1)
    }
  }

  const handleCardClick = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (Date.now() - lastSwipeAtRef.current < 350) return
      const target = e.target as HTMLElement | null
      if (target?.closest('button, a, input, select, textarea, [data-no-flip]')) return
      const selection = window.getSelection?.()
      if (selection && selection.toString().length > 0) return
      setFlipped(!isFlipped)
    },
    [isFlipped, setFlipped],
  )

  const deckMeta = currentCard ? dataset.deckMap[currentCard.deck] : null
  const currentSrs = currentCard ? state.srs[String(currentCard.id)] : undefined
  const isStarred = currentCard ? starredSet.has(currentCard.id) : false
  const conjugations = useMemo(
    () => (currentCard && isFlipped ? conjugateCard(currentCard) : null),
    [currentCard, isFlipped],
  )
  const homophones = useMemo(() => {
    if (!currentCard || !isFlipped) return []
    return (dataset.kanaIndex.get(currentCard.kana) || []).filter((id) => id !== currentCard.id)
  }, [currentCard, isFlipped, dataset.kanaIndex])

  const { goodDays, easyDays } = previewNextIntervals(currentSrs)

  const visibleDecks = useMemo(() => {
    const view = state.prefs.setView
    if (view === 'set1') return dataset.decks.filter((d) => d.id <= 10)
    if (view === 'set2') return dataset.decks.filter((d) => d.id >= 11 && d.id <= 20)
    if (view === 'set3') return dataset.decks.filter((d) => d.id >= 21)
    return dataset.decks
  }, [dataset.decks, state.prefs.setView])

  const deckProgressMap = useMemo(() => {
    const map: Record<number, { mastered: number; due: number }> = {}
    for (const c of dataset.cards) {
      const rec = state.srs[String(c.id)]
      if (!rec) continue
      if (!map[c.deck]) map[c.deck] = { mastered: 0, due: 0 }
      if (rec.mastered) map[c.deck].mastered++
      if (rec.due <= nowMs) map[c.deck].due++
    }
    return map
  }, [dataset.cards, state.srs, nowMs])

  const readingLine = currentCard ? formatReadingLine(currentCard, state.prefs.reading) : ''
  const frontSizeClass =
    currentCard && currentCard.jp.length >= 8
      ? 'text-2xl sm:text-3xl'
      : currentCard && currentCard.jp.length >= 5
        ? 'text-4xl'
        : 'text-5xl'

  return (
    <div className="space-y-3.5">
      {/* Compact Deck & Controls Bar */}
      <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <select
            id="kotobashi-deck-select"
            aria-label="Deste seç"
            value={deckKey}
            onChange={(e) => onSelectDeck(e.target.value)}
            className="h-10 min-w-0 flex-1 rounded-m3-sm border border-outline-variant/80 bg-surface-lowest px-3 text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="daily">Günün 20&apos;si (Akıllı Karışım)</option>
            <option value="due">Tekrar Zamanı Gelenler</option>
            <option value="starred">Yıldızlı Kartlarım</option>
            <option value="set3">Set 3: Yeni 1.000 (Deste 21–30)</option>
            <option value="set2">Set 2: 1.001–2.000 (Deste 11–20)</option>
            <option value="set1">Set 1: 1–1.000 (Deste 01–10)</option>
            <option value="all">Tüm 3.000 Kelime</option>
            {dataset.decks.map((d) => (
              <option key={d.id} value={`d${d.id}`}>
                {String(d.id).padStart(2, '0')} · {d.title} (100)
              </option>
            ))}
          </select>

          <button
            id="kotobashi-shuffle-btn"
            type="button"
            onClick={handleShuffle}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-m3-sm border active:opacity-85 ${
              state.session.shuffleSeed !== null
                ? 'border-primary/50 bg-primary-container text-on-primary-container'
                : 'border-outline-variant/80 bg-surface-lowest text-on-surface-variant'
            }`}
            aria-label="Desteyi karıştır"
            title="Desteyi karıştır"
          >
            <ShuffleIcon size={16} />
          </button>

          <button
            id="kotobashi-settings-toggle"
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            aria-expanded={settingsOpen}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-m3-sm border active:opacity-85 ${
              settingsOpen
                ? 'border-primary/50 bg-secondary-container text-on-secondary-container'
                : 'border-outline-variant/80 bg-surface-lowest text-on-surface-variant'
            }`}
            aria-label="Çalışma ayarları"
            title="Çalışma ayarları"
          >
            <SlidersIcon size={16} />
          </button>
        </div>

        {/* Expandable Study Settings */}
        {settingsOpen && (
          <div className="grid grid-cols-2 gap-2 border-t border-outline-variant/40 pt-2.5">
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-on-surface-variant">
                Çalışma Yönü
              </span>
              <select
                id="kotobashi-dir-select"
                value={state.prefs.dir}
                onChange={(e) => {
                  onUpdatePrefs({ dir: e.target.value as StudyDirection })
                  onUpdateSession({ isFlipped: false })
                }}
                className="h-9 w-full rounded-m3-sm border border-outline-variant/80 bg-surface-lowest px-2.5 text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="jp-tr">JP → TR</option>
                <option value="tr-jp">TR → JP</option>
                <option value="audio-tr">Dinle → TR</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-on-surface-variant">
                Okunuş Gösterimi
              </span>
              <select
                id="kotobashi-reading-select"
                value={state.prefs.reading}
                onChange={(e) => onUpdatePrefs({ reading: e.target.value as ReadingMode })}
                className="h-9 w-full rounded-m3-sm border border-outline-variant/80 bg-surface-lowest px-2.5 text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="tr">Türkçe (toşokan)</option>
                <option value="romaji">Romaji (toshokan)</option>
                <option value="both">İkisi de</option>
                <option value="none">Gizli</option>
              </select>
            </label>

            <button
              id="kotobashi-furigana-toggle"
              type="button"
              onClick={() => onUpdatePrefs({ furigana: !state.prefs.furigana })}
              className={`h-9 rounded-full border px-3 text-xs font-semibold ${
                state.prefs.furigana
                  ? 'border-primary/40 bg-primary-container text-on-primary-container'
                  : 'border-outline-variant/80 bg-surface-lowest text-on-surface-variant'
              }`}
            >
              Furigana: {state.prefs.furigana ? 'Açık' : 'Kapalı'}
            </button>

            <button
              id="kotobashi-autospeak-toggle"
              type="button"
              onClick={() => onUpdatePrefs({ autoSpeak: !state.prefs.autoSpeak })}
              className={`h-9 rounded-full border px-3 text-xs font-semibold ${
                state.prefs.autoSpeak
                  ? 'border-primary/40 bg-primary-container text-on-primary-container'
                  : 'border-outline-variant/80 bg-surface-lowest text-on-surface-variant'
              }`}
            >
              Oto-Ses: {state.prefs.autoSpeak ? 'Açık' : 'Kapalı'}
            </button>
          </div>
        )}

        {/* Queue Progress Bar */}
        <div className="flex items-center gap-2.5 text-[11px] text-on-surface-variant">
          <span className="font-semibold text-on-surface tabular-nums whitespace-nowrap">
            {queueIds.length > 0 ? `${currentIdx + 1} / ${queueIds.length}` : '0 / 0'}
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-high">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-200"
              style={{
                width: `${queueIds.length > 0 ? Math.max(2, Math.round(((currentIdx + 1) / queueIds.length) * 100)) : 0}%`,
              }}
            />
          </div>
          <span className="tabular-nums whitespace-nowrap">{masteryPct}% usta</span>
          {canUndo && (
            <button
              id="kotobashi-undo-btn"
              type="button"
              onClick={handleUndo}
              className="inline-flex h-6 items-center gap-1 rounded-full bg-surface-container px-2 text-[11px] font-semibold text-on-surface active:opacity-80"
              title="Son değerlendirmeyi geri al"
            >
              <UndoIcon size={12} />
              <span>Geri al</span>
            </button>
          )}
        </div>
      </section>

      {/* Empty Queue State */}
      {!currentCard ? (
        <section className="rounded-m3-xl border border-outline-variant/45 bg-surface-container p-7 text-center space-y-3">
          <p className="text-base font-semibold text-on-surface">
            Bu listede bekleyen kart kalmadı
          </p>
          <p className="text-xs leading-relaxed text-on-surface-variant">
            Tekrar bekleyen veya yıldızlı kartları bitirdin. Günün 20&apos;si ya da herhangi bir
            tematik deste ile devam edebilirsin.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              id="kotobashi-empty-daily"
              type="button"
              onClick={() => onSelectDeck('daily')}
              className="h-10 rounded-full bg-primary px-4 text-xs font-semibold text-on-primary active:opacity-90"
            >
              Günün 20&apos;si
            </button>
            <button
              id="kotobashi-empty-all"
              type="button"
              onClick={() => onSelectDeck('all')}
              className="h-10 rounded-full bg-secondary-container px-4 text-xs font-semibold text-on-secondary-container active:opacity-90"
            >
              Tüm 3.000 Kelime
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Tactile Flashcard */}
          <article
            id="kotobashi-flashcard"
            onClick={handleCardClick}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onKeyDown={(e) => {
              if (e.target === e.currentTarget && e.key === 'Enter') {
                setFlipped(!isFlipped)
              }
            }}
            tabIndex={0}
            aria-label={
              isFlipped
                ? 'Ön yüze dönmek için karta dokun'
                : 'Cevabı göstermek için karta dokun'
            }
            className="cursor-pointer rounded-m3-xl border border-outline-variant/50 bg-surface-container p-5 focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            {!isFlipped ? (
              /* FRONT FACE */
              <div className="flex min-h-[300px] flex-col justify-between select-none">
                {/* Top Meta Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-full bg-surface-lowest px-2 py-0.5 font-mono font-semibold text-on-surface-variant">
                      #{String(currentCard.id).padStart(4, '0')}
                    </span>
                    <span className="rounded-full bg-primary-container px-2 py-0.5 font-semibold text-on-primary-container">
                      {currentCard.level}
                    </span>
                    <span className="rounded-full bg-surface-low px-2 py-0.5 font-medium text-on-surface-variant">
                      {currentCard.posTr}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        !currentSrs
                          ? 'bg-surface-high text-on-surface-variant'
                          : currentSrs.mastered
                            ? 'bg-primary text-on-primary'
                            : 'bg-tertiary-container text-on-tertiary-container'
                      }`}
                    >
                      {!currentSrs ? 'Yeni' : currentSrs.mastered ? 'Usta' : 'Öğreniliyor'}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      id="kotobashi-speak-front"
                      type="button"
                      onClick={() => handleSpeak(currentCard.kana, 0.94)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-lowest text-on-surface active:bg-surface-high"
                      aria-label="Japonca dinle"
                      title="Dinle (A)"
                    >
                      <VolumeIcon size={17} />
                    </button>
                    <button
                      id="kotobashi-speak-slow"
                      type="button"
                      onClick={() => handleSpeak(currentCard.kana, 0.62)}
                      className="inline-flex h-9 items-center justify-center rounded-full bg-surface-lowest px-2.5 text-[11px] font-semibold text-on-surface-variant active:bg-surface-high"
                      aria-label="Yavaş hızda dinle"
                      title="Yavaş hızda dinle (0.6x)"
                    >
                      0.6x
                    </button>
                    <button
                      id="kotobashi-star-front"
                      type="button"
                      onClick={() => {
                        const added = onToggleStar(currentCard.id)
                        onToast(added ? 'Yıldızlılara eklendi' : 'Yıldızlılardan çıkarıldı')
                      }}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full active:opacity-80 ${
                        isStarred
                          ? 'bg-tertiary-container text-on-tertiary-container'
                          : 'bg-surface-lowest text-on-surface-variant'
                      }`}
                      aria-label={isStarred ? 'Yıldızı kaldır' : 'Yıldızla'}
                      title="Yıldızla (S)"
                    >
                      <StarIcon size={17} filled={isStarred} />
                    </button>
                  </div>
                </div>

                {/* Center Prompt */}
                <div className="my-8 flex flex-col items-center justify-center gap-3 text-center">
                  {state.prefs.dir === 'jp-tr' && (
                    <>
                      <RubyText
                        segments={currentCard.wordSegments}
                        showFurigana={state.prefs.furigana}
                        className={`${frontSizeClass} font-semibold leading-tight tracking-wide text-on-surface`}
                      />
                      {currentCard.jp !== currentCard.kana && !state.prefs.furigana && (
                        <span className="text-[11px] text-on-surface-variant">
                          Furigana gizli
                        </span>
                      )}
                      {readingLine && (
                        <span className="inline-block rounded-full bg-surface-lowest px-3.5 py-1 text-xs font-semibold text-primary border border-outline-variant/45">
                          {readingLine}
                        </span>
                      )}
                    </>
                  )}

                  {state.prefs.dir === 'tr-jp' && (
                    <>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                        Japoncasını Hatırla
                      </span>
                      <p className="px-2 text-2xl font-semibold leading-snug text-on-surface sm:text-3xl">
                        {currentCard.tr}
                      </p>
                      <span className="text-xs text-on-surface-variant">
                        {currentCard.posTr} · Deste {currentCard.deck}
                      </span>
                    </>
                  )}

                  {state.prefs.dir === 'audio-tr' && (
                    <>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                        Dinle ve Anlamını Tahmin Et
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSpeak(currentCard.kana, 0.94)}
                        className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-on-primary active:opacity-90"
                        aria-label="Kelimeyi dinle"
                      >
                        <VolumeIcon size={30} />
                      </button>
                      <span className="text-xs text-on-surface-variant">
                        Tekrar dinlemek için dokun
                      </span>
                    </>
                  )}
                </div>

                {/* Card Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-outline-variant/40 pt-3 text-[11px] text-on-surface-variant">
                  <span className="truncate">
                    {deckMeta
                      ? `${String(deckMeta.id).padStart(2, '0')} · ${deckMeta.title}`
                      : `Deste ${currentCard.deck}`}
                  </span>
                  <span className="shrink-0 font-medium text-primary">Cevap için dokun</span>
                </div>
              </div>
            ) : (
              /* BACK FACE */
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-2 border-b border-outline-variant/40 pb-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <RubyText
                        segments={currentCard.wordSegments}
                        showFurigana={state.prefs.furigana}
                        className="text-2xl font-semibold text-on-surface sm:text-3xl"
                      />
                      {currentCard.jp !== currentCard.kana && (
                        <span className="jp-font text-sm text-on-surface-variant">
                          ({currentCard.kana})
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-primary">
                      TR: {currentCard.trRead} · Romaji: {currentCard.romaji}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      id="kotobashi-speak-back"
                      type="button"
                      onClick={() => handleSpeak(currentCard.kana, 0.94)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-lowest text-on-surface active:bg-surface-high"
                      aria-label="Kelimeyi dinle"
                    >
                      <VolumeIcon size={17} />
                    </button>
                    <button
                      id="kotobashi-star-back"
                      type="button"
                      onClick={() => {
                        const added = onToggleStar(currentCard.id)
                        onToast(added ? 'Yıldızlılara eklendi' : 'Yıldızlılardan çıkarıldı')
                      }}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full active:opacity-80 ${
                        isStarred
                          ? 'bg-tertiary-container text-on-tertiary-container'
                          : 'bg-surface-lowest text-on-surface-variant'
                      }`}
                      aria-label={isStarred ? 'Yıldızı kaldır' : 'Yıldızla'}
                    >
                      <StarIcon size={17} filled={isStarred} />
                    </button>
                  </div>
                </div>

                {/* Turkish Meaning */}
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Türkçe Anlam
                  </p>
                  <p className="mt-0.5 text-xl font-semibold leading-snug text-on-surface">
                    {currentCard.tr}
                  </p>
                </div>

                {/* Turkish Bridge Tip */}
                <div className="rounded-m3-md bg-tertiary-container/65 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-on-tertiary-container">
                    Türkçe Köprü &amp; Hafıza İpucu
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-on-surface">{currentCard.tip}</p>
                </div>

                {/* Example Sentence */}
                <div className="rounded-m3-md border border-outline-variant/45 bg-surface-low p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                      Örnek Cümle
                    </span>
                    <button
                      id="kotobashi-speak-ex"
                      type="button"
                      onClick={() => handleSpeak(currentCard.exPlain, 0.9)}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-surface-container px-2.5 text-xs font-semibold text-on-surface active:opacity-85"
                    >
                      <VolumeIcon size={14} />
                      <span>Dinle</span>
                    </button>
                  </div>
                  <div className="text-base font-medium leading-loose text-on-surface">
                    <RubyText
                      segments={currentCard.exSegments}
                      showFurigana={state.prefs.furigana}
                    />
                  </div>
                  <p className="text-xs text-on-surface-variant">{currentCard.exTr}</p>
                </div>

                {/* Live Conjugation Table */}
                {conjugations && (
                  <div className="rounded-m3-md border border-outline-variant/45 bg-surface-low p-3 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                      Canlı Çekim Tablosu
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {conjugations.map((item) => (
                        <div
                          key={item.label}
                          className="rounded-m3-sm border border-outline-variant/35 bg-surface-lowest px-2.5 py-2"
                        >
                          <p className="text-[11px] text-on-surface-variant">{item.label}</p>
                          <p className="jp-font mt-0.5 text-sm font-semibold text-on-surface">
                            {item.form}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Kanji Network & Homophones */}
                {(currentCard.kanjis.length > 0 || homophones.length > 0) && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {currentCard.kanjis.slice(0, 6).map((kanji) => {
                      const count = (dataset.kanjiIndex.get(kanji) || []).length
                      if (count <= 1) return null
                      return (
                        <button
                          key={kanji}
                          type="button"
                          onClick={() => onOpenKanji(kanji)}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-outline-variant/70 bg-surface-lowest px-2.5 text-xs font-medium text-on-surface active:bg-surface-high"
                        >
                          <span className="jp-font font-semibold text-primary">{kanji}</span>
                          <span className="text-on-surface-variant">({count})</span>
                        </button>
                      )
                    })}
                    {homophones.slice(0, 3).map((hid) => {
                      const hc = dataset.cardById[hid]
                      if (!hc) return null
                      return (
                        <button
                          key={hid}
                          type="button"
                          onClick={() => onOpenCardModal(hid)}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-tertiary-container px-2.5 text-xs font-semibold text-on-tertiary-container active:opacity-85"
                        >
                          <span>Eşsesli:</span>
                          <span className="jp-font">{hc.jp}</span>
                          <span className="opacity-80">({hc.tr.split(',')[0]})</span>
                        </button>
                      )
                    })}
                  </div>
                )}

                {/* Back Footer Hint */}
                <div className="flex items-center justify-between gap-2 border-t border-outline-variant/40 pt-3 text-[11px] text-on-surface-variant">
                  <span className="truncate">
                    {deckMeta
                      ? `${String(deckMeta.id).padStart(2, '0')} · ${deckMeta.title}`
                      : `Deste ${currentCard.deck}`}
                  </span>
                  <span className="shrink-0 font-medium text-primary">Ön yüz için dokun</span>
                </div>
              </div>
            )}
          </article>

          {/* Bottom Controls / SRS Rating Dock */}
          <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-3">
            {!isFlipped ? (
              <div className="flex items-center gap-2">
                <button
                  id="kotobashi-prev-card"
                  type="button"
                  onClick={() => navigateRelative(-1)}
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-outline-variant/80 bg-surface-lowest text-on-surface active:bg-surface-high"
                  aria-label="Önceki kart"
                >
                  <ChevronLeftIcon size={20} />
                </button>
                <button
                  id="kotobashi-reveal-btn"
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="h-12 flex-1 rounded-full bg-primary px-5 text-sm font-semibold text-on-primary active:opacity-90"
                >
                  Cevabı Göster
                </button>
                <button
                  id="kotobashi-next-card"
                  type="button"
                  onClick={() => navigateRelative(1)}
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-outline-variant/80 bg-surface-lowest text-on-surface active:bg-surface-high"
                  aria-label="Sonraki kart"
                >
                  <ChevronRightIcon size={20} />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-center text-[11px] font-medium text-on-surface-variant">
                  Ne kadar rahat hatırladın? (Aralıklı Tekrar)
                </p>
                <div className="grid grid-cols-4 gap-2">
                  <button
                    id="kotobashi-rate-1"
                    type="button"
                    onClick={() => handleRate(1)}
                    className="flex flex-col items-center justify-center rounded-m3-md bg-error-container px-1.5 py-2.5 text-on-error-container active:opacity-85"
                  >
                    <span className="text-xs font-semibold">Tekrar</span>
                    <span className="mt-0.5 text-[10px] opacity-80">Hemen</span>
                  </button>
                  <button
                    id="kotobashi-rate-2"
                    type="button"
                    onClick={() => handleRate(2)}
                    className="flex flex-col items-center justify-center rounded-m3-md bg-tertiary-container px-1.5 py-2.5 text-on-tertiary-container active:opacity-85"
                  >
                    <span className="text-xs font-semibold">Zor</span>
                    <span className="mt-0.5 text-[10px] opacity-80">1 gün</span>
                  </button>
                  <button
                    id="kotobashi-rate-3"
                    type="button"
                    onClick={() => handleRate(3)}
                    className="flex flex-col items-center justify-center rounded-m3-md bg-secondary-container px-1.5 py-2.5 text-on-secondary-container active:opacity-85"
                  >
                    <span className="text-xs font-semibold">İyi</span>
                    <span className="mt-0.5 text-[10px] opacity-80 tabular-nums">
                      {goodDays} gün
                    </span>
                  </button>
                  <button
                    id="kotobashi-rate-4"
                    type="button"
                    onClick={() => handleRate(4)}
                    className="flex flex-col items-center justify-center rounded-m3-md bg-primary-container px-1.5 py-2.5 text-on-primary-container active:opacity-85"
                  >
                    <span className="text-xs font-semibold">Kolay</span>
                    <span className="mt-0.5 text-[10px] opacity-80 tabular-nums">
                      {easyDays} gün
                    </span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* Collapsible 30 Thematic Decks Grid */}
      <section className="rounded-m3-xl border border-outline-variant/45 bg-surface-low p-4">
        <button
          id="kotobashi-decks-toggle"
          type="button"
          onClick={() => setDecksExpanded((prev) => !prev)}
          aria-expanded={decksExpanded}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div>
            <h3 className="text-sm font-semibold text-on-surface">30 Tematik Deste</h3>
            <p className="text-xs text-on-surface-variant">
              Set 1–3 · Her destede 100 kelime
            </p>
          </div>
          <span
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition-transform duration-150 ${
              decksExpanded ? 'rotate-180' : ''
            }`}
          >
            <ChevronDownIcon size={18} />
          </span>
        </button>

        {decksExpanded && (
          <div className="mt-3 space-y-3 border-t border-outline-variant/40 pt-3">
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ['set3', 'Set 3'],
                  ['set2', 'Set 2'],
                  ['set1', 'Set 1'],
                  ['all', 'Tümü'],
                ] as [SetViewFilter, string][]
              ).map(([viewKey, label]) => {
                const active = state.prefs.setView === viewKey
                return (
                  <button
                    key={viewKey}
                    type="button"
                    onClick={() => onUpdatePrefs({ setView: viewKey })}
                    className={`h-8 rounded-full text-xs font-semibold ${
                      active
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'border border-outline-variant/70 bg-surface-lowest text-on-surface-variant'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {visibleDecks.map((d) => {
                const prog = deckProgressMap[d.id] || { mastered: 0, due: 0 }
                const isSelected = deckKey === `d${d.id}`
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      onSelectDeck(`d${d.id}`)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className={`rounded-m3-md border p-3 text-left active:opacity-85 ${
                      isSelected
                        ? 'border-primary bg-primary-container/50'
                        : 'border-outline-variant/45 bg-surface-lowest'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="font-mono font-semibold text-primary">
                        {String(d.id).padStart(2, '0')}
                      </span>
                      <div className="flex items-center gap-1 tabular-nums">
                        {prog.due > 0 && (
                          <span className="rounded-full bg-tertiary-container px-1.5 py-0.5 text-[10px] font-semibold text-on-tertiary-container">
                            {prog.due}
                          </span>
                        )}
                        <span className="text-on-surface-variant">{prog.mastered}/100</span>
                      </div>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs font-semibold leading-snug text-on-surface">
                      {d.title}
                    </p>
                    <p className="jp-font mt-0.5 truncate text-[11px] text-on-surface-variant">
                      {d.jpTitle}
                    </p>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-high">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${prog.mastered}%` }}
                      />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  )
})
