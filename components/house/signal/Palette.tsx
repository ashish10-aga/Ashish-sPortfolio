'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export interface Cmd { id: string; label: string; hint: string; run: () => void }
/** Cmd+K. Jump anywhere by typing. */
export function Palette({ open, onClose, actions }: { open: boolean; onClose: () => void; actions: Cmd[] }) {
  const [q, setQ] = useState(''), [i, setI] = useState(0), inp = useRef<HTMLInputElement>(null);
  const list = useMemo(() => { const s = q.trim().toLowerCase(); return actions.filter((a) => !s || (a.label + ' ' + a.hint).toLowerCase().includes(s)); }, [q, actions]);
  useEffect(() => { if (open) { setQ(''); setI(0); setTimeout(() => inp.current?.focus(), 30); } }, [open]);
  useEffect(() => { setI(0); }, [q]);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setI((v) => Math.min(list.length - 1, v + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI((v) => Math.max(0, v - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); list[i]?.run(); onClose(); } else if (e.key === 'Escape') onClose();
  };
  return (
    <AnimatePresence>{open && (
      <motion.div className="sg-pal-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
        <motion.div className="sg-pal" role="dialog" aria-label="Command palette" initial={{ y: -16, scale: 0.97, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -10, scale: 0.98, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} onMouseDown={(e) => e.stopPropagation()}>
          <input ref={inp} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder="Type a command or search…" aria-label="Search commands" />
          <ul>{list.length === 0 && <li className="empty">No results</li>}{list.map((a, k) => <li key={a.id} className={k === i ? 'on' : ''} onMouseEnter={() => setI(k)} onClick={() => { a.run(); onClose(); }}><span>{a.label}</span><em>{a.hint}</em></li>)}</ul>
          <p className="pal-foot"><kbd>↑↓</kbd> move <kbd>↵</kbd> run <kbd>esc</kbd> close</p>
        </motion.div>
      </motion.div>)}
    </AnimatePresence>
  );
}
