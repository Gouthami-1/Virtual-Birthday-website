'use client'

import { useSyncExternalStore } from 'react'

const EVENT = 'cake-keys-changed'
const keyName = (slug: string) => `cake-owner:${slug}`
const wishedName = (slug: string) => `cake-wished:${slug}`

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb)
  window.addEventListener(EVENT, cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener(EVENT, cb)
  }
}

export function saveOwnerKey(slug: string, key: string) {
  window.localStorage.setItem(keyName(slug), key)
  window.dispatchEvent(new Event(EVENT))
}

export function useOwnerKey(slug: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(keyName(slug)),
    () => null,
  )
}

export function markWished(slug: string) {
  window.localStorage.setItem(wishedName(slug), '1')
  window.dispatchEvent(new Event(EVENT))
}

export function useHasWished(slug: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(wishedName(slug)) === '1',
    () => false,
  )
}
