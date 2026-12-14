import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export function Dialog({ title, onClose, children }) {
  const ref = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previous = document.activeElement
    const dialog = ref.current
    const focusable = () => [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]')]
    focusable()[0]?.focus()
    function onKeyDown(event) {
      if (event.key === 'Escape') { event.preventDefault(); onCloseRef.current?.() }
      if (event.key === 'Tab') {
        const items = focusable()
        if (!items.length) { event.preventDefault(); return }
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus() }
        else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus() }
      }
    }
    dialog.addEventListener('keydown', onKeyDown)
    return () => { dialog.removeEventListener('keydown', onKeyDown); previous?.focus() }
  }, [])
  return <div className="ws-modal-overlay" onMouseDown={onClose}><div ref={ref} className="ws-modal" role="dialog" aria-modal="true" aria-labelledby="ws-dialog-title" onMouseDown={e => e.stopPropagation()}><button type="button" className="ws-icon-button ws-modal-close" onClick={onClose} aria-label="Close dialog"><X size={18}/></button><h2 id="ws-dialog-title">{title}</h2>{children}</div></div>
}
export function ActionDialog({ action, record, onClose, onUnavailable }) {
  const interview = action === 'Schedule interview' || action === 'Reschedule'
  const needsNote = ['Request information', 'Request replacement', 'Update status', 'Moderate', 'Flag'].includes(action)
  return <Dialog title={action} onClose={onClose}><p>{record ? `Selected record: ${record}` : 'Submit details below to continue.'}</p><form className="ws-action-form" onSubmit={event => {event.preventDefault(); onClose(); onUnavailable()}}>{interview && <>{!record && <><label className="ws-field">Candidate<input required placeholder="Candidate name"/></label><label className="ws-field">Opportunity<input required placeholder="Job title"/></label></>}<label className="ws-field">Date and time<input type="datetime-local" required/></label><label className="ws-field">Interview method<select><option>In person</option><option>Phone</option><option>Video</option></select></label><label className="ws-field">Instructions<textarea rows="3" placeholder="Add instructions for the candidate"/></label></>}{action === 'Add category' && <><label className="ws-field">Category name<input required placeholder="Enter category name"/></label><label className="ws-field">Description<textarea rows="3" placeholder="Describe this category"/></label></>}{action === 'Write review' && <><p>Review eligibility is verified against a completed engagement.</p><label className="ws-field">Rating<select><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Fair</option><option value="2">2 — Poor</option><option value="1">1 — Very poor</option></select></label><label className="ws-field">Feedback<textarea rows="3" required placeholder="Share your experience"/></label></>}{action === 'Report payment issue' && <><label className="ws-field">Issue type<select><option>Payment overdue</option><option>Incorrect amount</option><option>Other</option></select></label><label className="ws-field">Details<textarea rows="3" required placeholder="Describe the issue"/></label></>}{needsNote && <label className="ws-field">Details<textarea rows="3" required placeholder="Add details"/></label>}<div className="ws-form-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="submit" className="button primary">Continue</button></div></form></Dialog>
}
