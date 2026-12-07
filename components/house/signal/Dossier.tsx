'use client';
import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Dossier } from './data';
import { Glitch, Scramble } from './Glitch';
import { Lab } from './Lab';
import { getLenis } from '@/lib/scroll';

function Diagram({ nodes, note }: { nodes: string[]; note?: string }) {
  return (
    <div className="dg">
      <div className="dg-row">{nodes.map((n, i) => (<div className="dg-cell" key={n}><div className={`dg-node ${i === nodes.length - 1 ? 'next' : ''}`}><Scramble text={n} /></div>{i < nodes.length - 1 && <svg className="dg-arrow" width="34" height="12" viewBox="0 0 34 12"><path d="M0 6h30M25 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>}</div>))}</div>
      {note && <p className="dg-note">{note}</p>}
    </div>
  );
}

/** The content of a file. Used by the full-screen view and by the standalone case-study pages. */
export function DossierBody({ d }: { d: Dossier }) {
  const none = !d.problem && !d.built && !d.results && !d.resultsText && !d.archNotes && !d.howItWorks && !d.demo;
  return (
    <>
      <header className="dos-head"><p className="mono dim">{d.tag}</p><h2><Glitch text={d.title} /></h2><p className="dos-sum">{d.summary}</p><ul className="chips">{d.stack.map((s) => <li key={s}>{s}</li>)}</ul></header>
      <div className="dos-grid">
        <Lab d={d} />
        {d.role && <section><h3 className="mono">ROLE</h3><p>{d.role}</p></section>}
        {d.problem && <section><h3 className="mono">PROBLEM</h3><p>{d.problem}</p></section>}
        {d.built && <section className="wide"><h3 className="mono">WHAT I BUILT</h3><ul className="built">{d.built.map((b) => <li key={b}>{b}</li>)}</ul></section>}
        {d.architecture && <section className="wide"><h3 className="mono">ARCHITECTURE</h3><Diagram {...d.architecture} /></section>}
        {d.archNotes && <section className="wide"><h3 className="mono">ARCHITECTURE</h3><ul className="built">{d.archNotes.map((b) => <li key={b}>{b}</li>)}</ul></section>}
        {d.decisions && <section className="wide"><h3 className="mono">KEY DECISIONS</h3><div className="decs">{d.decisions.map((x, i) => <article key={x.t}><b className="mono">0{i + 1}</b><h4>{x.t}</h4><p>{x.d}</p></article>)}</div></section>}
        {d.results && <section className="wide"><h3 className="mono">RESULTS</h3><dl className="res">{d.results.map((r) => <div key={r.k}><dd>{r.v}</dd><dt className="mono">{r.k}</dt></div>)}</dl></section>}
        {d.resultsText && <section className="wide"><h3 className="mono">RESULTS</h3><ul className="built">{d.resultsText.map((b) => <li key={b}>{b}</li>)}</ul></section>}
        {d.howItWorks && <section className="wide"><h3 className="mono">HOW IT WORKS</h3><ul className="built">{d.howItWorks.map((b) => <li key={b}>{b}</li>)}</ul></section>}
        {d.limits && <section><h3 className="mono">LIMITATIONS</h3><ul className="built">{d.limits.map((b) => <li key={b}>{b}</li>)}</ul></section>}
        {d.learned && <section><h3 className="mono">WHAT I LEARNED</h3><p>{d.learned}</p></section>}
        {d.next && <section><h3 className="mono">NEXT</h3><ul className="built">{d.next.map((n) => <li key={n}>{n}</li>)}</ul></section>}
        {none && <section className="wide soon"><h3 className="mono">FULL WRITE-UP</h3><p>The detailed problem, architecture and results for this project are being added.</p></section>}
      </div>
      {d.links && <footer className="dos-links">{d.links.map((l) => <a key={l.label} href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{l.label} ↗</a>)}</footer>}
    </>
  );
}

/** A full-screen file. */
export function DossierView({ d, onClose, onStep }: { d: Dossier | null; onClose: () => void; onStep: (dir: 1 | -1) => void }) {
  const calm = useReducedMotion();
  const box = useRef<HTMLDivElement>(null), closeBtn = useRef<HTMLButtonElement>(null), from = useRef<Element | null>(null);
  useEffect(() => {
    if (!d) return; from.current = from.current ?? document.activeElement;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') onStep(1); if (e.key === 'ArrowLeft') onStep(-1);
      if (e.key === 'Tab' && box.current?.closest('.sg-dos')) { const f = Array.from(box.current.closest('.sg-dos')!.querySelectorAll<HTMLElement>('button,a[href]')); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
    addEventListener('keydown', k); document.documentElement.style.overflow = 'hidden'; getLenis()?.stop(); box.current?.scrollTo(0, 0); setTimeout(() => closeBtn.current?.focus(), 80);
    return () => { removeEventListener('keydown', k); document.documentElement.style.overflow = ''; getLenis()?.start(); };
  }, [d, onClose, onStep]);
  useEffect(() => { if (!d && from.current) { (from.current as HTMLElement).focus?.(); from.current = null; } }, [d]);
  return (
    <AnimatePresence mode="wait">{d && (
      <motion.div key={d.id} className="sg-dos" role="dialog" aria-modal="true" aria-label={d.title} style={{ transformPerspective: 1800, transformOrigin: '0% 50%' }} /* turns in like a notebook page, hinged on the left */
        initial={calm ? { opacity: 0 } : { rotateY: -82, opacity: 0.6 }} animate={{ rotateY: 0, opacity: 1 }} exit={calm ? { opacity: 0, pointerEvents: 'none', transition: { duration: 0.15 } } : { rotateY: -82, opacity: 0, pointerEvents: 'none', transition: { duration: 0.4, ease: [0.5, 0, 0.75, 0] } }} transition={{ duration: calm ? 0.2 : 0.75, ease: [0.22, 1, 0.36, 1] }}>
        <div className="dos-bar"><span className="mono"><Scramble text={`${d.code} / FILE`} /></span><div><button onClick={() => onStep(-1)} aria-label="Previous file">←</button><button onClick={() => onStep(1)} aria-label="Next file">→</button><button ref={closeBtn} onClick={onClose} className="x">Close <kbd>esc</kbd></button></div></div>
        <div className="dos-scroll" ref={box} data-lenis-prevent tabIndex={-1}><DossierBody d={d} /></div>
      </motion.div>)}
    </AnimatePresence>
  );
}
