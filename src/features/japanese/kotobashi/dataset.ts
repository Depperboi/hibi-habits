import {
  POS_LABELS,
  exToPlain,
  kanaToReading,
  normalizeSearch,
  parseExampleRuby,
  parseWordRuby,
} from './linguistics'
import type { KotobashiCard, KotobashiDataset, KotobashiDeck, RawKotobashiPayload } from './types'

let cachedDataset: KotobashiDataset | null = null
let pendingLoad: Promise<KotobashiDataset> | null = null

function hydrateDataset(raw: RawKotobashiPayload): KotobashiDataset {
  const deckMap: Record<number, KotobashiDeck> = {}
  for (const deck of raw.decks) {
    deckMap[deck.id] = deck
  }

  const kanjiIndex = new Map<string, number[]>()
  const kanaIndex = new Map<string, number[]>()
  const cardById: Record<number, KotobashiCard> = {}
  const ikilemeCards: KotobashiCard[] = []
  const cards: KotobashiCard[] = new Array(raw.cards.length)

  for (let i = 0; i < raw.cards.length; i++) {
    const [deck, jp, kana, tr, pos, level, tip, exJp, exTr] = raw.cards[i]
    const id = i + 1
    const trRead = kanaToReading(kana, true, pos)
    const romaji = kanaToReading(kana, false, pos)
    const kanjiMatches = jp.match(/[\u4e00-\u9faf]/g)
    const kanjis = kanjiMatches ? Array.from(new Set(kanjiMatches)) : []
    const setNum = (Math.floor((deck - 1) / 10) + 1) as 1 | 2 | 3

    const card: KotobashiCard = {
      id,
      deck,
      setNum,
      jp,
      kana,
      trRead,
      romaji,
      tr,
      pos,
      posTr: POS_LABELS[pos] || pos,
      level,
      tip,
      exJp,
      exPlain: exToPlain(exJp),
      exSegments: parseExampleRuby(exJp),
      wordSegments: parseWordRuby(jp, kana),
      exTr,
      kanjis,
      searchBlob: normalizeSearch(`${id} ${jp} ${kana} ${trRead} ${romaji} ${tr} ${tip}`),
    }

    cards[i] = card
    cardById[id] = card

    if (pos === 'ikileme') {
      ikilemeCards.push(card)
    }

    for (const k of kanjis) {
      let arr = kanjiIndex.get(k)
      if (!arr) {
        arr = []
        kanjiIndex.set(k, arr)
      }
      arr.push(id)
    }

    let kArr = kanaIndex.get(kana)
    if (!kArr) {
      kArr = []
      kanaIndex.set(kana, kArr)
    }
    kArr.push(id)
  }

  const homophoneIds = new Set<number>()
  kanaIndex.forEach((ids) => {
    if (ids.length > 1) {
      for (const id of ids) homophoneIds.add(id)
    }
  })

  return {
    version: raw.version,
    title: raw.title,
    decks: raw.decks,
    deckMap,
    cards,
    cardById,
    kanjiIndex,
    kanaIndex,
    homophoneIds,
    ikilemeCards,
  }
}

export function getCachedKotobashiDataset(): KotobashiDataset | null {
  return cachedDataset
}

export async function loadKotobashiDataset(): Promise<KotobashiDataset> {
  if (cachedDataset) return cachedDataset
  if (pendingLoad) return pendingLoad

  const url = `${import.meta.env.BASE_URL}data/kotobashi-3000.json`
  pendingLoad = fetch(url)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Kotobashi dataset failed to load (${res.status})`)
      }
      const raw = (await res.json()) as RawKotobashiPayload
      const hydrated = hydrateDataset(raw)
      cachedDataset = hydrated
      return hydrated
    })
    .catch((err) => {
      pendingLoad = null
      throw err
    })

  return pendingLoad
}
