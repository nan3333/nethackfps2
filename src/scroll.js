import { sound } from './audio.js'

let motion
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

// The dialog releases input immediately on close. Only the inert paper
// remains on screen while the rollers meet. Reopening reverses mid-flight.
export function roll(panel, opening, done) {
  const from = motion ? Number(getComputedStyle(panel).getPropertyValue('--fold')) : opening ? 1 : 0
  motion?.cancel()
  motion = null
  panel.inert = !opening
  panel.toggleAttribute('data-rolling-up', !opening)
  const finish = () => {
    motion = null
    panel.inert = false
    panel.removeAttribute('data-rolling-up')
    done?.()
  }
  const to = opening ? 0 : 1
  if (reduced.matches || !window.CSS?.registerProperty || Math.abs(from - to) < 0.04) return finish()
  sound({ type: 'paper', opening })
  motion = panel.animate([{ '--fold': String(from) }, { '--fold': String(to) }], {
    duration: Math.max(
      65,
      (opening ? (panel.classList.contains('prologue') ? 480 : 165) : 115) * Math.abs(from - to)
    ),
    easing: opening ? 'cubic-bezier(.17,.64,.31,1)' : 'cubic-bezier(.44,.02,.72,.93)',
  })
  motion.onfinish = finish
}
