import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { ACCENTS, ACCENT_SWATCH, SCALES, type Accent } from '../lib/appearance'
import { cn } from '../lib/utils'

interface Props {
  accent: Accent
  scale: number
  onAccent: (a: Accent) => void
  onScale: (s: number) => void
  className?: string
}

/** Nút răng cưa ở đáy thanh chế độ: bảng chọn màu nhấn + cỡ giao diện. Đóng bằng Esc hoặc bấm ra ngoài. */
export function AppearanceMenu({ accent, scale, onAccent, onScale, className }: Props): React.ReactElement {
  const t = useT()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent): void => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])
  const seg = (on: boolean): string =>
    cn('flex-1 rounded px-1.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent', on ? 'seg-on' : 'text-dim hover:text-ink')
  return (
    <div ref={ref} className={cn('relative w-full', className)}>
      <button
        className="flex w-full flex-col items-center gap-1 rounded-md px-1 py-2 text-[10.5px] font-medium leading-tight text-white/65 transition-colors duration-200 hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white/70"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={t('appearance.title')}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </svg>
      </button>
      {open && (
        <div role="dialog" aria-label={t('appearance.title')} className="absolute bottom-0 left-full z-50 ml-2 w-56 rounded-lg border border-line bg-[var(--bg-raised)] p-3 text-ink shadow-[var(--shadow)]">
          <div className="mb-1.5 text-[11px] font-semibold text-dim">{t('appearance.accent')}</div>
          <div className="mb-3 flex gap-2" role="group" aria-label={t('appearance.accent')}>
            {ACCENTS.map((a) => (
              <button
                key={a}
                className={cn('size-6 rounded-full border-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent', accent === a ? 'border-ink' : 'border-transparent')}
                style={{ background: ACCENT_SWATCH[a] }}
                onClick={() => onAccent(a)}
                aria-pressed={accent === a}
                aria-label={t(`appearance.accent.${a}`)}
                title={t(`appearance.accent.${a}`)}
              />
            ))}
          </div>
          <div className="mb-1.5 text-[11px] font-semibold text-dim">{t('appearance.scale')}</div>
          <div className="flex gap-0.5 rounded-md border border-line bg-soft p-0.5" role="group" aria-label={t('appearance.scale')}>
            {SCALES.map((s) => (
              <button key={s} className={seg(scale === s)} onClick={() => onScale(s)} aria-pressed={scale === s}>
                {Math.round(s * 100)}%
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
