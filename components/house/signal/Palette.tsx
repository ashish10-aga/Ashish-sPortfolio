'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export interface Cmd { id: string; label: string; hint: string; run: () => void }
/** Cmd+K. Jump anywhere by typing. */
export function Palette({ open, onClose, actions }: { open: boolean; onClose: () => void; actions: Cmd[] }) {
  const [q, setQ] = useState(''), [i, setI] = useState(0), inp = useRef<HTMLInputElement>(null);
  const list = useMemo(() => { const s = q.trim().toLowerCase(); return actions.filter((a) => !s || (a.label + ' ' + a.hint).toLowerCase().includes(s)); }, [q, actions]);
  // State is cleared when the palette closes, so it always opens empty and keystrokes typed right after Cmd+K are never wiped.
  const close = () => { setQ(''); setI(0); onClose(); };
  useEffect(() => { if (open) requestAnimationFrame(() => inp.current?.focus()); else { setQ(''); setI(0); } }, [open]);
  useEffect(() => { setI(0); }, [q]);
  // Escape closes it wherever focus is (the list, the backdrop), not only from the text box.
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setQ(''); setI(0); onClose(); } };
    addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true);
  }, [open, onClose]);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setI((v) => Math.min(list.length - 1, v + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI((v) => Math.max(0, v - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); list[i]?.run(); close(); }
  };
  return (
    <AnimatePresence>{open && (
      <motion.div className="sg-pal-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.15 } }} onMouseDown={close}>
        <motion.div className="sg-pal" role="dialog" aria-label="Command palette" initial={{ y: -16, scale: 0.97, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -10, scale: 0.98, opacity: 0, transition: { duration: 0.15 } }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} onMouseDown={(e) => e.stopPropagation()}>
          <input ref={inp} autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder="Search projects, sections and actions" aria-label="Search commands" />
          <ul>{list.length === 0 && <li className="empty">No results</li>}{list.map((a, k) => <li key={a.id} className={k === i ? 'on' : ''} onMouseEnter={() => setI(k)} onClick={() => { a.run(); close(); }}><span>{a.label}</span><em>{a.hint}</em></li>)}</ul>
          <p className="pal-foot"><kbd>↑↓</kbd> move <kbd>↵</kbd> run <kbd>esc</kbd> close</p>
        </motion.div>
      </motion.div>)}
    </AnimatePresence>
  );
}
