import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'
const subscribe = (fn: () => void) => {
  const m = window.matchMedia(QUERY)
  m.addEventListener('change', fn)
  return () => m.removeEventListener('change', fn)
}
export const useReducedMotion = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false)

/** True once the element has come into view, and from then on. */
export function useSeen<T extends Element>(share = 0.35): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        setSeen(true)
        io.disconnect()
      },
      { threshold: share },
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [share])
  return [ref, seen]
}

/** Calls back with the element's box, at most once a frame, while it is on or near the screen. */
export function useScroll<T extends Element>(ref: RefObject<T | null>, fn: (box: DOMRect) => void) {
  const latest = useRef(fn)
  latest.current = fn
  useEffect(() => {
    const el = ref.current!
    let raf = 0
    const run = () => {
      raf = 0
      latest.current(el.getBoundingClientRect())
    }
    const ask = () => {
      raf ||= requestAnimationFrame(run)
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        window.addEventListener('scroll', ask, { passive: true })
        ask()
      } else window.removeEventListener('scroll', ask)
    }, { rootMargin: '20%' })
    io.observe(el)
    return () => {
      io.disconnect()
      window.removeEventListener('scroll', ask)
      cancelAnimationFrame(raf)
    }
  }, [ref])
}
