import { useEffect } from 'react'

export function useMotionEnhancements() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches || !('IntersectionObserver' in window)) return

    const seen = new WeakSet<Element>()
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-revealed', 'true')
        seen.add(entry.target)
        io.unobserve(entry.target)
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' })

    const selector = '[data-reveal], .participant-stat, .team-hero-card, .admin-metric, .analytics-kpi, .analytics-card, .podium-place, .auth-form-wrap, .success-card'
    const scan = (root: ParentNode) => {
      const observe = (node: Element) => {
        if (seen.has(node)) return
        if (!node.hasAttribute('data-reveal')) node.setAttribute('data-reveal', '')
        io.observe(node)
      }
      if (root instanceof Element && root.matches(selector)) observe(root)
      root.querySelectorAll?.(selector).forEach(observe)
    }
    document.documentElement.classList.add('motion-ready')
    scan(document)
    const mutations = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
      if (node instanceof Element) scan(node)
    })))
    mutations.observe(document.body, { childList: true, subtree: true })

    return () => {
      mutations.disconnect()
      io.disconnect()
      document.documentElement.classList.remove('motion-ready')
    }
  }, [])
}
