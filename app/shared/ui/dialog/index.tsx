import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import DesignIcon from '../design-icon'
import './styles.css'

export default function SiteDialog({ open, title, onClose, children, className = '', headingAction, footer, heading = true, focusDialog = false }: {
  open: boolean; title: string; onClose(): void; children: ReactNode; className?: string
  headingAction?: ReactNode; footer?: ReactNode; heading?: boolean; focusDialog?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [present, setPresent] = useState(false)
  const previousOverflow = useRef<string | null>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    let frame = 0
    let timer = 0
    if (open) {
      setPresent(true)
      if (!dialog.open) {
        previousOverflow.current = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        dialog.dataset.state = 'entering'
        dialog.showModal()
        if (focusDialog) dialog.focus({ preventScroll: true })
        frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { dialog.dataset.state = 'open' }) })
      } else dialog.dataset.state = 'open'
    } else if (dialog.open) {
      dialog.dataset.state = 'closing'
      const duration = parseFloat(getComputedStyle(dialog).getPropertyValue('--motion-panel')) || 1
      timer = window.setTimeout(() => {
        dialog.close()
        setPresent(false)
        if (previousOverflow.current !== null) document.body.style.overflow = previousOverflow.current
        previousOverflow.current = null
      }, duration)
    }
    return () => { cancelAnimationFrame(frame); window.clearTimeout(timer) }
  }, [open, focusDialog])
  useEffect(() => () => {
    ref.current?.close()
    if (previousOverflow.current !== null) document.body.style.overflow = previousOverflow.current
  }, [])
  return (
    <dialog ref={ref} className={`site-dialog ${className}`} aria-labelledby={heading ? titleId : undefined} aria-label={heading ? undefined : title} tabIndex={-1} autoFocus={focusDialog}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose()
      }}>
      {heading && <header className="site-dialog__heading"><button type="button" className="icon-button" aria-label={`Закрыть: ${title}`} onClick={onClose}><DesignIcon name="close" /></button><h2 id={titleId}>{title}</h2>{headingAction && <div className="site-dialog__heading-action">{headingAction}</div>}</header>}
      <div className="site-dialog__body">{(open || present) && children}</div>
      {footer && <footer className="site-dialog__footer">{footer}</footer>}
    </dialog>
  )
}
