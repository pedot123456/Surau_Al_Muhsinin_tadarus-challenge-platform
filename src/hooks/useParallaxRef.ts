import { useEffect, useRef } from 'react'

export function useParallaxRef<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    let active = false
    let frame = 0
    const update = () => {
      if (!active || frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const top = element.getBoundingClientRect().top
        const shift = Math.max(-30, Math.min(30, -top * 0.075))
        element.style.setProperty('--parallax-shift', `${shift.toFixed(1)}px`)
      })
    }
    const observer = new IntersectionObserver(([entry]) => { active = entry.isIntersecting; if (active) update() }, { rootMargin: '80px 0px' })
    observer.observe(element)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    update()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])
  return ref
}
