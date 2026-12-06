'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { STAGE } from '@/content/stage';
import { useHouse } from '@/lib/store';
import { DOSSIERS, NOTES, STATUS, TICKER, type Dossier, type Persona } from './data';
import { Glitch, Scramble } from './Glitch';
import { Backdrop } from './Backdrop';
import { Ghosts } from './Ghosts';
import { Boot } from './Boot';
import { Palette, type Cmd } from './Palette';
import { DossierView } from './Dossier';

const HERO_CTA: Record<Persona, string> = { recruiter: 'Résumé and contact', engineer: 'Read the architecture', founder: 'See what I have shipped', any: 'Open the files' };
/** The portfolio: a futuristic operator console. The casino is the playground; this is the work. */
export default function Signal() {
  const set = useHouse((s) => s.set);
  const [booted, setBooted] = useState(false), [persona, setPersona] = useState<Persona>('any'), [open, setOpen] = useState<string | null>(null), [pal, setPal] = useState(false), [hot, setHot] = useState<string | null>(null), [coords, setCoords] = useState('0000, 0000'), [copied, setCopied] = useState(false), [scroll, setScroll] = useState(0), [now, setNow] = useState('');
  useEffect(() => { try { const p = sessionStorage.getItem('sg-persona') as Persona | null; if (p) { setPersona(p); setBooted(true); } } catch { /* private mode */ } }, []);
  useEffect(() => {
    const mv = (e: PointerEvent) => setCoords(`${String(e.clientX).padStart(4, '0')}, ${String(e.clientY).padStart(4, '0')}`);
    const sc = () => setScroll(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    const kd = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal((v) => !v); } };
    addEventListener('pointermove', mv); addEventListener('scroll', sc, { passive: true }); addEventListener('keydown', kd);
    const tick = () => setNow(new Date().toLocaleTimeString('en-GB', { hour12: false })); tick(); const id = setInterval(tick, 1000);
    return () => { removeEventListener('pointermove', mv); removeEventListener('scroll', sc); removeEventListener('keydown', kd); clearInterval(id); };
  }, []);
  useEffect(() => { if (!booted) return; const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 }); document.querySelectorAll('.sg [data-r]').forEach((el) => io.observe(el)); return () => io.disconnect(); }, [booted]);
  const done = useCallback((p: Persona) => { setPersona(p); setBooted(true); try { sessionStorage.setItem('sg-persona', p); } catch { /* private mode */ } if (p === 'engineer') setTimeout(() => setOpen('the-house'), 700); }, []);
  const step = useCallback((dir: 1 | -1) => setOpen((id) => { const i = DOSSIERS.findIndex((d) => d.id === id); return DOSSIERS[(i + dir + DOSSIERS.length) % DOSSIERS.length].id; }), []);
  const dossier = useMemo(() => DOSSIERS.find((d) => d.id === open) ?? null, [open]);
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const play = () => set({ view: 'play', entered: false });
  const copyMail = () => { navigator.clipboard?.writeText(STAGE.email as string); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const actions: Cmd[] = useMemo(() => [
    ...DOSSIERS.map((d) => ({ id: d.id, label: `Open ${d.title}`, hint: d.tag, run: () => setOpen(d.id) })),
    { id: 's', label: 'Go to skills', hint: 'section', run: () => go('skills') }, { id: 'n', label: 'Go to technical notes', hint: 'section', run: () => go('notes') }, { id: 'c', label: 'Go to contact', hint: 'section', run: () => go('contact') },
    ...(STAGE.email ? [{ id: 'm', label: 'Copy email', hint: STAGE.email, run: copyMail }] : []),
    ...(STAGE.resume ? [{ id: 'r', label: 'Open résumé', hint: 'pdf', run: () => window.open(STAGE.resume as string, '_blank') }] : []),
    { id: 'g', label: 'Open GitHub', hint: STAGE.github, run: () => window.open(STAGE.github, '_blank') },
    { id: 'p', label: 'Play the casino', hint: 'Play mode', run: play },
  ], []); // eslint-disable-line react-hooks/exhaustive-deps
  const cta = () => { if (persona === 'engineer') setOpen('the-house'); else if (persona === 'recruiter') go('contact'); else go('files'); };
  const dossiersFor = (s: string) => DOSSIERS.filter((d) => d.stack.some((x) => x.toLowerCase() === s.toLowerCase())).map((d) => d.id);
  return (
    <div className="sg" data-persona={persona}>
      <Backdrop /><div className="sg-grain" aria-hidden="true" /><Ghosts />
      <div className="sg-prog" style={{ transform: `scaleX(${scroll})` }} aria-hidden="true" />
      <AnimatePresence>{!booted && <Boot onDone={done} />}</AnimatePresence>
      <a className="sg-skip" href="#files">Skip to content</a>
      <header className="sg-top">
        <a className="sg-brand mono" href="#top"><i /> SIGNAL / <Scramble text={STAGE.name.toUpperCase().replace(' ', '.')} /></a>
        <nav aria-label="Primary"><a href="#files">Files</a><a href="#skills">Skills</a><a href="#notes">Notes</a><a href="#contact">Contact</a></nav>
        <div className="sg-top-r"><button className="sg-k" onClick={() => setPal(true)} aria-label="Open command palette"><kbd>⌘</kbd><kbd>K</kbd></button><button className="sg-play" onClick={play}>Play the casino <span>↗</span></button></div>
      </header>
      <main className="sg-main">
        <section id="top" className="sg-hero">
          <p className="mono sg-eyebrow" data-r><Scramble text={`${STAGE.role.toUpperCase()}  //  ONLINE`} /></p>
          <h1 data-r><Glitch text={STAGE.name} as="span" className="sg-name" /></h1>
          <p className="sg-lede" data-r>{STAGE.tagline}</p>
          <div className="sg-cta" data-r><button className="sg-btn pri" onClick={cta}>{HERO_CTA[persona]} <span>→</span></button><button className="sg-btn" onClick={() => setPal(true)}>Command palette <kbd>⌘K</kbd></button></div>
          <div className="sg-tiles" data-r>
            {STATUS.map((s) => <div className="tile" key={s.k}><span className="mono dim">{s.k}</span><p>{s.v}</p></div>)}
            <div className="tile"><span className="mono dim">LOCAL TIME</span><p className="mono big">{now}</p></div>
            <div className="tile"><span className="mono dim">POINTER</span><p className="mono big">{coords}</p></div>
          </div>
        </section>
        <div className="sg-ticker" aria-hidden="true"><div>{[...TICKER, ...TICKER, ...TICKER].map((t, i) => <span key={i}>{t}<i /></span>)}</div></div>
        <section id="files" className="sg-sec sg-files"><h2 className="mono sg-h" data-r><Scramble text="01 // FILES" /></h2>
          <div className="sg-bento">{DOSSIERS.map((d, i) => (
            <button key={d.id} className={`card ${d.flagship ? 'flag' : ''} ${hot && dossiersFor(hot).includes(d.id) ? 'hot' : ''}`} data-r style={{ transitionDelay: `${i * 70}ms` }} onClick={() => setOpen(d.id)}>
              <span className="mono dim">{d.code}{d.flagship ? '  //  FLAGSHIP' : ''}</span><h3>{d.title}</h3><p>{d.summary}</p>
              <ul className="chips">{d.stack.slice(0, d.flagship ? 6 : 4).map((s) => <li key={s}>{s}</li>)}</ul><span className="open mono">OPEN FILE →</span><i className="scan" />
            </button>))}</div>
        </section>
        <section id="skills" className="sg-sec"><h2 className="mono sg-h" data-r><Scramble text="02 // SKILLS WITH PROOF" /></h2>
          <p className="sg-sub" data-r>Hover a skill to light up the files where I used it.</p>
          <div className="sg-skills">{STAGE.skills.map((g, i) => (<div key={g.group} data-r style={{ transitionDelay: `${i * 80}ms` }}><h3 className="mono">{g.group}</h3><p>{g.blurb}</p>
            <ul className="chips big">{Array.from(new Set(g.reel)).map((s) => <li key={s} tabIndex={0} className={dossiersFor(s).length ? 'has' : ''} onMouseEnter={() => setHot(s)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(s)} onBlur={() => setHot(null)}>{s}</li>)}</ul></div>))}</div>
        </section>
        <section id="notes" className="sg-sec"><h2 className="mono sg-h" data-r><Scramble text="03 // TECHNICAL NOTES" /></h2>
          <div className="sg-notes">{NOTES.map((n, i) => (<details key={n.id} data-r style={{ transitionDelay: `${i * 70}ms` }}><summary><span className="mono dim">N-0{i + 1}</span><b>{n.t}</b><i>+</i></summary><p>{n.d}</p></details>))}</div>
        </section>
        <section id="contact" className="sg-sec sg-contact"><h2 className="mono sg-h" data-r><Scramble text="04 // OPEN CHANNEL" /></h2>
          <p className="sg-big" data-r>Let&apos;s build something that works.</p>
          <div className="sg-cta" data-r>
            {STAGE.email && <button className="sg-btn pri" onClick={copyMail}>{copied ? 'Copied' : STAGE.email}</button>}
            {STAGE.resume && <a className="sg-btn" href={STAGE.resume} target="_blank" rel="noreferrer">Résumé ↗</a>}
            <a className="sg-btn" href={STAGE.github} target="_blank" rel="noreferrer">GitHub ↗</a>
          </div>
        </section>
        <footer className="sg-foot mono"><span>SIGNAL v0.1</span><span>Built with Next.js, React, GSAP, Motion and a GLSL shader</span><button onClick={play}>Play the casino ↗</button></footer>
      </main>
      <DossierView d={dossier as Dossier | null} onClose={() => setOpen(null)} onStep={step} />
      <Palette open={pal} onClose={() => setPal(false)} actions={actions} />
      <div className="sg-live" aria-live="polite">{copied ? 'Email copied' : ''}</div>
    </div>
  );
}
