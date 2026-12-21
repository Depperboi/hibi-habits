import { memo, useState } from 'react'
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ReadingIcon,
} from '../../components/Icons'

type PassageLang = 'en' | 'tr' | 'jp'

interface PracticePassage {
  title: string
  focus: string
  body: string
  reading?: string
}

const PASSAGES: Record<PassageLang, readonly PracticePassage[]> = {
  en: [
    {
      title: 'The Rainbow Passage (Opening)',
      focus: 'Keep vocal weight light and glide smoothly across vowel transitions.',
      body: 'When the sunlight strikes raindrops in the air, they act as a prism and form a rainbow. The rainbow is a division of white light into many beautiful colors. These take the shape of a long round arch, with its path high above, and its two ends apparently beyond the horizon.',
    },
    {
      title: 'Everyday Café Order',
      focus: 'Practice natural pitch melody and gentle upward inflection on greetings.',
      body: 'Hi there! Could I please get a medium iced oat latte with a little vanilla? Oh, and if you still have those warm almond croissants, I would love one of those too. Thank you so much, have a lovely afternoon!',
    },
    {
      title: 'Soft Resonance Flow',
      focus: 'Feel a bright buzz near the front of your mouth and lips on M, N, and Z sounds.',
      body: 'Many moons ago, mellow winds moved smoothly over misty meadows. Lazy bees buzzed softly near sunny zinnias while silver streams shimmered beneath breezy skies.',
    },
    {
      title: 'Short Storytelling',
      focus: 'Maintain steady breath support without dropping pitch at the end of sentences.',
      body: 'By the time the evening train arrived, the sky had shifted from pale blue to a soft rose gold. She stepped onto the quiet platform, took an unhurried breath, and smiled as the streetlights flickered awake one by one.',
    },
  ],
  tr: [
    {
      title: 'Gökkuşağı Pasajı',
      focus: 'Ünlü geçişlerinde yumuşak tonlama ve ön rezonans koru.',
      body: 'Güneş ışığı havadaki yağmur damlalarına vurduğunda, damlalar bir prizma gibi davranarak gökkuşağını oluşturur. Gökkuşağı, beyaz ışığın pek çok güzel renge ayrılmasıdır. Gökyüzünde yüksek bir kemer çizer ve iki ucu ufkun ötesinde kaybolur.',
    },
    {
      title: 'Günlük Kafe Sohbeti',
      focus: 'Doğal vurgu ve rahat konuşma temposuyla oku.',
      body: 'Merhaba, kolay gelsin! Orta boy buzlu bir filtre kahve alabilir miyim, biraz da süt ekleyebilirseniz harika olur. Yanına taze poğaça kaldıysa bir tane de ondan rica edeyim. Çok teşekkür ederim, iyi çalışmalar!',
    },
    {
      title: 'Yumuşak Ses Isınması',
      focus: 'M, N, L ve Y seslerinde boğazı kasmadan öne odaklan.',
      body: 'Mavi martılar limanın üzerinde süzülürken ılık meltem yaprakları hafifçe sallıyordu. Minik yağmur damlaları pencere camında ince çizgiler bırakarak yavaşça aşağı kaydı.',
    },
    {
      title: 'Akıcı Anlatım',
      focus: 'Cümle sonlarında ses ağırlığını artırmadan nefesini dengeli kullan.',
      body: 'Akşamüstü yürüyüşe çıktığında sokaklar yeni yeni sakinleşiyordu. Fırından gelen sıcak ekmek kokusu rüzgârla karışıyor, günün tüm yorgunluğu birkaç derin nefesle geride kalıyordu.',
    },
  ],
  jp: [
    {
      title: '自己紹介 (Self-Introduction)',
      focus: 'Keep pitch transitions crisp and airy across polite endings (です・ます).',
      body: 'こんにちは。毎日少しずつ日本語と声の練習をしています。本を読んだり、絵を描いたりするのが好きです。これからも楽しく続けていきたいです。よろしくお願いします。',
      reading:
        'こんにちは。まいにち すこしずつ にほんごと こえの れんしゅうを しています。ほんを よんだり、えを かいたり するのが すきです。これからも たのしく つづけて いきたいです。よろしく おねがいします。',
    },
    {
      title: 'カフェでの会話 (Café)',
      focus: 'Practice warm, bright vowel placement on い (i) and え (e) sounds.',
      body: 'すみません、温かい抹茶ラテを一つお願いします。あ、甘さは控えめで大丈夫です。店内でゆっくり飲んでいきますね。ありがとうございます！',
      reading:
        'すみません、あたたかい まっちゃラテを ひとつ おねがいします。あ、あまさは ひかえめで だいじょうぶです。てんないで ゆっくり のんでいきますね。ありがとうございます！',
    },
    {
      title: '北風と太陽 (North Wind & Sun)',
      focus: 'Steady phrasing and gentle consonant articulation.',
      body: 'ある日、北風と太陽が、どちらが強いか比べ合うことになりました。そこへ暖かいコートを着た旅人が歩いてきました。二人は、旅人のコートを脱がせた方を勝ちにしようと決めました。',
      reading:
        'あるひ、きたかぜと たいようが、どちらが つよいか くらべあうことに なりました。そこへ あたたかい コートを きた たびびとが あるいてきました。ふたりは、たびびとの コートを ぬがせた ほうを かちにしようと きめました。',
    },
  ],
}

const LANG_TABS: readonly { id: PassageLang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'tr', label: 'Türkçe' },
  { id: 'jp', label: '日本語' },
]

export const PracticePassagesCard = memo(function PracticePassagesCard() {
  const [expanded, setExpanded] = useState(false)
  const [lang, setLang] = useState<PassageLang>('en')
  const [index, setIndex] = useState(0)
  const [showJpKana, setShowJpKana] = useState(false)

  const list = PASSAGES[lang]
  const safeIdx = index % list.length
  const passage = list[safeIdx]

  const handleSelectLang = (next: PassageLang) => {
    setLang(next)
    setIndex(0)
  }

  return (
    <section
      aria-label="Read-aloud practice passages"
      className="rounded-m3-lg border border-outline-variant/45 bg-surface-low overflow-hidden"
    >
      <button
        id="voice-passages-expand-toggle"
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-surface-container"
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
              English, Türkçe &amp; 日本語 scripts for timed practice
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

          <div className="rounded-m3-md border border-outline-variant/40 bg-surface-lowest p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-on-surface">{passage.title}</h3>
              <span className="shrink-0 text-[11px] font-medium text-on-surface-variant tabular-nums">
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

          <div className="flex items-center justify-between gap-2">
            <button
              id="voice-passage-prev"
              type="button"
              onClick={() => setIndex((prev) => (prev - 1 + list.length) % list.length)}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-surface-container px-3 text-xs font-semibold text-on-surface active:opacity-85"
            >
              <ChevronLeftIcon size={15} />
              <span>Previous</span>
            </button>
            <button
              id="voice-passage-next"
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % list.length)}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-surface-container px-3 text-xs font-semibold text-on-surface active:opacity-85"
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
