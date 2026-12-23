import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'

const media = (query: string) => {
  const subscribe = (fn: () => void) => {
    const m = window.matchMedia(query)
    m.addEventListener('change', fn)
    return () => m.removeEventListener('change', fn)
  }
  return () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}
export const useReducedMotion = media('(prefers-reduced-motion: reduce)')
/** Figures sit above the words on narrow screens, with less room. */
export const useNarrow = media('(max-width: 60rem)')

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

/** Follows a story: which part is being read, as a number that runs smoothly from one part to the next. */
export function useStory(): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null)
  const [t, setT] = useState(0)
  const still = useReducedMotion()
  useScroll(ref, () => {
    const el = ref.current!
    const stage = el.querySelector<HTMLElement>('.stage')!
    const tall = stage.offsetHeight + (parseFloat(getComputedStyle(stage).top) || 0)
    // Beside the figure, the reading line is mid-screen. Under it, it is the middle of what is left.
    const line = tall > innerHeight * 0.9 ? innerHeight * 0.5 : tall + (innerHeight - tall) * 0.5
    const at = [...el.querySelectorAll('[data-part]')].map((p) => {
      const b = p.getBoundingClientRect()
      return b.top + Math.min(b.height / 2, innerHeight * 0.26)
    })
    let i = 0
    while (i < at.length - 2 && at[i + 1] < line) i++
    const k = Math.max(0, Math.min(1, (line - at[i]) / (at[i + 1] - at[i])))
    setT(still ? Math.round(i + k) : Math.round((i + k) * 100) / 100)
  })
  return [ref, t]
}
