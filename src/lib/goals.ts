import { useEffect, useSyncExternalStore } from 'react'

/** Which demos this visitor has solved. Kept for the visit only. */
let solved: readonly string[] = []
const none: readonly string[] = []
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const useSolved = () => useSyncExternalStore(subscribe, () => solved, () => none)

/** Marks a demo as solved the first time its goal is met, and remembers it. */
export function useGoal(id: string, done: boolean) {
  const all = useSolved()
  useEffect(() => {
    if (!done || solved.includes(id)) return
    solved = [...solved, id]
    listeners.forEach((fn) => fn())
  }, [id, done])
  return all.includes(id)
}
