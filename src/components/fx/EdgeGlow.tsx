import { useEffect, useRef } from 'react'
import { SCROLLER_ID } from '@/hooks/useLenis'

// One light that moves to whichever card is under the pointer, so no card needs changing.
const CARDS = [
  '.bento__card',
  '.showcase-card',
  '.agrid__cell',
  '.sgrid__stage',
  '.sgrid__offers > li',
  '.sgrid__offers > article',
  '.cgrid__panel',
  '.htile',
  '.app-card',
  '.testimonials-empty__card',
].join(',')

export default function EdgeGlow() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const glow = ref.current
    if (!glow) return
    let card: Element | null = null
    let x = 0
    let y = 0
    let raf = 0

    const draw = () => {
      raf = 0
      if (!card?.isConnected) {
        glow.classList.remove('is-on')
        return
      }
      const r = card.getBoundingClientRect()
      // Keep the light inside the scrolling panel when a card is partly out of view.
      const panel = card.closest(`#${SCROLLER_ID}`)?.getBoundingClientRect()
      const cut = panel
        ? `inset(${Math.max(-40, panel.top - r.top)}px -40px ${Math.max(-40, r.bottom - panel.bottom)}px -40px)`
        : 'none'
      Object.assign(glow.style, {
        transform: `translate(${r.left}px, ${r.top}px)`,
        width: `${r.width}px`,
        height: `${r.height}px`,
        borderRadius: getComputedStyle(card).borderRadius,
        clipPath: cut,
      })
      glow.style.setProperty('--gx', `${x - r.left}px`)
      glow.style.setProperty('--gy', `${y - r.top}px`)
      glow.classList.add('is-on')
      // Cards lift on hover, so follow while lit.
      raf = requestAnimationFrame(draw)
    }

    const move = (e: PointerEvent) => {
      x = e.clientX
      y = e.clientY
      const next = e.target instanceof Element ? e.target.closest(CARDS) : null
      card = next
      if (!next) {
        cancelAnimationFrame(raf)
        raf = 0
        glow.classList.remove('is-on')
      } else if (!raf) raf = requestAnimationFrame(draw)
    }
    const off = () => {
      card = null
      cancelAnimationFrame(raf)
      raf = 0
      glow.classList.remove('is-on')
    }
    const release = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') off()
    }

    document.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerdown', move, { passive: true })
    document.addEventListener('pointerup', release, { passive: true })
    document.addEventListener('pointercancel', off, { passive: true })
    document.documentElement.addEventListener('pointerleave', off)
    return () => {
      off()
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerdown', move)
      document.removeEventListener('pointerup', release)
      document.removeEventListener('pointercancel', off)
      document.documentElement.removeEventListener('pointerleave', off)
    }
  }, [])

  return (
    <div ref={ref} className="edge-glow" aria-hidden="true">
      <span />
    </div>
  )
}
