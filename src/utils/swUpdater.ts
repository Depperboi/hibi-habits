import { useSyncExternalStore } from 'react'

let waitingWorker: ServiceWorker | null = null
let updateAvailable = false
let applyingUpdate = false
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) {
    listener()
  }
}

function setWaitingWorker(worker: ServiceWorker | null) {
  waitingWorker = worker
  const nextAvailable = worker !== null
  if (updateAvailable !== nextAvailable) {
    updateAvailable = nextAvailable
    emit()
  }
}

function watchRegistration(reg: ServiceWorkerRegistration) {
  if (reg.waiting && navigator.serviceWorker.controller) {
    setWaitingWorker(reg.waiting)
  }

  reg.addEventListener('updatefound', () => {
    const installing = reg.installing
    if (!installing) return
    installing.addEventListener('statechange', () => {
      if (installing.state === 'installed' && navigator.serviceWorker.controller) {
        setWaitingWorker(reg.waiting || installing)
      }
    })
  })
}

export function registerOfflineServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then((reg) => {
        watchRegistration(reg)

        const checkUpdate = () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {})
          }
        }
        document.addEventListener('visibilitychange', checkUpdate)
        window.addEventListener('online', () => {
          reg.update().catch(() => {})
        })
      })
      .catch(() => {
        // Service worker registration can fail on non-HTTPS local origins; app still runs cleanly.
      })

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (applyingUpdate) {
        window.location.reload()
      }
    })
  })
}

export function applyServiceWorkerUpdate(): void {
  if (!waitingWorker) {
    window.location.reload()
    return
  }
  applyingUpdate = true
  waitingWorker.postMessage({ type: 'SKIP_WAITING' })
  // Fallback reload if controllerchange doesn't fire within 1.5s
  window.setTimeout(() => {
    if (applyingUpdate) {
      window.location.reload()
    }
  }, 1500)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot(): boolean {
  return updateAvailable
}

export function useServiceWorkerUpdate(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
