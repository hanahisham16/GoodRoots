import { X } from 'lucide-react'
import { useEffect } from 'react'

function Modal({ title, description, onClose, children, size = 'medium' }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section aria-describedby={description ? 'modal-description' : undefined} aria-labelledby="modal-title" aria-modal="true" className={`modal-panel modal-${size}`} role="dialog">
        <header className="modal-header">
          <div>
            <h2 id="modal-title">{title}</h2>
            {description && <p id="modal-description">{description}</p>}
          </div>
          <button aria-label="Close dialog" className="icon-button" onClick={onClose} type="button"><X size={20} /></button>
        </header>
        {children}
      </section>
    </div>
  )
}

export default Modal
