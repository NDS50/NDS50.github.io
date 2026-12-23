import { hydrateRoot, createRoot } from 'react-dom/client'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { App } from './App'
import './style.css'

const root = document.getElementById('root')!
if (root.firstElementChild) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)

// Smooths the mouse wheel only. Touch, the keyboard and reduced motion keep the browser's own scrolling.
new Lenis({ autoRaf: true, anchors: true, lerp: 0.14 })

// Smooth scrolling replaces the browser's own jump, so move the keyboard along with it.
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest?.('a[href^="#"]')
  const id = link?.getAttribute('href')?.slice(1)
  if (id) document.getElementById(id)?.focus({ preventScroll: true })
})
