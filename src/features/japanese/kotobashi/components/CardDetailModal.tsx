import { memo, useEffect } from 'react'
import { CloseIcon, StarIcon, VolumeIcon } from '../../../../components/Icons'
import { conjugateCard } from '../linguistics'
import { speakJapanese } from '../speech'
import type { KotobashiCard, KotobashiDataset } from '../types'
import { RubyText } from './RubyText'

interface CardDetailModalProps {
  card: KotobashiCard | null
  dataset: KotobashiDataset
  showFurigana: boolean
  isStarred: boolean
  onClose: () => void
  onToggleStar: (cardId: number) => void
  onStudyCard: (card: KotobashiCard) => void
  onOpenKanji: (kanji: string) => void
  onSelectCard: (cardId: number) => void
  onToast: (msg: string) => void
}

export const CardDetailModal = memo(function CardDetailModal({
  card,
  dataset,
  showFurigana,
  isStarred,
  onClose,
  onToggleStar,
  onStudyCard,
  onOpenKanji,
  onSelectCard,
  onToast,
}: CardDetailModalProps) {
  useEffect(() => {
    if (!card) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [card, onClose])

  if (!card) return null

  const deck = dataset.deckMap[card.deck]
  const conjugations = conjugateCard(card)
  const homophones = (dataset.kanaIndex.get(card.kana) || []).filter((id) => id !== card.id)

  const handleSpeak = (text: string, rate = 0.94) => {
    if (!speakJapanese(text, rate)) {
      onToast('Tarayıcı sesli okumayı desteklemiyor')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${card.jp} detay`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="max-h-[86dvh] w-full max-w-lg overflow-y-auto rounded-t-m3-xl border border-outline-variant/50 bg-surface-lowest p-5 pb-7 sm:rounded-m3-xl">
        <div className="flex items-start justify-between gap-2 border-b border-outline-variant/40 pb-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="rounded-full bg-surface-container px-2 py-0.5 font-mono font-semibold text-on-surface-variant">
                #{String(card.id).padStart(4, '0')}
              </span>
              <span className="rounded-full bg-secondary-container px-2 py-0.5 font-semibold text-on-secondary-container">
                Set {card.setNum}
              </span>
              <span className="rounded-full bg-primary-container px-2 py-0.5 font-semibold text-on-primary-container">
                {card.level}
              </span>
              <span className="rounded-full bg-surface-container px-2 py-0.5 font-medium text-on-surface-variant">
                {card.posTr}
              </span>
              {deck && (
                <span className="rounded-full bg-surface-low px-2 py-0.5 font-medium text-on-surface-variant">
                  Deste {deck.id}
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <RubyText
                segments={card.wordSegments}
                showFurigana={showFurigana}
                className="text-3xl font-semibold text-on-surface"
              />
              {card.jp !== card.kana && (
                <span className="jp-font text-sm text-on-surface-variant">({card.kana})</span>
              )}
            </div>
            <p className="mt-0.5 text-xs font-semibold text-primary">
              TR: {card.trRead} · Romaji: {card.romaji}
            </p>
          </div>

          <button
            id="kotobashi-modal-close"
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant active:bg-surface-high"
            aria-label="Kapat"
          >
            <CloseIcon size={17} />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
              Türkçe Anlam
            </p>
            <p className="mt-0.5 text-xl font-semibold leading-snug text-on-surface">{card.tr}</p>
          </div>

          <div className="rounded-m3-md bg-tertiary-container/65 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-on-tertiary-container">
              Türkçe Köprü &amp; İpucu
            </p>
            <p className="mt-1 text-sm leading-relaxed text-on-surface">{card.tip}</p>
          </div>

          <div className="rounded-m3-md border border-outline-variant/45 bg-surface-low p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Örnek Cümle
              </p>
              <button
                type="button"
                onClick={() => handleSpeak(card.exPlain, 0.9)}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-surface-container px-2.5 text-xs font-semibold text-on-surface active:opacity-85"
              >
                <VolumeIcon size={14} />
                <span>Cümleyi Dinle</span>
              </button>
            </div>
            <div className="mt-1.5 text-base font-medium leading-loose text-on-surface">
              <RubyText segments={card.exSegments} showFurigana={showFurigana} />
            </div>
            <p className="mt-1 text-xs text-on-surface-variant">{card.exTr}</p>
          </div>

          {conjugations && (
            <div className="rounded-m3-md border border-outline-variant/45 bg-surface-low p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Canlı Çekim Tablosu
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {conjugations.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-m3-sm bg-surface-lowest px-2.5 py-2 border border-outline-variant/35"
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

          {(card.kanjis.length > 0 || homophones.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {card.kanjis.slice(0, 6).map((kanji) => {
                const count = (dataset.kanjiIndex.get(kanji) || []).length
                if (count <= 1) return null
                return (
                  <button
                    key={kanji}
                    type="button"
                    onClick={() => {
                      onClose()
                      onOpenKanji(kanji)
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-outline-variant/70 bg-surface-low px-2.5 text-xs font-medium text-on-surface active:bg-surface-high"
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
                    onClick={() => onSelectCard(hid)}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-tertiary-container px-2.5 text-xs font-semibold text-on-tertiary-container active:opacity-85"
                  >
                    <span>Eşsesli:</span>
                    <span className="jp-font">{hc.jp}</span>
                  </button>
                )
              })}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-outline-variant/40 pt-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSpeak(card.kana, 0.94)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-surface-container px-3.5 text-xs font-semibold text-on-surface active:opacity-85"
              >
                <VolumeIcon size={16} />
                <span>Dinle</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleStar(card.id)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold active:opacity-85 ${
                  isStarred
                    ? 'bg-tertiary-container text-on-tertiary-container'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                <StarIcon size={15} filled={isStarred} />
                <span>{isStarred ? 'Yıldızlı' : 'Yıldızla'}</span>
              </button>
            </div>

            <button
              id="kotobashi-modal-study-btn"
              type="button"
              onClick={() => onStudyCard(card)}
              className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-4 text-xs font-semibold text-on-primary active:opacity-90"
            >
              Bu Kartla Çalış
            </button>
          </div>
        </div>
      </div>
    </div>
  )
})
