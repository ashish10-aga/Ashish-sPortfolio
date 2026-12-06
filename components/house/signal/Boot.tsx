'use client';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { STAGE } from '@/content/stage';
import { PERSONAS, type Persona } from './data';

const LINES = [`SIGNAL OS 0.9  //  profile: ${STAGE.name.toUpperCase()}`, 'handshake ........................ ok', 'mounting dossiers ............... 5', 'who is looking?'];
/** Under two seconds, skippable, and it asks who you are so the page can lead with what you came for. */
export function Boot({ onDone }: { onDone: (p: Persona) => void }) {
  const [n, setN] = useState(0);
  useEffect(() => { const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; if (reduced) { setN(LINES.length); return; } const id = setInterval(() => setN((v) => Math.min(LINES.length, v + 1)), 380); return () => clearInterval(id); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone('any'); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onDone]);
  return (
    <motion.div className="sg-boot" initial={{ opacity: 1 }} exit={{ opacity: 0, filter: 'blur(8px)' }} transition={{ duration: 0.5 }}>
      <div className="boot-in">
        {LINES.slice(0, n).map((l, i) => <p key={i} className={i === LINES.length - 1 ? 'boot-q' : ''}>{l}</p>)}
        {n >= LINES.length && (
          <motion.div className="boot-pick" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {PERSONAS.map((p) => <button key={p.id} onClick={() => onDone(p.id)}>{p.label}</button>)}
          </motion.div>
        )}
        <button className="boot-skip" onClick={() => onDone('any')}>skip (esc)</button>
      </div>
    </motion.div>
  );
}
