import { useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'

export function CountUp({ value, suffix = '', duration = 760 }: { value: number; suffix?: string; duration?: number }) {
  const [shown, setShown] = useState(value)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      setShown(value)
      return
    }
    let frame = 0
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      const start = performance.now()
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - progress, 3)
        setShown(Math.round(value * eased))
        if (progress < 1) frame = requestAnimationFrame(tick)
      }
      setShown(0)
      frame = requestAnimationFrame(tick)
      observer.disconnect()
    }, { threshold: 0.6 })
    observer.observe(element)
    return () => { observer.disconnect(); if (frame) cancelAnimationFrame(frame) }
  }, [value, duration])
  return <span ref={ref} aria-label={`${value}${suffix}`}>{Math.round(shown)}{suffix}</span>
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'light' | 'outline'; children: ReactNode }
export function Button({ variant = 'primary', children, className = '', ...props }: ButtonProps) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>
}

export function SectionHeading({ eyebrow, title, description, light = false }: { eyebrow: string; title: ReactNode; description?: string; light?: boolean }) {
  return <div className={`section-heading ${light ? 'heading-light' : ''}`} data-reveal><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{description && <p>{description}</p>}</div>
}

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return <a className={`brand ${inverse ? 'brand-inverse' : ''}`} href="/" aria-label="Surau Al-Muhsinin home"><img className="brand-logo" src="/surau-al-muhsinin-logo.png" alt="Surau Al-Muhsinin"/></a>
}
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'gold' }) { return <span className={`badge badge-${tone}`}>{children}</span> }
export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const safeValue = Math.min(100, Math.max(0, value))
  return <div className="ui-progress" role="progressbar" aria-valuenow={safeValue} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Progress'}><span style={{ width: `${safeValue}%` }} /></div>
}
export function StatisticCard({ label, value, detail }: { label: string; value: string; detail?: string }) { return <article className="stat-card"><span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</article> }
export function FormField({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) { return <label className="form-field"><span>{label}</span><input {...props}/></label> }
export function SelectField({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; children: ReactNode }) { return <label className="form-field"><span>{label}</span><select {...props}>{children}</select></label> }
export function Tabs({ items, active, onChange }: { items: string[]; active: string; onChange: (item: string) => void }) { return <div className="ui-tabs" role="tablist">{items.map(item => <button key={item} type="button" role="tab" aria-selected={item === active} className={item === active ? 'active' : ''} onClick={() => onChange(item)}>{item}</button>)}</div> }
export function TableShell({ children }: { children: ReactNode }) { return <div className="table-shell"><table>{children}</table></div> }
export function ModalShell({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) { return <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="modal-shell" role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><h2>{title}</h2><button type="button" aria-label="Close dialog" onClick={onClose}>×</button></div>{children}</section></div> }
export function Toast({ children, tone = 'success' }: { children: ReactNode; tone?: 'success' | 'neutral' }) { return <div className={`toast toast-${tone}`} role="status">{children}</div> }
