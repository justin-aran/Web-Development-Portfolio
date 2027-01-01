import { motionReduced } from '@/lib/a11y'

/**
 * The macOS "genie": a panel pours out of the control that opened it and back in.
 * The box is scaled to the funnel's bounds and clipped to its curved sides.
 */
export type Box = { left: number; top: number; width: number; height: number }

const FRAMES = 28
const ROWS = 14

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const smooth = (t: number) => t * t * (3 - 2 * t)

function frame(el: Box, from: Box, p: number): Keyframe {
  const right = el.left + el.width
  const cy = from.top + from.height / 2
  const down = cy > el.top + el.height / 2
  // The edge nearest the source leaves first; the far edge follows.
  const bend = smooth(clamp(p / 0.55))
  const slide = smooth(clamp((p - 0.3) / 0.7))
  const farStart = down ? el.top : el.top + el.height
  const far = lerp(farStart, cy, slide)
  const near = lerp(down ? el.top + el.height : el.top, cy, bend)

  const rows = Array.from({ length: ROWS + 1 }, (_, i) => {
    const y = lerp(far, near, i / ROWS)
    const k = smooth(clamp((y - farStart) / (cy - farStart || 1))) * bend
    return { y, l: lerp(el.left, from.left, k), r: lerp(right, from.left + from.width, k) }
  })
  const x0 = Math.min(...rows.map((r) => r.l))
  const w = Math.max(1, Math.max(...rows.map((r) => r.r)) - x0)
  const y0 = Math.min(far, near)
  const h = Math.max(1, Math.abs(near - far))
  const ordered = down ? rows : [...rows].reverse()
  const point = (x: number, y: number) =>
    `${(((x - x0) / w) * 100).toFixed(2)}% ${(((y - y0) / h) * 100).toFixed(2)}%`
  const polygon = [
    ...ordered.map((r) => point(r.l, r.y)),
    ...[...ordered].reverse().map((r) => point(r.r, r.y)),
  ].join(',')

  return {
    transformOrigin: '0 0',
    transform: `translate(${x0 - el.left}px, ${y0 - el.top}px) scale(${w / el.width}, ${h / el.height})`,
    clipPath: `polygon(${polygon})`,
    opacity: p > 0.92 ? (1 - p) / 0.08 : 1,
  }
}

/** Returns null when the visitor asked for less motion, so the caller just shows or hides. */
export function genie(el: HTMLElement, from: Box | null | undefined, closing = false): Animation | null {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || motionReduced()
  if (still || !from || !el.animate) return null
  // Measured without any running transform, or the funnel starts from the wrong box.
  el.getAnimations().forEach((a) => a.cancel())
  const box = el.getBoundingClientRect()
  if (!box.width || !box.height) return null
  const frames = Array.from({ length: FRAMES + 1 }, (_, i) => {
    const t = i / FRAMES
    return frame(box, from, closing ? t : 1 - t)
  })
  return el.animate(frames, {
    duration: closing ? 420 : 520,
    easing: closing ? 'cubic-bezier(.4,0,.7,.4)' : 'cubic-bezier(.2,.7,.3,1)',
    fill: closing ? 'forwards' : 'none',
  })
}
