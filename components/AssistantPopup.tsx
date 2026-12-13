'use client'

import { useEffect, useRef, useState } from 'react'
import AssistantChat from '@/components/AssistantChat'

export default function AssistantPopup({ onLedgerMutated }: { onLedgerMutated?: () => Promise<void> | void }) {
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    panelRef.current?.focus()
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      launcherRef.current?.focus()
    }
  }, [open])

  return (
    <>
      <button ref={launcherRef} type="button" className="assistant-launcher" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="assistant-popup">
        <span className="assistant-launcher-icon" aria-hidden="true">✳</span>
        <span>{open ? 'Close assistant' : 'Ask AI'}</span>
      </button>
      <div className="assistant-popup-backdrop" hidden={!open} onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
        <div id="assistant-popup" ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="assistant-popup-title" className="assistant-popup-panel">
          <div className="assistant-popup-heading">
            <div><p className="section-kicker">YOUR LEDGER COMPANION</p><h2 id="assistant-popup-title">Ask the assistant</h2></div>
            <button type="button" className="assistant-popup-close" onClick={() => setOpen(false)} aria-label="Close assistant">×</button>
          </div>
          <AssistantChat onLedgerMutated={onLedgerMutated} />
        </div>
      </div>
    </>
  )
}
