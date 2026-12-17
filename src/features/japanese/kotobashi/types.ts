import type { DateKey } from '../../../types/habit'

export type KotobashiSection = 'cards' | 'quiz' | 'bridge' | 'dict' | 'backup'
export type StudyDirection = 'jp-tr' | 'tr-jp' | 'audio-tr'
export type ReadingMode = 'tr' | 'romaji' | 'both' | 'none'
export type SetViewFilter = 'set3' | 'set2' | 'set1' | 'all'
export type SrsRating = 1 | 2 | 3 | 4
export type JlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1'

export interface RubySegment {
  text: string
  rt?: string
}

export interface KotobashiDeck {
  id: number
  title: string
  jpTitle: string
  subtitle: string
  icon: string
}

export type RawCardTuple = [
  deck: number,
  jp: string,
  kana: string,
  tr: string,
  pos: string,
  level: JlptLevel,
  tip: string,
  exJp: string,
  exTr: string,
]

export interface RawKotobashiPayload {
  version: string
  title: string
  decks: KotobashiDeck[]
  cards: RawCardTuple[]
}

export interface KotobashiCard {
  id: number
  deck: number
  setNum: 1 | 2 | 3
  jp: string
  kana: string
  trRead: string
  romaji: string
  tr: string
  pos: string
  posTr: string
  level: JlptLevel
  tip: string
  exJp: string
  exPlain: string
  exSegments: RubySegment[]
  wordSegments: RubySegment[]
  exTr: string
  kanjis: string[]
  searchBlob: string
}

export interface KotobashiDataset {
  version: string
  title: string
  decks: KotobashiDeck[]
  deckMap: Record<number, KotobashiDeck>
  cards: KotobashiCard[]
  cardById: Record<number, KotobashiCard>
  kanjiIndex: Map<string, number[]>
  kanaIndex: Map<string, number[]>
  homophoneIds: Set<number>
  ikilemeCards: KotobashiCard[]
}

export interface SrsRecord {
  box: number
  ivl: number
  due: number
  reps: number
  mastered: boolean
}

export interface KotobashiPrefs {
  furigana: boolean
  reading: ReadingMode
  dir: StudyDirection
  autoSpeak: boolean
  deck: string
  setView: SetViewFilter
  activeSection: KotobashiSection
}

export interface KotobashiSessionState {
  deckKey: string
  currentCardId: number | null
  isFlipped: boolean
  shuffleSeed: number | null
  requeueIds: number[]
  sittingCount: number
  sittingStartedAt: number | null
  sittingLastReviewAt: number | null
}

export interface KotobashiPersistedState {
  srs: Record<string, SrsRecord>
  starred: number[]
  xp: number
  todayDate: DateKey
  todayCount: number
  prefs: KotobashiPrefs
  session: KotobashiSessionState
}

export interface KotobashiQuickSummary {
  masteredCount: number
  learningCount: number
  dueCount: number
  todayCount: number
  starredCount: number
  xp: number
  activeDeckKey: string
  currentCardId: number | null
  sittingCount: number
}

export interface ConjugationItem {
  label: string
  form: string
}
