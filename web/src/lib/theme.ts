import { useSyncExternalStore } from 'react'

// Appearance: follow the device (System), or always Light or Dark. Saved per device.
// public/theme.js applies a saved choice before the page draws; this keeps it in step afterwards.

export type ThemeChoice = 'system' | 'light' | 'dark'

const KEY = 'mantel.theme'
const listeners = new Set<() => void>()

function read(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

/** Point the browser's own colour (phone status bar) at the chosen theme. */
function syncThemeColour(choice: ThemeChoice) {
  const colours = { light: '#F9F8F6', dark: '#171412' }
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const own = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = colours[choice === 'system' ? own : choice]
  }
}

export function setTheme(choice: ThemeChoice) {
  try {
    if (choice === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, choice)
  } catch {
    // Storage blocked: the choice lasts until the page is reloaded.
  }
  if (choice === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = choice
  syncThemeColour(choice)
  listeners.forEach((l) => l())
}

export function useTheme(): ThemeChoice {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    read,
  )
}

syncThemeColour(read())
