import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { DateKey } from '../../../types/habit'
import { isValidDateKey } from '../../../utils/date'
import { STORAGE_KEYS, readStorageJson, writeStorageJson } from '../../../utils/storage'
import type {
  KotobashiDataset,
  KotobashiPersistedState,
  KotobashiPrefs,
  KotobashiQuickSummary,
  KotobashiSection,
  KotobashiSessionState,
  ReadingMode,
  SetViewFilter,
  SrsRating,
  SrsRecord,
  StudyDirection,
} from './types'

const LEGACY_KEYS = [
  'kotobashi_3000_state_v3',
  'kotobashi_2000_state_v2',
  'kotobashi_1000_state_v1',
] as const

const DAY_MS = 86_400_000
const REQUEUE_DELAY_MS = 60_000
const MAX_SITTING_IDLE_MS = 30 * 60_000

const DEFAULT_PREFS: KotobashiPrefs = {
  furigana: true,
  reading: 'tr',
  dir: 'jp-tr',
  autoSpeak: false,
  deck: 'daily',
  setView: 'set3',
  activeSection: 'cards',
}

const DEFAULT_SESSION: KotobashiSessionState = {
  deckKey: 'daily',
  currentCardId: null,
  isFlipped: false,
  shuffleSeed: null,
  requeueIds: [],
  sittingCount: 0,
  sittingStartedAt: null,
  sittingLastReviewAt: null,
}

function createDefaultState(todayKey: DateKey): KotobashiPersistedState {
  return {
    srs: {},
    starred: [],
    xp: 0,
    todayDate: todayKey,
    todayCount: 0,
    prefs: { ...DEFAULT_PREFS },
    session: { ...DEFAULT_SESSION },
  }
}

function sanitizeSrsRecord(raw: unknown): SrsRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const box = typeof r.box === 'number' && Number.isFinite(r.box) ? Math.max(0, Math.round(r.box)) : 0
  const ivl = typeof r.ivl === 'number' && Number.isFinite(r.ivl) ? Math.max(0, Math.round(r.ivl)) : 0
  const due = typeof r.due === 'number' && Number.isFinite(r.due) ? r.due : Date.now()
  const reps = typeof r.reps === 'number' && Number.isFinite(r.reps) ? Math.max(0, Math.round(r.reps)) : 0
  const mastered = typeof r.mastered === 'boolean' ? r.mastered : box >= 2
  return { box, ivl, due, reps, mastered }
}

function sanitizeNumberList(raw: unknown, maxLen: number): number[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<number>()
  const out: number[] = []
  for (const item of raw) {
    if (typeof item === 'number' && Number.isInteger(item) && item >= 1 && item <= 3000 && !seen.has(item)) {
      seen.add(item)
      out.push(item)
      if (out.length >= maxLen) break
    }
  }
  return out
}

export function sanitizeKotobashiState(
  raw: unknown,
  todayKey: DateKey,
): KotobashiPersistedState {
  const base = createDefaultState(todayKey)
  if (!raw || typeof raw !== 'object') return base

  const obj = raw as Record<string, unknown>
  const srs: Record<string, SrsRecord> = {}
  if (obj.srs && typeof obj.srs === 'object') {
    for (const [k, val] of Object.entries(obj.srs as Record<string, unknown>)) {
      const id = Number(k)
      if (!Number.isInteger(id) || id < 1 || id > 3000) continue
      const clean = sanitizeSrsRecord(val)
      if (clean) srs[String(id)] = clean
    }
  }

  const starred = sanitizeNumberList(obj.starred, 3000)
  const xp = typeof obj.xp === 'number' && Number.isFinite(obj.xp) ? Math.max(0, Math.round(obj.xp)) : 0
  const rawDate = typeof obj.todayDate === 'string' && isValidDateKey(obj.todayDate) ? obj.todayDate : todayKey
  const sameDay = rawDate === todayKey
  const todayCount =
    sameDay && typeof obj.todayCount === 'number' && Number.isFinite(obj.todayCount)
      ? Math.max(0, Math.round(obj.todayCount))
      : 0

  const rawPrefs = (obj.prefs && typeof obj.prefs === 'object' ? obj.prefs : {}) as Record<string, unknown>
  const reading: ReadingMode =
    rawPrefs.reading === 'tr' ||
    rawPrefs.reading === 'romaji' ||
    rawPrefs.reading === 'both' ||
    rawPrefs.reading === 'none'
      ? rawPrefs.reading
      : DEFAULT_PREFS.reading
  const dir: StudyDirection =
    rawPrefs.dir === 'jp-tr' || rawPrefs.dir === 'tr-jp' || rawPrefs.dir === 'audio-tr'
      ? rawPrefs.dir
      : DEFAULT_PREFS.dir
  const setView: SetViewFilter =
    rawPrefs.setView === 'set1' ||
    rawPrefs.setView === 'set2' ||
    rawPrefs.setView === 'set3' ||
    rawPrefs.setView === 'all'
      ? rawPrefs.setView
      : DEFAULT_PREFS.setView
  const activeSection: KotobashiSection =
    rawPrefs.activeSection === 'cards' ||
    rawPrefs.activeSection === 'quiz' ||
    rawPrefs.activeSection === 'bridge' ||
    rawPrefs.activeSection === 'dict' ||
    rawPrefs.activeSection === 'backup'
      ? rawPrefs.activeSection
      : DEFAULT_PREFS.activeSection
  const deck = typeof rawPrefs.deck === 'string' && rawPrefs.deck.length > 0 ? rawPrefs.deck : DEFAULT_PREFS.deck

  const prefs: KotobashiPrefs = {
    furigana: typeof rawPrefs.furigana === 'boolean' ? rawPrefs.furigana : DEFAULT_PREFS.furigana,
    reading,
    dir,
    autoSpeak: typeof rawPrefs.autoSpeak === 'boolean' ? rawPrefs.autoSpeak : DEFAULT_PREFS.autoSpeak,
    deck,
    setView,
    activeSection,
  }

  const rawSession = (obj.session && typeof obj.session === 'object' ? obj.session : {}) as Record<string, unknown>
  const session: KotobashiSessionState = {
    deckKey:
      typeof rawSession.deckKey === 'string' && rawSession.deckKey.length > 0
        ? rawSession.deckKey
        : prefs.deck,
    currentCardId:
      typeof rawSession.currentCardId === 'number' &&
      Number.isInteger(rawSession.currentCardId) &&
      rawSession.currentCardId >= 1 &&
      rawSession.currentCardId <= 3000
        ? rawSession.currentCardId
        : null,
    isFlipped: typeof rawSession.isFlipped === 'boolean' ? rawSession.isFlipped : false,
    shuffleSeed:
      typeof rawSession.shuffleSeed === 'number' && Number.isFinite(rawSession.shuffleSeed)
        ? Math.floor(rawSession.shuffleSeed)
        : null,
    requeueIds: sanitizeNumberList(rawSession.requeueIds, 200),
    sittingCount:
      sameDay && typeof rawSession.sittingCount === 'number' && Number.isFinite(rawSession.sittingCount)
        ? Math.max(0, Math.round(rawSession.sittingCount))
        : 0,
    sittingStartedAt:
      sameDay && typeof rawSession.sittingStartedAt === 'number' && Number.isFinite(rawSession.sittingStartedAt)
        ? rawSession.sittingStartedAt
        : null,
    sittingLastReviewAt:
      sameDay &&
      typeof rawSession.sittingLastReviewAt === 'number' &&
      Number.isFinite(rawSession.sittingLastReviewAt)
        ? rawSession.sittingLastReviewAt
        : null,
  }

  return {
    srs,
    starred,
    xp,
    todayDate: todayKey,
    todayCount,
    prefs,
    session,
  }
}

function loadInitialKotobashiState(todayKey: DateKey): KotobashiPersistedState {
  const existing = readStorageJson<unknown>(STORAGE_KEYS.kotobashiState, null)
  if (existing !== null) {
    return sanitizeKotobashiState(existing, todayKey)
  }

  // Seamless one-time migration if standalone HTML progress exists on the same origin.
  for (const legacyKey of LEGACY_KEYS) {
    const legacy = readStorageJson<unknown>(legacyKey, null)
    if (legacy !== null) {
      const migrated = sanitizeKotobashiState(legacy, todayKey)
      writeStorageJson(STORAGE_KEYS.kotobashiState, migrated)
      return migrated
    }
  }

  return createDefaultState(todayKey)
}

export function readKotobashiSummary(todayKey: DateKey): KotobashiQuickSummary {
  const state = loadInitialKotobashiState(todayKey)
  const now = Date.now()
  let masteredCount = 0
  let learningCount = 0
  let dueCount = 0

  for (const rec of Object.values(state.srs)) {
    if (rec.mastered) masteredCount++
    else learningCount++
    if (rec.due <= now) dueCount++
  }

  return {
    masteredCount,
    learningCount,
    dueCount,
    todayCount: state.todayCount,
    starredCount: state.starred.length,
    xp: state.xp,
    activeDeckKey: state.session.deckKey || state.prefs.deck,
    currentCardId: state.session.currentCardId,
    sittingCount: state.session.sittingCount,
  }
}

export function previewNextIntervals(rec: SrsRecord | undefined): { goodDays: number; easyDays: number } {
  const goodDays = !rec ? 3 : Math.min(90, Math.round((rec.ivl || 2) * 2.1))
  const easyDays = !rec ? 7 : Math.min(180, Math.round((rec.ivl || 4) * 2.6))
  return { goodDays, easyDays }
}

/** Deterministic PRNG (Mulberry32) so a shuffled queue restores identically after browser sleep/kill. */
function seededShuffle(ids: number[], seed: number): number[] {
  const out = [...ids]
  let a = seed >>> 0
  for (let i = out.length - 1; i > 0; i--) {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    const j = Math.floor(r * (i + 1))
    const tmp = out[i]
    out[i] = out[j]
    out[j] = tmp
  }
  return out
}

export function computeQueueIds(
  dataset: KotobashiDataset,
  state: KotobashiPersistedState,
  deckKey: string,
  nowMs: number,
): number[] {
  let baseIds: number[] = []
  const starredSet = new Set(state.starred)

  if (deckKey === 'all') {
    baseIds = dataset.cards.map((c) => c.id)
  } else if (deckKey === 'set1') {
    baseIds = dataset.cards.filter((c) => c.setNum === 1).map((c) => c.id)
  } else if (deckKey === 'set2') {
    baseIds = dataset.cards.filter((c) => c.setNum === 2).map((c) => c.id)
  } else if (deckKey === 'set3') {
    baseIds = dataset.cards.filter((c) => c.setNum === 3).map((c) => c.id)
  } else if (deckKey === 'starred') {
    baseIds = state.starred.filter((id) => Boolean(dataset.cardById[id]))
  } else if (deckKey === 'due') {
    baseIds = dataset.cards
      .filter((c) => {
        const rec = state.srs[String(c.id)]
        return Boolean(rec && rec.due <= nowMs)
      })
      .map((c) => c.id)
  } else if (deckKey === 'daily') {
    const dueIds: number[] = []
    const unseenIds: number[] = []
    const seenIds: number[] = []
    for (const c of dataset.cards) {
      const rec = state.srs[String(c.id)]
      if (rec && rec.due <= nowMs) dueIds.push(c.id)
      else if (!rec) unseenIds.push(c.id)
      else seenIds.push(c.id)
    }
    baseIds = [...dueIds, ...unseenIds, ...seenIds].slice(0, 20)
  } else if (deckKey.startsWith('d')) {
    const deckId = Number(deckKey.slice(1))
    baseIds = dataset.cards.filter((c) => c.deck === deckId).map((c) => c.id)
  } else {
    baseIds = dataset.cards.map((c) => c.id)
  }

  // Keep starredSet referenced cleanly if needed in future filters
  void starredSet

  if (state.session.shuffleSeed !== null && baseIds.length > 1) {
    baseIds = seededShuffle(baseIds, state.session.shuffleSeed)
  }

  // Append any requeued "Tekrar" cards that aren't already ahead in the queue
  if (state.session.requeueIds.length > 0 && baseIds.length > 0) {
    const allowed = new Set(baseIds)
    const extras = state.session.requeueIds.filter((id) => allowed.has(id))
    if (extras.length > 0) {
      const merged = [...baseIds]
      for (const extraId of extras) {
        if (!merged.includes(extraId)) {
          merged.push(extraId)
        }
      }
      return merged
    }
  }

  return baseIds
}

interface UndoSnapshot {
  cardId: number
  prevRecord: SrsRecord | undefined
  prevXp: number
  prevTodayCount: number
  prevSittingCount: number
  prevRequeueIds: number[]
  prevDeckKey: string
}

export function useKotobashiState(todayKey: DateKey) {
  const [state, setState] = useState<KotobashiPersistedState>(() => loadInitialKotobashiState(todayKey))
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null)
  const [nowMs, setNowMs] = useState<number>(() => Date.now())
  const latestTodayRef = useRef(todayKey)
  const stateRef = useRef(state)

  useEffect(() => {
    latestTodayRef.current = todayKey
  }, [todayKey])

  useEffect(() => {
    stateRef.current = state
  }, [state])

  // Refresh due-card evaluation clock when waking from sleep or every minute while open.
  useEffect(() => {
    const refreshClock = () => setNowMs(Date.now())
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refreshClock()
    }
    const intervalId = window.setInterval(refreshClock, 60_000)
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('focus', refreshClock)
    window.addEventListener('pageshow', refreshClock)
    return () => {
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('focus', refreshClock)
      window.removeEventListener('pageshow', refreshClock)
    }
  }, [])

  const commit = useCallback(
    (updater: (prev: KotobashiPersistedState) => KotobashiPersistedState) => {
      setNowMs(Date.now())
      setState((prev) => {
        const reconciled =
          prev.todayDate === latestTodayRef.current
            ? prev
            : {
                ...prev,
                todayDate: latestTodayRef.current,
                todayCount: 0,
                session: {
                  ...prev.session,
                  sittingCount: 0,
                  sittingStartedAt: null,
                  sittingLastReviewAt: null,
                },
              }
        const next = updater(reconciled)
        stateRef.current = next
        writeStorageJson(STORAGE_KEYS.kotobashiState, next)
        return next
      })
    },
    [],
  )

  // Roll daily counters smoothly if the device stays open past midnight.
  useEffect(() => {
    setState((prev) => {
      if (prev.todayDate === todayKey) return prev
      const next: KotobashiPersistedState = {
        ...prev,
        todayDate: todayKey,
        todayCount: 0,
        session: {
          ...prev.session,
          sittingCount: 0,
          sittingStartedAt: null,
          sittingLastReviewAt: null,
        },
      }
      stateRef.current = next
      writeStorageJson(STORAGE_KEYS.kotobashiState, next)
      return next
    })
  }, [todayKey])

  const starredSet = useMemo(() => new Set(state.starred), [state.starred])

  const stats = useMemo(() => {
    let masteredCount = 0
    let learningCount = 0
    let dueCount = 0
    for (const rec of Object.values(state.srs)) {
      if (rec.mastered) masteredCount++
      else learningCount++
      if (rec.due <= nowMs) dueCount++
    }
    return {
      masteredCount,
      learningCount,
      dueCount,
      todayCount: state.todayCount,
      starredCount: state.starred.length,
      xp: state.xp,
      sittingCount: state.session.sittingCount,
    }
  }, [state.srs, state.todayCount, state.starred.length, state.xp, state.session.sittingCount, nowMs])

  const updatePrefs = useCallback(
    (patch: Partial<KotobashiPrefs>) => {
      commit((prev) => ({
        ...prev,
        prefs: { ...prev.prefs, ...patch },
      }))
    },
    [commit],
  )

  const updateSession = useCallback(
    (patch: Partial<KotobashiSessionState>) => {
      commit((prev) => ({
        ...prev,
        session: { ...prev.session, ...patch },
      }))
    },
    [commit],
  )

  const selectDeck = useCallback(
    (deckKey: string, focusCardId: number | null = null) => {
      setUndoSnapshot(null)
      commit((prev) => ({
        ...prev,
        prefs: { ...prev.prefs, deck: deckKey },
        session: {
          ...prev.session,
          deckKey,
          currentCardId: focusCardId,
          isFlipped: false,
          shuffleSeed: null,
          requeueIds: [],
        },
      }))
    },
    [commit],
  )

  const toggleStar = useCallback(
    (cardId: number): boolean => {
      const currentlyStarred = stateRef.current.starred.includes(cardId)
      commit((prev) => {
        const exists = prev.starred.includes(cardId)
        const starred = exists
          ? prev.starred.filter((id) => id !== cardId)
          : [...prev.starred, cardId]
        return { ...prev, starred }
      })
      return !currentlyStarred
    },
    [commit],
  )

  const ensureStarred = useCallback(
    (cardId: number) => {
      commit((prev) => {
        if (prev.starred.includes(cardId)) return prev
        return { ...prev, starred: [...prev.starred, cardId] }
      })
    },
    [commit],
  )

  const addXp = useCallback(
    (amount: number) => {
      commit((prev) => ({
        ...prev,
        xp: prev.xp + Math.max(0, Math.round(amount)),
      }))
    },
    [commit],
  )

  const rateCard = useCallback(
    (cardId: number, rating: SrsRating, nextCardId: number | null) => {
      const now = Date.now()
      const current = stateRef.current
      const prevRecSnapshot = current.srs[String(cardId)]
      setUndoSnapshot({
        cardId,
        prevRecord: prevRecSnapshot ? { ...prevRecSnapshot } : undefined,
        prevXp: current.xp,
        prevTodayCount: current.todayDate === latestTodayRef.current ? current.todayCount : 0,
        prevSittingCount:
          current.todayDate === latestTodayRef.current ? current.session.sittingCount : 0,
        prevRequeueIds: [...current.session.requeueIds],
        prevDeckKey: current.session.deckKey,
      })

      commit((prev) => {
        const key = String(cardId)
        const prevRec = prev.srs[key]
        const base = prevRec || { box: 0, ivl: 0, due: now, reps: 0, mastered: false }

        let box = base.box
        let ivl = base.ivl
        if (rating === 1) {
          box = 0
          ivl = 0
        } else if (rating === 2) {
          box = Math.max(1, box)
          ivl = 1
        } else if (rating === 3) {
          box = box + 1
          ivl = box === 1 ? 3 : Math.min(90, Math.round((ivl || 2) * 2.1))
        } else {
          box = box + 2
          ivl = box <= 2 ? 7 : Math.min(180, Math.round((ivl || 4) * 2.6))
        }

        const nextRecord: SrsRecord = {
          box,
          ivl,
          due: rating === 1 ? now + REQUEUE_DELAY_MS : now + ivl * DAY_MS,
          reps: base.reps + 1,
          mastered: rating === 4 || box >= 2,
        }

        const xpDelta = rating === 1 ? 3 : rating === 2 ? 7 : rating === 3 ? 12 : 18
        const nextRequeue =
          rating === 1
            ? [...prev.session.requeueIds.filter((id) => id !== cardId), cardId]
            : prev.session.requeueIds.filter((id) => id !== cardId)

        // Reset sitting start if idle for more than 30 min so logged study time stays realistic
        const isStaleSitting =
          prev.session.sittingLastReviewAt !== null &&
          now - prev.session.sittingLastReviewAt > MAX_SITTING_IDLE_MS
        const sittingStartedAt =
          prev.session.sittingStartedAt === null || isStaleSitting
            ? now - 15_000
            : prev.session.sittingStartedAt
        const sittingCount = isStaleSitting ? 1 : prev.session.sittingCount + 1

        return {
          ...prev,
          srs: { ...prev.srs, [key]: nextRecord },
          xp: prev.xp + xpDelta,
          todayCount: prev.todayCount + 1,
          session: {
            ...prev.session,
            currentCardId: nextCardId,
            isFlipped: false,
            requeueIds: nextRequeue,
            sittingCount,
            sittingStartedAt,
            sittingLastReviewAt: now,
          },
        }
      })
    },
    [commit],
  )

  const undoLastRating = useCallback((): boolean => {
    if (!undoSnapshot) return false
    const snap = undoSnapshot
    setUndoSnapshot(null)
    commit((prev) => {
      const nextSrs = { ...prev.srs }
      if (snap.prevRecord) {
        nextSrs[String(snap.cardId)] = snap.prevRecord
      } else {
        delete nextSrs[String(snap.cardId)]
      }
      return {
        ...prev,
        srs: nextSrs,
        xp: snap.prevXp,
        todayCount: snap.prevTodayCount,
        session: {
          ...prev.session,
          deckKey: snap.prevDeckKey,
          currentCardId: snap.cardId,
          isFlipped: true,
          requeueIds: snap.prevRequeueIds,
          sittingCount: snap.prevSittingCount,
        },
      }
    })
    return true
  }, [commit, undoSnapshot])

  const clearSittingCounter = useCallback(() => {
    commit((prev) => ({
      ...prev,
      session: {
        ...prev.session,
        sittingCount: 0,
        sittingStartedAt: null,
        sittingLastReviewAt: null,
      },
    }))
  }, [commit])

  const restoreFromBackup = useCallback(
    (raw: unknown): boolean => {
      if (!raw || typeof raw !== 'object') return false
      const candidate = raw as Record<string, unknown>
      if (!candidate.srs || typeof candidate.srs !== 'object') return false
      const sanitized = sanitizeKotobashiState(raw, latestTodayRef.current)
      setUndoSnapshot(null)
      commit(() => sanitized)
      return true
    },
    [commit],
  )

  const resetAllProgress = useCallback(() => {
    setUndoSnapshot(null)
    commit((prev) => ({
      ...createDefaultState(latestTodayRef.current),
      prefs: { ...prev.prefs },
    }))
  }, [commit])

  return {
    state,
    starredSet,
    stats,
    nowMs,
    canUndo: undoSnapshot !== null,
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
  }
}
