import { memo, useCallback, useMemo, useState } from 'react'
import { VolumeIcon } from '../../../../components/Icons'
import { IDIOM_PACKS, PHONETIC_ITEMS, SOV_EXAMPLES } from '../linguistics'
import { speakJapanese } from '../speech'
import type { KotobashiCard, KotobashiDataset } from '../types'

interface BridgeLabTabProps {
  dataset: KotobashiDataset
  onAwardXp: (amount: number) => void
  onOpenCardModal: (cardId: number) => void
  onJumpToDeck30: () => void
  onToast: (message: string) => void
}

const SOV_TONES = [
  'bg-primary-container/75 text-on-primary-container border-primary/35',
  'bg-secondary-container/80 text-on-secondary-container border-secondary/35',
  'bg-tertiary-container/80 text-on-tertiary-container border-tertiary/35',
  'bg-surface-high text-on-surface border-outline-variant',
  'bg-primary-container/50 text-on-surface border-primary/25',
  'bg-tertiary-container/50 text-on-surface border-tertiary/25',
] as const

interface MatchRound {
  jpCards: KotobashiCard[]
  trCards: KotobashiCard[]
}

function createMatchRound(pool: KotobashiCard[]): MatchRound {
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = tmp
  }
  const picked = shuffled.slice(0, 6)
  const trCards = [...picked]
  for (let i = trCards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = trCards[i]
    trCards[i] = trCards[j]
    trCards[j] = tmp
  }
  return { jpCards: picked, trCards }
}

export const BridgeLabTab = memo(function BridgeLabTab({
  dataset,
  onAwardXp,
  onOpenCardModal,
  onJumpToDeck30,
  onToast,
}: BridgeLabTabProps) {
  // Module A: SOV Sentence Mirror
  const [sovIdx, setSovIdx] = useState(0)
  const [activeTokenIdx, setActiveTokenIdx] = useState<number | null>(null)
  const sov = SOV_EXAMPLES[sovIdx]

  // Module B: Ikileme Matching Game
  const [round, setRound] = useState<MatchRound>(() => createMatchRound(dataset.ikilemeCards))
  const [selJp, setSelJp] = useState<number | null>(null)
  const [selTr, setSelTr] = useState<number | null>(null)
  const [matchedIds, setMatchedIds] = useState<number[]>([])
  const [matchMsg, setMatchMsg] = useState('Bir Japonca ikileme ve Türkçe karşılığını seç')

  // Module C: Idiom / Proverb Bridge
  const [idiomPack, setIdiomPack] = useState<'yoji' | 'proverb' | 'body'>('yoji')

  const matchedSet = useMemo(() => new Set(matchedIds), [matchedIds])

  const handleSpeak = useCallback(
    (text: string, rate = 0.92) => {
      if (!speakJapanese(text, rate)) {
        onToast('Tarayıcı sesli okumayı desteklemiyor')
      }
    },
    [onToast],
  )

  const evaluateMatch = useCallback(
    (jpId: number | null, trId: number | null) => {
      if (jpId === null || trId === null) return
      if (jpId === trId) {
        const card = dataset.cardById[jpId]
        const nextCount = matchedIds.length + 1
        setMatchedIds((prev) => [...prev, jpId])
        onAwardXp(8)
        setMatchMsg(
          nextCount >= 6
            ? 'Tümü eşleşti! Yeni Tur ile devam edebilirsin.'
            : `Doğru: ${card.jp} (${card.trRead}) = ${card.tr}`,
        )
      } else {
        setMatchMsg('Eşleşmedi — tekrar dene')
      }
      setSelJp(null)
      setSelTr(null)
    },
    [dataset.cardById, matchedIds.length, onAwardXp],
  )

  const handlePickJp = (id: number) => {
    if (matchedSet.has(id)) return
    const card = dataset.cardById[id]
    if (card) speakJapanese(card.kana, 0.94)
    if (selTr !== null) {
      evaluateMatch(id, selTr)
    } else {
      setSelJp(id)
    }
  }

  const handlePickTr = (id: number) => {
    if (matchedSet.has(id)) return
    if (selJp !== null) {
      evaluateMatch(selJp, id)
    } else {
      setSelTr(id)
    }
  }

  const handleNewRound = () => {
    setRound(createMatchRound(dataset.ikilemeCards))
    setMatchedIds([])
    setSelJp(null)
    setSelTr(null)
    setMatchMsg('Bir Japonca ikileme ve Türkçe karşılığını seç')
  }

  const idiomCards = useMemo(() => {
    return IDIOM_PACKS[idiomPack]
      .map((jp) => dataset.cards.find((c) => c.jp === jp))
      .filter((c): c is KotobashiCard => Boolean(c))
  }, [dataset.cards, idiomPack])

  return (
    <div className="space-y-4">
      {/* Module A: SOV Sentence Mirror */}
      <section className="rounded-m3-xl border border-outline-variant/45 bg-surface-container p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-on-surface">SOV Cümle Aynası</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">
              İki dil de Özne + Nesne + Yüklem sırasını izler. Bloğa dokunup eşleşmeyi gör ve dinle.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSpeak(sov.pairs.map((p) => p[0]).join(''), 0.88)}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-surface-lowest px-3 text-xs font-semibold text-on-surface active:bg-surface-high"
          >
            <VolumeIcon size={14} />
            <span>Dinle</span>
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {SOV_EXAMPLES.map((item, idx) => (
            <button
              key={item.title}
              type="button"
              onClick={() => {
                setSovIdx(idx)
                setActiveTokenIdx(null)
              }}
              className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold ${
                idx === sovIdx
                  ? 'bg-primary text-on-primary'
                  : 'border border-outline-variant/70 bg-surface-lowest text-on-surface-variant'
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>

        <div className="rounded-m3-lg border border-outline-variant/40 bg-surface-low p-3.5 space-y-3">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Japonca Sıra (Kelime + Ek)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {sov.pairs.map((pair, idx) => {
                const highlighted = activeTokenIdx === idx
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveTokenIdx(idx)
                      handleSpeak(pair[0], 0.92)
                    }}
                    className={`rounded-m3-sm border px-2.5 py-1.5 text-left transition-transform ${
                      SOV_TONES[idx % SOV_TONES.length]
                    } ${highlighted ? 'ring-2 ring-primary -translate-y-0.5' : ''}`}
                  >
                    <div className="jp-font text-sm font-semibold">{pair[0]}</div>
                    <div className="text-[10px] opacity-80">{pair[1]}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="text-center text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
            Birebir sıra eşleşmesi
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Türkçe Karşılık
            </p>
            <div className="flex flex-wrap gap-1.5">
              {sov.pairs.map((pair, idx) => {
                const highlighted = activeTokenIdx === idx
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveTokenIdx(idx)
                      handleSpeak(pair[0], 0.92)
                    }}
                    className={`rounded-m3-sm border px-2.5 py-1.5 text-left transition-transform ${
                      SOV_TONES[idx % SOV_TONES.length]
                    } ${highlighted ? 'ring-2 ring-primary -translate-y-0.5' : ''}`}
                  >
                    <div className="text-xs font-semibold">{pair[2]}</div>
                    <div className="text-[10px] opacity-75">#{idx + 1}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <p className="border-t border-outline-variant/40 pt-2.5 text-xs leading-relaxed text-on-surface-variant">
            {sov.note}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-m3-sm bg-surface-low p-2.5">
            <span className="jp-font font-semibold text-primary">に (ni)</span> → -e / -a, -de
            <p className="mt-0.5 text-[11px] text-on-surface-variant">学校に = okula</p>
          </div>
          <div className="rounded-m3-sm bg-surface-low p-2.5">
            <span className="jp-font font-semibold text-primary">で (de)</span> → -de / -da, ile
            <p className="mt-0.5 text-[11px] text-on-surface-variant">家で = evde</p>
          </div>
          <div className="rounded-m3-sm bg-surface-low p-2.5">
            <span className="jp-font font-semibold text-primary">から (kara)</span> → -den / -dan
            <p className="mt-0.5 text-[11px] text-on-surface-variant">東京から = Tokyo&apos;dan</p>
          </div>
          <div className="rounded-m3-sm bg-surface-low p-2.5">
            <span className="jp-font font-semibold text-primary">の (no)</span> → -in / -ın
            <p className="mt-0.5 text-[11px] text-on-surface-variant">私の本 = benim kitabım</p>
          </div>
        </div>
      </section>

      {/* Module B: Ikileme Matching Game */}
      <section className="rounded-m3-xl border border-outline-variant/45 bg-surface-container p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-on-surface">
              İkileme Eşleştirme ({dataset.ikilemeCards.length} havuz)
            </h2>
            <p className="text-xs text-on-surface-variant">
              Eşleşme: <strong className="tabular-nums text-on-surface">{matchedIds.length}/6</strong>
            </p>
          </div>
          <button
            id="kotobashi-match-reset"
            type="button"
            onClick={handleNewRound}
            className="h-9 rounded-full bg-primary px-3.5 text-xs font-semibold text-on-primary active:opacity-90"
          >
            Yeni Tur
          </button>
        </div>

        <div className="space-y-2.5">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Japonca İkileme
            </p>
            <div className="grid grid-cols-2 gap-2">
              {round.jpCards.map((c) => {
                const done = matchedSet.has(c.id)
                const selected = selJp === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={done}
                    onClick={() => handlePickJp(c.id)}
                    className={`rounded-m3-md border p-2.5 text-center ${
                      done
                        ? 'border-primary/40 bg-primary-container/60 text-on-primary-container opacity-65'
                        : selected
                          ? 'border-primary bg-secondary-container text-on-secondary-container'
                          : 'border-outline-variant/60 bg-surface-lowest text-on-surface'
                    }`}
                  >
                    <div className="jp-font text-base font-semibold">{c.jp}</div>
                    <div className="text-[11px] font-medium text-primary">{c.trRead}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Türkçe Karşılığı
            </p>
            <div className="grid grid-cols-2 gap-2">
              {round.trCards.map((c) => {
                const done = matchedSet.has(c.id)
                const selected = selTr === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={done}
                    onClick={() => handlePickTr(c.id)}
                    className={`flex min-h-[54px] items-center justify-center rounded-m3-md border px-2.5 py-2 text-center text-xs font-semibold leading-snug ${
                      done
                        ? 'border-primary/40 bg-primary-container/60 text-on-primary-container opacity-65'
                        : selected
                          ? 'border-primary bg-secondary-container text-on-secondary-container'
                          : 'border-outline-variant/60 bg-surface-lowest text-on-surface'
                    }`}
                  >
                    {c.tr.split(';')[0]}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <p className="text-xs font-medium text-on-surface-variant">{matchMsg}</p>
      </section>

      {/* Module C: Yojijukugo & Proverbs */}
      <section className="rounded-m3-xl border border-outline-variant/45 bg-surface-container p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-on-surface">
              Dört Kanjilik Deyimler (四字熟語) &amp; Atasözleri
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Dinlemek ve detayı görmek için karta dokun
            </p>
          </div>
          <button
            type="button"
            onClick={onJumpToDeck30}
            className="h-8 shrink-0 rounded-full bg-surface-lowest px-3 text-xs font-semibold text-primary border border-outline-variant/70 active:bg-surface-high"
          >
            Deste 30
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ['yoji', '四字熟語'],
              ['proverb', 'Atasözleri'],
              ['body', 'Deyimler'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setIdiomPack(key)}
              className={`h-8 rounded-full text-xs font-semibold ${
                idiomPack === key
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'border border-outline-variant/70 bg-surface-lowest text-on-surface-variant'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {idiomCards.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                speakJapanese(c.kana, 0.92)
                onOpenCardModal(c.id)
              }}
              className="rounded-m3-md border border-outline-variant/45 bg-surface-lowest p-3 text-left active:bg-surface-high space-y-1"
            >
              <div className="jp-font text-base font-semibold text-on-surface">{c.jp}</div>
              <div className="text-[11px] font-semibold text-primary">{c.trRead}</div>
              <div className="line-clamp-2 text-xs text-on-surface-variant">
                {c.tr.split('(')[0].trim()}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Module D: Turkish-Friendly Pronunciation Cheat Sheet */}
      <section className="rounded-m3-xl border border-outline-variant/45 bg-surface-container p-4 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-on-surface">
            Türkçe Kulağıyla Japonca Ses Haritası
          </h2>
          <p className="mt-0.5 text-xs text-on-surface-variant">
            Dinlemek için herhangi bir ses kutusuna dokun
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {PHONETIC_ITEMS.map((item) => (
            <button
              key={item.kana}
              type="button"
              onClick={() => handleSpeak(item.speakText, 0.9)}
              className="rounded-m3-md border border-outline-variant/45 bg-surface-lowest p-2.5 text-left active:bg-surface-high"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="jp-font text-sm font-semibold text-on-surface">{item.kana}</span>
                <span className="rounded-full bg-primary-container px-2 py-0.5 text-[11px] font-semibold text-on-primary-container">
                  {item.trSound}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-on-surface-variant">Romaji: {item.romaji}</p>
              <p className="jp-font mt-0.5 truncate text-[11px] text-on-surface-variant">
                {item.example}
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
})
