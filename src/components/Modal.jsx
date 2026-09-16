import { createPortal } from 'react-dom'
import { useEffect } from 'react'

/**
 * Renderizza il modale direttamente sul <body> tramite un portal.
 * Necessario perché <main> ha overflow-y:auto dentro un contenitore
 * con overflow:hidden: senza portal il modale verrebbe ritagliato
 * dai bordi dell'area contenuti invece di coprire tutta la finestra.
 */
export default function Modal({ onClose, children }) {
  // Blocca lo scroll della pagina sotto mentre il modale è aperto
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  // Chiusura con Esc
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    document.body
  )
}
