import { memo, useMemo, useState } from 'react'
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ReadingIcon,
  ShuffleIcon,
} from '../../components/Icons'
import {
  PASSAGES,
  PASSAGE_PACKS,
  getPassagesFor,
  type ConcretePassagePack,
  type PassageLang,
  type PassagePack,
} from './practicePassagesData'

const LANG_TABS: readonly { id: PassageLang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'tr', label: 'Türkçe' },
  { id: 'jp', label: '日本語' },
]

const PACK_BADGE_LABEL: Record<ConcretePassagePack, string> = {
  original: 'Original',
  conversation: 'Conversation',
  stories: 'Story',
  drills: 'Drill',
}

export const PracticePassagesCard = memo(function PracticePassagesCard() {
  const [expanded, setExpanded] = useState(false)
  const [lang, setLang] = useState<PassageLang>('en')
  const [pack, setPack] = useState<PassagePack>('original')
  const [index, setIndex] = useState(0)
  const [showJpKana, setShowJpKana] = useState(false)

  const list = useMemo(() => getPassagesFor(lang, pack), [lang, pack])
  const safeIdx = list.length > 0 ? index % list.length : 0
  const passage = list[safeIdx] ?? PASSAGES[lang][0]

  const handleSelectLang = (next: PassageLang) => {
    setLang(next)
    setIndex(0)
  }

  const handleSelectPack = (next: PassagePack) => {
    setPack(next)
    setIndex(0)
  }

  const handleRandomPassage = () => {
    if (list.length <= 1) return
    let nextIdx = safeIdx
    while (nextIdx === safeIdx) {
      nextIdx = Math.floor(Math.random() * list.length)
    }
    setIndex(nextIdx)
  }

  return (
    <section
      aria-label="Read-aloud practice passages"
      className="rounded-m3-lg border border-outline-variant/45 bg-surface-low [overflow-anchor:none]"
    >
      <button
        id="voice-passages-expand-toggle"
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-surface-container ${
          expanded ? 'rounded-t-m3-lg' : 'rounded-m3-lg'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container text-primary">
            <ReadingIcon size={18} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-on-surface">
              Read-Aloud Passages
            </p>
            <p className="truncate text-xs text-on-surface-variant">
              Original benchmark + conversation, stories &amp; drills
            </p>
          </div>
        </div>
        <ChevronDownIcon
          size={20}
          className={`shrink-0 text-on-surface-variant ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-outline-variant/40 p-4">
          {/* Language Switcher & JP Kana Toggle */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-full border border-outline-variant/60 bg-surface-container p-0.5">
              {LANG_TABS.map((tab) => {
                const active = lang === tab.id
                return (
                  <button
                    key={tab.id}
                    id={`voice-passage-lang-${tab.id}`}
                    type="button"
                    onClick={() => handleSelectLang(tab.id)}
                    className={`h-8 rounded-full px-3 text-xs font-semibold ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant active:bg-surface-high'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {lang === 'jp' && (
              <button
                id="voice-passage-jp-kana"
                type="button"
                onClick={() => setShowJpKana((prev) => !prev)}
                className={`h-8 rounded-full px-2.5 text-[11px] font-semibold ${
                  showJpKana
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                {showJpKana ? 'かな ON' : 'かな'}
              </button>
            )}
          </div>

          {/* Pack Selector (Original benchmark preserved intact + varied practice packs) */}
          <div
            role="group"
            aria-label="Passage pack"
            className="flex flex-wrap items-center gap-1.5"
          >
            {PASSAGE_PACKS.map((p) => {
              const active = pack === p.id
              const count = getPassagesFor(lang, p.id).length
              return (
                <button
                  key={p.id}
                  id={`voice-passage-pack-${p.id}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectPack(p.id)}
                  className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ${
                    active
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'border border-outline-variant/65 bg-surface-lowest/70 text-on-surface-variant active:bg-surface-high'
                  }`}
                >
                  <span>{p.label}</span>
                  <span className="opacity-70 tabular-nums">{count}</span>
                </button>
              )
            })}
          </div>

          {/* Passage Reader Card */}
          <div className="min-h-[212px] rounded-m3-md border border-outline-variant/40 bg-surface-lowest p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <h3 className="text-sm font-semibold text-on-surface">{passage.title}</h3>
                {pack === 'all' && (
                  <span className="shrink-0 rounded-full bg-surface-container px-2 py-0.5 text-[10px] font-semibold text-on-surface-variant">
                    {PACK_BADGE_LABEL[passage.pack]}
                  </span>
                )}
              </div>
              <span className="shrink-0 pt-0.5 text-[11px] font-medium text-on-surface-variant tabular-nums">
                {safeIdx + 1} / {list.length}
              </span>
            </div>

            <p className="rounded-m3-sm bg-tertiary-container/60 px-2.5 py-1.5 text-xs font-medium text-on-tertiary-container">
              {passage.focus}
            </p>

            <p
              className={`text-[15px] leading-relaxed text-on-surface ${
                lang === 'jp' ? 'jp-font leading-loose' : ''
              }`}
            >
              {lang === 'jp' && showJpKana && passage.reading ? passage.reading : passage.body}
            </p>
          </div>

          {/* Navigation: Previous / Shuffle / Next */}
          <div className="flex items-center justify-between gap-2">
            <button
              id="voice-passage-prev"
              type="button"
              onClick={() => setIndex((prev) => (prev - 1 + list.length) % list.length)}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-surface-container px-3 text-xs font-semibold text-on-surface active:bg-surface-high"
            >
              <ChevronLeftIcon size={15} />
              <span>Previous</span>
            </button>

            <button
              id="voice-passage-shuffle"
              type="button"
              onClick={handleRandomPassage}
              aria-label="Random passage in this pack"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-outline-variant/65 bg-surface-lowest/70 px-3 text-xs font-semibold text-on-surface-variant active:bg-surface-high"
            >
              <ShuffleIcon size={14} />
              <span>Random</span>
            </button>

            <button
              id="voice-passage-next"
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % list.length)}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-surface-container px-3 text-xs font-semibold text-on-surface active:bg-surface-high"
            >
              <span>Next</span>
              <ChevronRightIcon size={15} />
            </button>
          </div>
        </div>
      )}
    </section>
  )
})
