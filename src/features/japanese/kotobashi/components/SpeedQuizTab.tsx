import { memo, useCallback, useEffect, useState } from 'react'
import { VolumeIcon } from '../../../../components/Icons'
import { speakJapanese } from '../speech'
import type { KotobashiCard, KotobashiDataset, SrsRecord } from '../types'
import { RubyText } from './RubyText'

type QuizMode = 'jp-tr' | 'tr-jp' | 'kanji-read' | 'audio-tr'

interface QuizQuestion {
  target: KotobashiCard
  choices: KotobashiCard[]
}

interface SpeedQuizTabProps {
  dataset: KotobashiDataset
  srs: Record<string, SrsRecord>
  starredSet: Set<number>
  showFurigana: boolean
  onAwardXp: (amount: number) => void
  onEnsureStarred: (cardId: number) => void
  onToast: (message: string) => void
}

function buildQuestion(
  dataset: KotobashiDataset,
  srs: Record<string, SrsRecord>,
  starredSet: Set<number>,
  scope: string,
  mode: QuizMode,
): QuizQuestion {
  let pool = dataset.cards
  if (scope === 'set1') pool = dataset.cards.filter((c) => c.setNum === 1)
  else if (scope === 'set2') pool = dataset.cards.filter((c) => c.setNum === 2)
  else if (scope === 'set3') pool = dataset.cards.filter((c) => c.setNum === 3)
  else if (scope === 'N5' || scope === 'N4' || scope === 'N3' || scope === 'N2' || scope === 'N1') {
    pool = dataset.cards.filter((c) => c.level === scope)
  } else if (scope === 'starred') {
    pool = dataset.cards.filter((c) => starredSet.has(c.id))
  } else if (scope === 'due') {
    const now = Date.now()
    pool = dataset.cards.filter((c) => {
      const rec = srs[String(c.id)]
      return Boolean(rec && rec.due <= now)
    })
  } else if (scope.startsWith('d')) {
    const dId = Number(scope.slice(1))
    pool = dataset.cards.filter((c) => c.deck === dId)
  }

  if (mode === 'kanji-read') {
    pool = pool.filter((c) => c.kanjis.length > 0)
  }
  if (pool.length < 4) {
    pool = mode === 'kanji-read' ? dataset.cards.filter((c) => c.kanjis.length > 0) : dataset.cards
  }

  const target = pool[Math.floor(Math.random() * pool.length)]
  const samePos = pool.filter(
    (c) => c.id !== target.id && c.pos === target.pos && c.tr !== target.tr && c.kana !== target.kana,
  )
  const others = pool.filter(
    (c) => c.id !== target.id && c.tr !== target.tr && c.kana !== target.kana,
  )
  const source = samePos.length >= 3 ? samePos : others
  const distractors: KotobashiCard[] = []
  const used = new Set<number>([target.id])

  let attempts = 0
  while (distractors.length < 3 && used.size < source.length + 1 && attempts < 80) {
    attempts++
    const cand = source[Math.floor(Math.random() * source.length)]
    if (cand && !used.has(cand.id)) {
      used.add(cand.id)
      distractors.push(cand)
    }
  }

  const choices = [target, ...distractors]
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = choices[i]
    choices[i] = choices[j]
    choices[j] = tmp
  }

  return { target, choices }
}

export const SpeedQuizTab = memo(function SpeedQuizTab({
  dataset,
  srs,
  starredSet,
  showFurigana,
  onAwardXp,
  onEnsureStarred,
  onToast,
}: SpeedQuizTabProps) {
  const [scope, setScope] = useState('set3')
  const [mode, setMode] = useState<QuizMode>('jp-tr')
  const [streak, setStreak] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [total, setTotal] = useState(0)
  const [pickedId, setPickedId] = useState<number | null>(null)
  const [question, setQuestion] = useState<QuizQuestion>(() =>
    buildQuestion(dataset, srs, starredSet, 'set3', 'jp-tr'),
  )

  const nextQuestion = useCallback(
    (nextScope = scope, nextMode = mode) => {
      const q = buildQuestion(dataset, srs, starredSet, nextScope, nextMode)
      setQuestion(q)
      setPickedId(null)
      if (nextMode === 'audio-tr') {
        speakJapanese(q.target.kana, 0.94)
      }
    },
    [dataset, srs, starredSet, scope, mode],
  )

  useEffect(() => {
    if (mode === 'audio-tr') {
      speakJapanese(question.target.kana, 0.94)
    }
  }, [mode, question.target.id, question.target.kana])

  const handlePick = (choiceId: number) => {
    if (pickedId !== null) return
    setPickedId(choiceId)
    setTotal((t) => t + 1)
    if (choiceId === question.target.id) {
      setCorrect((c) => c + 1)
      setStreak((s) => s + 1)
      onAwardXp(10)
    } else {
      setStreak(0)
      onEnsureStarred(question.target.id)
    }
  }

  const handleSpeak = (text: string) => {
    if (!speakJapanese(text, 0.94)) {
      onToast('Tarayıcı sesli okumayı desteklemiyor')
    }
  }

  const { target, choices } = question
  const answered = pickedId !== null
  const isCorrect = pickedId === target.id

  return (
    <div className="space-y-3.5">
      {/* Scope & Mode Controls */}
      <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-on-surface">Hızlı Çoktan Seçmeli Quiz</h2>
            <p className="text-[11px] text-on-surface-variant">
              Yanlışlar otomatik yıldızlanır
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs tabular-nums">
            <span className="rounded-full bg-tertiary-container px-2.5 py-1 font-semibold text-on-tertiary-container">
              Seri {streak}
            </span>
            <span className="rounded-full bg-surface-container px-2.5 py-1 font-semibold text-on-surface">
              {correct}/{total}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            id="kotobashi-quiz-scope"
            aria-label="Quiz kapsamı"
            value={scope}
            onChange={(e) => {
              setScope(e.target.value)
              nextQuestion(e.target.value, mode)
            }}
            className="h-9 rounded-m3-sm border border-outline-variant/80 bg-surface-lowest px-2.5 text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="set3">Set 3 (21–30)</option>
            <option value="all">Tüm 3.000 Kelime</option>
            <option value="set2">Set 2 (11–20)</option>
            <option value="set1">Set 1 (01–10)</option>
            <option value="due">Tekrar Bekleyenler</option>
            <option value="starred">Sadece Yıldızlılar</option>
            <option value="N5">Seviye: N5</option>
            <option value="N4">Seviye: N4</option>
            <option value="N3">Seviye: N3</option>
            <option value="N2">Seviye: N2</option>
            <option value="N1">Seviye: N1</option>
            {dataset.decks.map((d) => (
              <option key={d.id} value={`d${d.id}`}>
                Deste {String(d.id).padStart(2, '0')}: {d.title}
              </option>
            ))}
          </select>

          <select
            id="kotobashi-quiz-mode"
            aria-label="Quiz modu"
            value={mode}
            onChange={(e) => {
              const nextM = e.target.value as QuizMode
              setMode(nextM)
              nextQuestion(scope, nextM)
            }}
            className="h-9 rounded-m3-sm border border-outline-variant/80 bg-surface-lowest px-2.5 text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="jp-tr">Japonca → Türkçe</option>
            <option value="tr-jp">Türkçe → Japonca</option>
            <option value="kanji-read">Kanji → Okunuş</option>
            <option value="audio-tr">Dinle → Türkçe</option>
          </select>
        </div>
      </section>

      {/* Active Question Card */}
      <section className="rounded-m3-xl border border-outline-variant/50 bg-surface-container p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 text-[11px] text-on-surface-variant">
          <span className="truncate font-medium">
            #{target.id} · Set {target.setNum} · {target.level} · {target.posTr}
          </span>
          <button
            id="kotobashi-quiz-speak"
            type="button"
            onClick={() => handleSpeak(target.kana)}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-surface-lowest px-2.5 text-xs font-semibold text-on-surface active:bg-surface-high"
          >
            <VolumeIcon size={14} />
            <span>Dinle</span>
          </button>
        </div>

        {/* Prompt */}
        <div className="py-3 text-center">
          {mode === 'jp-tr' && (
            <div className="space-y-2">
              <RubyText
                segments={target.wordSegments}
                showFurigana={showFurigana}
                className="text-4xl font-semibold text-on-surface"
              />
              <p className="text-xs font-semibold text-primary">{target.trRead}</p>
            </div>
          )}

          {mode === 'tr-jp' && (
            <p className="text-2xl font-semibold leading-snug text-on-surface">{target.tr}</p>
          )}

          {mode === 'kanji-read' && (
            <div className="space-y-1.5">
              <p className="jp-font text-4xl font-semibold text-on-surface">{target.jp}</p>
              <p className="text-xs text-on-surface-variant">Doğru okunuş hangisi?</p>
            </div>
          )}

          {mode === 'audio-tr' && (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => handleSpeak(target.kana)}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-on-primary active:opacity-90"
                aria-label="Soruyu tekrar dinle"
              >
                <VolumeIcon size={26} />
              </button>
              <p className="text-xs text-on-surface-variant">
                Dinle ve doğru Türkçe anlamı seç
              </p>
            </div>
          )}
        </div>

        {/* Options */}
        <div className="space-y-2">
          {choices.map((ch) => {
            const isTarget = ch.id === target.id
            const isPicked = pickedId === ch.id

            let styleClass =
              'border-outline-variant/60 bg-surface-lowest text-on-surface active:bg-surface-high'
            if (answered) {
              if (isTarget) {
                styleClass = 'border-primary bg-primary-container text-on-primary-container'
              } else if (isPicked) {
                styleClass = 'border-error bg-error-container text-on-error-container'
              } else {
                styleClass = 'border-outline-variant/35 bg-surface-low text-on-surface-variant opacity-70'
              }
            }

            return (
              <button
                key={ch.id}
                type="button"
                disabled={answered}
                onClick={() => handlePick(ch.id)}
                className={`w-full rounded-m3-md border px-4 py-3 text-left transition-colors ${styleClass}`}
              >
                {(mode === 'jp-tr' || mode === 'audio-tr') && (
                  <span className="text-sm font-semibold">{ch.tr}</span>
                )}
                {mode === 'tr-jp' && (
                  <span className="flex items-baseline gap-2">
                    <span className="jp-font text-lg font-semibold">{ch.jp}</span>
                    <span className="text-xs opacity-75">({ch.trRead})</span>
                  </span>
                )}
                {mode === 'kanji-read' && (
                  <span className="flex items-baseline gap-2">
                    <span className="jp-font text-base font-semibold">{ch.kana}</span>
                    <span className="text-xs font-medium opacity-80">· {ch.trRead}</span>
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Feedback */}
        {answered && (
          <div
            className={`rounded-m3-md p-3.5 space-y-2 ${
              isCorrect
                ? 'bg-primary-container/75 text-on-primary-container'
                : 'bg-error-container/75 text-on-error-container'
            }`}
          >
            <p className="text-xs font-semibold">
              {isCorrect ? 'Doğru! +10 XP' : 'Yanlış — tekrar için Yıldızlılara eklendi'}
            </p>
            <p className="text-sm text-on-surface">
              <strong className="jp-font">{target.jp}</strong> ({target.kana} · {target.trRead}) ={' '}
              <strong>{target.tr}</strong>
            </p>
            <p className="text-xs leading-relaxed text-on-surface-variant">{target.tip}</p>
            <button
              id="kotobashi-quiz-next"
              type="button"
              onClick={() => nextQuestion()}
              className="mt-1 inline-flex h-10 w-full items-center justify-center rounded-full bg-primary px-4 text-xs font-semibold text-on-primary active:opacity-90"
            >
              Sonraki Soru
            </button>
          </div>
        )}
      </section>
    </div>
  )
})
