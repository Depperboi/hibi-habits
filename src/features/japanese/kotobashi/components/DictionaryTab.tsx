import { memo, useMemo, useState } from 'react'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  SearchIcon,
  StarIcon,
  VolumeIcon,
} from '../../../../components/Icons'
import { POS_LABELS, normalizeSearch } from '../linguistics'
import { speakJapanese } from '../speech'
import type { KotobashiCard, KotobashiDataset, SrsRecord } from '../types'

interface DictionaryTabProps {
  dataset: KotobashiDataset
  srs: Record<string, SrsRecord>
  starredSet: Set<number>
  nowMs: number
  activeKanjiFilter: string | null
  onClearKanjiFilter: () => void
  onOpenCardModal: (cardId: number) => void
  onToggleStar: (cardId: number) => boolean
  onToast: (message: string) => void
}

const PAGE_SIZE = 30

type StatusFilter =
  | 'all'
  | 'N5'
  | 'N4'
  | 'N3'
  | 'N2'
  | 'N1'
  | 'homophones'
  | 'starred'
  | 'due'
  | 'mastered'

export const DictionaryTab = memo(function DictionaryTab({
  dataset,
  srs,
  starredSet,
  nowMs,
  activeKanjiFilter,
  onClearKanjiFilter,
  onOpenCardModal,
  onToggleStar,
  onToast,
}: DictionaryTabProps) {
  const [query, setQuery] = useState('')
  const [deckFilter, setDeckFilter] = useState('all')
  const [posFilter, setPosFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)

  const normalizedQuery = useMemo(() => normalizeSearch(query), [query])

  const filteredCards = useMemo(() => {
    let base: KotobashiCard[] = dataset.cards

    if (activeKanjiFilter) {
      const ids = dataset.kanjiIndex.get(activeKanjiFilter) || []
      base = ids
        .map((id) => dataset.cardById[id])
        .filter((card): card is KotobashiCard => Boolean(card))
    }

    return base.filter((card) => {
      if (deckFilter === 'set1' && card.setNum !== 1) return false
      if (deckFilter === 'set2' && card.setNum !== 2) return false
      if (deckFilter === 'set3' && card.setNum !== 3) return false
      if (deckFilter.startsWith('d')) {
        const deckId = Number(deckFilter.slice(1))
        if (card.deck !== deckId) return false
      }

      if (posFilter !== 'all' && card.pos !== posFilter) return false

      if (
        statusFilter === 'N5' ||
        statusFilter === 'N4' ||
        statusFilter === 'N3' ||
        statusFilter === 'N2' ||
        statusFilter === 'N1'
      ) {
        if (card.level !== statusFilter) return false
      } else if (statusFilter === 'homophones') {
        if (!dataset.homophoneIds.has(card.id)) return false
      } else if (statusFilter === 'starred') {
        if (!starredSet.has(card.id)) return false
      } else if (statusFilter === 'due') {
        const rec = srs[String(card.id)]
        if (!rec || rec.due > nowMs) return false
      } else if (statusFilter === 'mastered') {
        const rec = srs[String(card.id)]
        if (!rec || !rec.mastered) return false
      }

      if (normalizedQuery && !card.searchBlob.includes(normalizedQuery)) {
        return false
      }

      return true
    })
  }, [
    dataset,
    activeKanjiFilter,
    deckFilter,
    posFilter,
    statusFilter,
    starredSet,
    srs,
    nowMs,
    normalizedQuery,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredCards.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageCards = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredCards.slice(start, start + PAGE_SIZE)
  }, [filteredCards, safePage])

  const hasActiveFilters =
    query.trim().length > 0 ||
    deckFilter !== 'all' ||
    posFilter !== 'all' ||
    statusFilter !== 'all' ||
    activeKanjiFilter !== null

  const clearAllFilters = () => {
    setQuery('')
    setDeckFilter('all')
    setPosFilter('all')
    setStatusFilter('all')
    setPage(1)
    if (activeKanjiFilter) onClearKanjiFilter()
  }

  const handleSpeak = (e: React.MouseEvent, kana: string) => {
    e.stopPropagation()
    if (!speakJapanese(kana, 0.94)) {
      onToast('Tarayıcı sesli okumayı desteklemiyor')
    }
  }

  const handleStar = (e: React.MouseEvent, cardId: number) => {
    e.stopPropagation()
    const nowStarred = onToggleStar(cardId)
    onToast(nowStarred ? 'Yıldızlılara eklendi' : 'Yıldızlılardan çıkarıldı')
  }

  const kanjiTotalCount = activeKanjiFilter
    ? (dataset.kanjiIndex.get(activeKanjiFilter) || []).length
    : 0

  return (
    <div className="space-y-3">
      {/* Search & Filters Card */}
      <div className="space-y-3 rounded-m3-lg border border-outline-variant/45 bg-surface-low p-3.5">
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant">
            <SearchIcon size={16} />
          </span>
          <input
            id="kotobashi-dict-search"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
            placeholder="Ara: kanji, kana, TR okunuş (toşokan), Türkçe anlam..."
            className="h-11 w-full rounded-m3-md border border-outline-variant/70 bg-surface-lowest pl-10 pr-9 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setPage(1)
              }}
              aria-label="Aramayı temizle"
              className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant active:bg-surface-high"
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>

        {activeKanjiFilter && (
          <div className="flex items-center justify-between gap-2 rounded-m3-md bg-primary-container/75 px-3 py-2 text-on-primary-container">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="jp-font inline-flex h-7 w-7 items-center justify-center rounded-m3-sm bg-primary text-base font-bold text-on-primary">
                {activeKanjiFilter}
              </span>
              <span>
                Kanji Ağı filtresi · 3000 kelimede {kanjiTotalCount} eşleşme
              </span>
            </div>
            <button
              id="kotobashi-dict-clear-kanji"
              type="button"
              onClick={() => {
                onClearKanjiFilter()
                setPage(1)
              }}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-surface-lowest px-2.5 text-[11px] font-semibold text-on-surface active:opacity-85"
            >
              <CloseIcon size={12} />
              <span>Kaldır</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select
            id="kotobashi-dict-deck"
            aria-label="Deste filtresi"
            value={deckFilter}
            onChange={(e) => {
              setDeckFilter(e.target.value)
              setPage(1)
            }}
            className="h-10 w-full rounded-m3-md border border-outline-variant/70 bg-surface-lowest px-2.5 text-xs font-medium text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">Tüm 3000 Kelime</option>
            <option value="set3">Set 3 (2001–3000)</option>
            <option value="set2">Set 2 (1001–2000)</option>
            <option value="set1">Set 1 (1–1000)</option>
            {dataset.decks.map((d) => (
              <option key={d.id} value={`d${d.id}`}>
                D{d.id}: {d.title}
              </option>
            ))}
          </select>

          <select
            id="kotobashi-dict-pos"
            aria-label="Kelime türü filtresi"
            value={posFilter}
            onChange={(e) => {
              setPosFilter(e.target.value)
              setPage(1)
            }}
            className="h-10 w-full rounded-m3-md border border-outline-variant/70 bg-surface-lowest px-2.5 text-xs font-medium text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">Tüm Türler</option>
            {Object.entries(POS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            id="kotobashi-dict-status"
            aria-label="Seviye veya durum filtresi"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as StatusFilter)
              setPage(1)
            }}
            className="h-10 w-full rounded-m3-md border border-outline-variant/70 bg-surface-lowest px-2.5 text-xs font-medium text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">Tüm Seviyeler &amp; Durumlar</option>
            <option value="N5">JLPT N5</option>
            <option value="N4">JLPT N4</option>
            <option value="N3">JLPT N3</option>
            <option value="N2">JLPT N2</option>
            <option value="N1">JLPT N1</option>
            <option value="homophones">Eşsesliler ({dataset.homophoneIds.size})</option>
            <option value="starred">Yıldızlılar ({starredSet.size})</option>
            <option value="due">Tekrar Zamanı Gelenler</option>
            <option value="mastered">Ustalaşılanlar</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant">
          <span className="font-medium tabular-nums">
            {filteredCards.length} kelime bulundu
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="font-semibold text-primary active:opacity-80"
            >
              Filtreleri temizle
            </button>
          )}
        </div>
      </div>

      {/* Results List */}
      {pageCards.length === 0 ? (
        <div className="rounded-m3-lg border border-outline-variant/45 bg-surface-low px-4 py-8 text-center">
          <p className="text-sm font-semibold text-on-surface">Eşleşen kelime bulunamadı</p>
          <p className="mt-1 text-xs text-on-surface-variant">
            Türkçe karakterle (ör. toşokan), romaji, kanji veya Türkçe anlamla arayabilirsin.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-3 inline-flex h-9 items-center rounded-full bg-secondary-container px-4 text-xs font-semibold text-on-secondary-container active:opacity-85"
            >
              Tüm kelimeleri göster
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {pageCards.map((card) => {
            const rec = srs[String(card.id)]
            const isStarred = starredSet.has(card.id)
            const isHomophone = dataset.homophoneIds.has(card.id)

            return (
              <div
                key={card.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenCardModal(card.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onOpenCardModal(card.id)
                  }
                }}
                className="flex items-center justify-between gap-2.5 rounded-m3-md border border-outline-variant/45 bg-surface-lowest px-3.5 py-3 text-left transition-colors active:bg-surface-container cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="jp-font text-lg font-semibold text-on-surface">
                      {card.jp}
                    </span>
                    {card.jp !== card.kana && (
                      <span className="jp-font text-xs text-on-surface-variant">
                        {card.kana}
                      </span>
                    )}
                    <span className="text-xs font-medium text-primary">{card.trRead}</span>
                  </div>
                  <p className="mt-0.5 truncate text-sm font-medium text-on-surface">{card.tr}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px]">
                    <span className="rounded-full bg-surface-container px-2 py-0.5 font-mono text-on-surface-variant">
                      #{card.id}
                    </span>
                    <span className="rounded-full bg-primary-container/80 px-2 py-0.5 font-semibold text-on-primary-container">
                      {card.level}
                    </span>
                    <span className="rounded-full bg-surface-low px-2 py-0.5 font-medium text-on-surface-variant">
                      {card.posTr} · D{card.deck}
                    </span>
                    {isHomophone && (
                      <span className="rounded-full bg-tertiary-container/80 px-2 py-0.5 font-semibold text-on-tertiary-container">
                        Eşsesli
                      </span>
                    )}
                    {rec?.mastered && (
                      <span className="rounded-full bg-primary/15 px-2 py-0.5 font-semibold text-primary">
                        Usta
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => handleStar(e, card.id)}
                    aria-label={isStarred ? 'Yıldızı kaldır' : 'Yıldızla'}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full active:opacity-80 ${
                      isStarred
                        ? 'bg-tertiary-container text-on-tertiary-container'
                        : 'bg-surface-low text-on-surface-variant'
                    }`}
                  >
                    <StarIcon size={15} filled={isStarred} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSpeak(e, card.kana)}
                    aria-label={`${card.jp} telaffuzunu dinle`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-container text-on-surface active:opacity-80"
                  >
                    <VolumeIcon size={16} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-m3-lg border border-outline-variant/45 bg-surface-low px-3 py-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-surface-container px-3 text-xs font-semibold text-on-surface active:opacity-85 disabled:opacity-40"
          >
            <ChevronLeftIcon size={15} />
            <span>Önceki</span>
          </button>

          <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
            Sayfa {safePage} / {totalPages}
          </span>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-surface-container px-3 text-xs font-semibold text-on-surface active:opacity-85 disabled:opacity-40"
          >
            <span>Sonraki</span>
            <ChevronRightIcon size={15} />
          </button>
        </div>
      )}
    </div>
  )
})
