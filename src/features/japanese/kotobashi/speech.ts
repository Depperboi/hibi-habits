let cachedJpVoice: SpeechSynthesisVoice | null = null
let voicesInitialized = false

function refreshJapaneseVoice(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const voices = window.speechSynthesis.getVoices()
  cachedJpVoice =
    voices.find((v) => v.lang && v.lang.toLowerCase() === 'ja-jp') ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ja')) ||
    null
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function speakJapanese(text: string, rate = 0.94): boolean {
  if (!isSpeechSupported()) return false

  if (!voicesInitialized) {
    voicesInitialized = true
    refreshJapaneseVoice()
    try {
      window.speechSynthesis.addEventListener('voiceschanged', refreshJapaneseVoice)
    } catch {
      window.speechSynthesis.onvoiceschanged = refreshJapaneseVoice
    }
  } else if (!cachedJpVoice) {
    refreshJapaneseVoice()
  }

  const clean = String(text).replace(/^〜/, '').trim()
  if (!clean) return false

  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(clean)
    utterance.lang = 'ja-JP'
    if (cachedJpVoice) {
      utterance.voice = cachedJpVoice
    }
    utterance.rate = rate
    window.speechSynthesis.speak(utterance)
    return true
  } catch {
    return false
  }
}
