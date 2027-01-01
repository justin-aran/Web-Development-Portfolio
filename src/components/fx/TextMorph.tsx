import { useEffect, useRef } from 'react'
import { motionReduced } from '@/lib/a11y'

const HOLD = 2200
const MORPH = 900

/** One word melting into the next: two blurred copies squeezed through an alpha threshold. */
export default function TextMorph({ words }: { words: string[] }) {
  const box = useRef<HTMLSpanElement>(null)
  const a = useRef<HTMLSpanElement>(null)
  const b = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = box.current
    const from = a.current
    const to = b.current
    if (!el || !from || !to) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let i = 0
    let raf = 0
    let timer = 0

    const set = (node: HTMLSpanElement, t: number) => {
      node.style.filter = t >= 1 ? '' : `blur(${Math.min(8 / t - 8, 40)}px)`
      node.style.opacity = `${Math.pow(Math.max(t, 0), 0.4)}`
    }
    const morph = () => {
      if (reduce.matches || motionReduced() || document.hidden) {
        timer = window.setTimeout(morph, HOLD)
        return
      }
      from.textContent = words[i]
      to.textContent = words[(i + 1) % words.length]
      el.classList.add('is-morphing')
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / MORPH)
        set(to, t)
        set(from, 1 - t)
        if (t < 1) {
          raf = requestAnimationFrame(step)
          return
        }
        i = (i + 1) % words.length
        from.textContent = words[i]
        to.textContent = ''
        set(from, 1)
        el.classList.remove('is-morphing')
        timer = window.setTimeout(morph, HOLD)
      }
      raf = requestAnimationFrame(step)
    }
    timer = window.setTimeout(morph, HOLD)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [words])

  return (
    <>
      <span className="sr-only">{words.join(', ')}</span>
      <svg className="morph-filter" aria-hidden="true">
        <filter id="morph-goo">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140" />
        </filter>
      </svg>
      <span ref={box} className="morph" aria-hidden="true">
        <span ref={a}>{words[0]}</span>
        <span ref={b} />
      </span>
    </>
  )
}
