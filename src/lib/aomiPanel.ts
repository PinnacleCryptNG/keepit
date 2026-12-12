import { useSyncExternalStore } from 'react'

let isOpen = false
let seen = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

function snapshot(): 'closed' | 'open' | 'hidden' {
  if (isOpen) return 'open'
  if (seen) return 'hidden'
  return 'closed'
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function openAomiPanel() {
  isOpen = true
  seen = true
  emit()
}

export function closeAomiPanel() {
  isOpen = false
  emit()
}

/** Opens the Ask Aomi drawer from the landing page or the app. */
export function useAomiPanel() {
  const state = useSyncExternalStore(subscribe, snapshot)
  return { isOpen: state === 'open', mounted: state !== 'closed', open: openAomiPanel, close: closeAomiPanel }
}
