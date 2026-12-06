'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { STAGE } from '@/content/stage';
import { useHouse } from '@/lib/store';
import { DOSSIERS, NOTES, PERSONAS, SKILLS, STATUS, proofFor, type Dossier, type Persona } from './data';
import { Github } from './Github';
import { Glitch, Scramble } from './Glitch';
import { Backdrop } from './Backdrop';
import { Ghosts } from './Ghosts';
import { AshIdentityReveal, INTRO_KEY, introSeen } from './AshIdentityReveal';
import { Palette, type Cmd } from './Palette';
import { DossierView } from './Dossier';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';

gsap.registerPlugin(ScrollTrigger);
const HeroCore = dynamic(() => import('./HeroCore'), { ssr: false });

const HERO_CTA: Record<Persona, string> = { any: 'See the work', recruiter: 'Contact me', engineer: 'Read the architecture', founder: 'See what I’ve shipped' };
const LAB_COUNT = DOSSIERS.filter((d) => d.demo).length;
type Intro = 'play' | 'done';

/** The portfolio. One signature moment (the AGENTSH reveal), then calm, readable work. */
export default function Signal() {
  const set = useHouse((s) => s.set);
  const [intro, setIntro] = useState<Intro>('play'), [introRun, setIntroRun] = useState(0), [revealed, setRevealed] = useState(false);
  const [persona, setPersona] = useState<Persona>('any'), [open, setOpen] = useState<string | null>(null), [pal, setPal] = useState(false), [hot, setHot] = useState<string | null>(null), [copied, setCopied] = useState(false);
  const prog = useRef<HTMLDivElement>(null), bento = useRef<HTMLDivElement>(null), hero = useRef<HTMLElement>(null);

  // Decide before the first paint whether the intro plays, so returning visitors never see a flash of it.
  useLayoutEffect(() => {
    const force = new URLSearchParams(location.search).get('intro') === '1';
    if (introSeen() && !force) { setIntro('done'); setRevealed(true); }
    try { const p = sessionStorage.getItem('sg-persona') as Persona | null; if (p) setPersona(p); } catch { /* private mode */ }
  }, []);
  useEffect(() => {
    const sc = () => { if (prog.current) prog.current.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`; };
    const kd = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal((v) => !v); } };
    addEventListener('scroll', sc, { passive: true }); addEventListener('keydown', kd);
    return () => { removeEventListener('scroll', sc); removeEventListener('keydown', kd); };
  }, []);
  useEffect(() => {
    if (!revealed) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    document.querySelectorAll('.sg [data-r]:not(.in)').forEach((el) => io.observe(el)); return () => io.disconnect();
  }, [revealed]);

  // Scroll story (GSAP ScrollTrigger): cards rise in 3D as they enter, the hero copy drifts back as you leave it,
  // and each section rule draws itself with scroll. Pointer tilt on cards uses quickTo on CSS variables.
  useEffect(() => {
    if (!revealed) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.sg-bento .card');
      if (!reduced) {
        cards.forEach((c, i) => gsap.fromTo(c, { '--ty': '70px', '--rx': '14deg', autoAlpha: 0 }, {
          '--ty': '0px', '--rx': '0deg', autoAlpha: 1, duration: 1.1, ease: 'expo.out', delay: (i % 3) * 0.08,
          scrollTrigger: { trigger: c, start: 'top 92%', once: true },
        }));
        if (hero.current) gsap.to(hero.current.querySelectorAll('.sg-hero-copy > *'), {
          yPercent: -18, autoAlpha: 0.15, stagger: 0.03, ease: 'none',
          scrollTrigger: { trigger: hero.current, start: 'top top', end: 'bottom 20%', scrub: 0.5 },
        });
      }
      gsap.utils.toArray<HTMLElement>('.sg-h').forEach((h) => gsap.fromTo(h, { '--rule': 0 }, {
        '--rule': 1, ease: 'none', scrollTrigger: { trigger: h, start: 'top 90%', end: 'top 45%', scrub: reduced ? false : 0.4 },
      }));
    });
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced;
    const offs: (() => void)[] = [];
    if (fine) bento.current?.querySelectorAll<HTMLElement>('.card').forEach((c) => {
      const rx = gsap.quickTo(c, '--tilt-x', { duration: 0.5, ease: 'power3.out' }), ry = gsap.quickTo(c, '--tilt-y', { duration: 0.5, ease: 'power3.out' });
      const move = (e: PointerEvent) => { const b = c.getBoundingClientRect(); ry(((e.clientX - b.left) / b.width - 0.5) * 8); rx(-((e.clientY - b.top) / b.height - 0.5) * 8); c.style.setProperty('--mx', `${e.clientX - b.left}px`); c.style.setProperty('--my', `${e.clientY - b.top}px`); };
      const leave = () => { rx(0); ry(0); };
      c.addEventListener('pointermove', move); c.addEventListener('pointerleave', leave);
      offs.push(() => { c.removeEventListener('pointermove', move); c.removeEventListener('pointerleave', leave); });
    });
    return () => { ctx.revert(); offs.forEach((f) => f()); };
  }, [revealed]);

  const handoff = useCallback(() => setRevealed(true), []);
  const introDone = useCallback(() => setIntro('done'), []);
  const replay = useCallback(() => { try { sessionStorage.removeItem(INTRO_KEY); } catch { /* ignore */ } setOpen(null); scrollTo({ top: 0 }); setIntroRun((n) => n + 1); setIntro('play'); }, []);
  const choose = (p: Persona) => { const next = persona === p ? 'any' : p; setPersona(next); try { sessionStorage.setItem('sg-persona', next); } catch { /* private mode */ } };
  const step = useCallback((dir: 1 | -1) => setOpen((id) => { const i = DOSSIERS.findIndex((d) => d.id === id); return DOSSIERS[(i + dir + DOSSIERS.length) % DOSSIERS.length].id; }), []);
  const dossier = useMemo(() => DOSSIERS.find((d) => d.id === open) ?? null, [open]);
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const play = () => set({ view: 'play', entered: false });
  const house = () => setOpen('the-house');
  const copyMail = () => { navigator.clipboard?.writeText(STAGE.email as string); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const actions: Cmd[] = useMemo(() => [
    ...DOSSIERS.map((d) => ({ id: d.id, label: `Open ${d.title}`, hint: d.demo ? 'live lab' : d.tag, run: () => setOpen(d.id) })),
    { id: 'w', label: 'Go to work', hint: 'section', run: () => go('files') }, { id: 's', label: 'Go to skills', hint: 'section', run: () => go('skills') },
    { id: 'gh', label: 'Go to GitHub repositories', hint: 'section', run: () => go('github') }, { id: 'n', label: 'Go to technical notes', hint: 'section', run: () => go('notes') },
    { id: 'c', label: 'Go to contact', hint: 'section', run: () => go('contact') },
    ...(STAGE.email ? [{ id: 'm', label: 'Copy email address', hint: STAGE.email, run: copyMail }] : []),
    ...(STAGE.resume ? [{ id: 'r', label: 'Open résumé', hint: 'PDF', run: () => window.open(STAGE.resume as string, '_blank') }] : []),
    { id: 'g', label: 'Open GitHub profile', hint: 'github.com', run: () => window.open(STAGE.github, '_blank') },
    { id: 'p', label: 'Play THE HOUSE casino', hint: '3D game', run: play },
    { id: 'i', label: 'Replay the intro', hint: 'AGENTSH', run: replay },
  ], []); // eslint-disable-line react-hooks/exhaustive-deps
  const cta = () => { if (persona === 'engineer') setOpen('the-house'); else if (persona === 'recruiter') go('contact'); else go('files'); };

  return (
    <div className={`sg ${revealed ? 'is-live' : ''}`} data-persona={persona}>
      <noscript><style>{'.ash{display:none!important}.sg [data-r]{opacity:1!important;transform:none!important}.brand-word{visibility:visible!important}'}</style></noscript>
      <Backdrop /><div className="sg-grain" aria-hidden="true" /><Ghosts active={revealed && intro === 'done'} />
      <div className="sg-prog" ref={prog} aria-hidden="true" />
      {intro === 'play' && <AshIdentityReveal key={introRun} onHandoff={handoff} onDone={introDone} />}
      <a className="sg-skip" href="#files">Skip to the work</a>
      <header className="sg-top">
        <a className="sg-brand" href="#top" aria-label={`${STAGE.name}, home`}>
          <i /><span className="brand-word" data-brand-word style={{ visibility: intro === 'done' ? 'visible' : 'hidden' }}>A<b>GENT</b>SH</span><span className="brand-name mono">{STAGE.name.toUpperCase()}</span>
        </a>
        <nav aria-label="Primary"><a href="#files">Work</a><a href="#skills">Skills</a><a href="#github">GitHub</a><a href="#notes">Notes</a><a href="#contact">Contact</a></nav>
        <div className="sg-top-r"><button className="sg-k" onClick={() => setPal(true)} aria-label="Search (Command K)"><kbd>⌘</kbd><kbd>K</kbd></button><button className="sg-play" onClick={house}>The House <span>↗</span></button></div>
      </header>
      <main className="sg-main">
        <section id="top" className="sg-hero" ref={hero}>
          <HeroCore active={revealed} />
          <div className="sg-hero-copy">
          <p className="mono sg-eyebrow" data-r>{STAGE.role.toUpperCase()} · FULL-STACK + MACHINE LEARNING</p>
          <h1 data-r><Glitch text={STAGE.name} as="span" className="sg-name" /></h1>
          <p className="sg-lede" data-r>I build web apps and practical machine-learning tools. {LAB_COUNT} of the projects below run live in your browser, so you can try them instead of taking my word for it.</p>
          <div className="sg-cta" data-r><button className="sg-btn pri" onClick={cta}><AnimatePresence mode="wait" initial={false}><motion.span key={persona} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>{HERO_CTA[persona]}</motion.span></AnimatePresence> <span>→</span></button><button className="sg-btn" onClick={() => setPal(true)}>Search <kbd>⌘K</kbd></button></div>
          <div className="sg-persona" data-r role="group" aria-label="Tailor this page">
            <span className="mono dim">VIEWING AS</span>
            {PERSONAS.filter((p) => p.id !== 'any').map((p) => <button key={p.id} aria-pressed={persona === p.id} onClick={() => choose(p.id)}>{p.label}</button>)}
          </div>
          <div className="sg-tiles" data-r>
            {STATUS.map((s) => <div className="tile" key={s.k}><span className="mono dim">{s.k}</span><p>{s.v}</p></div>)}
            <div className="tile"><span className="mono dim">LIVE LABS</span><p>{LAB_COUNT} projects you can run on this page</p></div>
          </div>
          </div>
        </section>
        <section id="files" className="sg-sec sg-files"><h2 className="mono sg-h" data-r><Scramble text="01 // WORK" /></h2>
          <p className="sg-sub" data-r>Files marked LIVE LAB run right here. Open any file for the problem, the build and the results.</p>
          <div className="sg-bento" ref={bento}>{DOSSIERS.map((d) => (
            <button key={d.id} className={`card ${d.flagship ? 'flag' : ''} ${hot && proofFor(hot).includes(d.id) ? 'hot' : ''}`} onClick={() => setOpen(d.id)}>
              <span className="mono dim">{d.code}{d.flagship ? '  //  FLAGSHIP' : ''}{d.demo ? '  //  LIVE LAB' : ''}{d.liveUrl ? '  //  LIVE SITE' : ''}</span><h3>{d.title}</h3><p>{d.summary}</p>
              <ul className="chips">{d.stack.slice(0, d.flagship ? 6 : 4).map((s) => <li key={s}>{s}</li>)}</ul><span className="open mono">VIEW PROJECT →</span><i className="scan" /><i className="glare" />
            </button>))}</div>
        </section>
        <section id="skills" className="sg-sec"><h2 className="mono sg-h" data-r><Scramble text="02 // SKILLS" /></h2>
          <p className="sg-sub" data-r>Hover or focus a skill to highlight the projects that use it.</p>
          <div className="sg-skills">{SKILLS.map((g, i) => (<div key={g.group} data-r style={{ transitionDelay: `${i * 80}ms` }}><h3 className="mono">{g.group}</h3><p>{g.blurb}</p>
            <ul className="chips big">{g.items.map((x) => <li key={x} tabIndex={0} className={proofFor(x).length ? 'has' : ''} onMouseEnter={() => setHot(x)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(x)} onBlur={() => setHot(null)}>{x}</li>)}</ul></div>))}</div>
        </section>
        <section id="github" className="sg-sec"><h2 className="mono sg-h" data-r><Scramble text="03 // GITHUB" /></h2><Github /></section>
        <section id="notes" className="sg-sec"><h2 className="mono sg-h" data-r><Scramble text="04 // NOTES" /></h2>
          <div className="sg-notes">{NOTES.map((n, i) => (<details key={n.id} data-r style={{ transitionDelay: `${i * 70}ms` }}><summary><span className="mono dim">N-0{i + 1}</span><b>{n.t}</b><i>+</i></summary><p>{n.d}</p></details>))}</div>
        </section>
        <section id="contact" className="sg-sec sg-contact"><h2 className="mono sg-h" data-r><Scramble text="05 // CONTACT" /></h2>
          <p className="sg-big" data-r>Let&apos;s build something that works.</p>
          <div className="sg-cta" data-r>
            {STAGE.email && <button className="sg-btn pri" onClick={copyMail}>{copied ? 'Email copied' : `Copy ${STAGE.email}`}</button>}
            {STAGE.resume && <a className="sg-btn" href={STAGE.resume} target="_blank" rel="noreferrer">Download résumé ↗</a>}
            <a className="sg-btn" href={STAGE.github} target="_blank" rel="noreferrer">GitHub ↗</a>
          </div>
        </section>
        <footer className="sg-foot mono"><span>AGENTSH · {STAGE.name}</span><button onClick={replay}>Replay intro</button><button onClick={house}>The House ↗</button></footer>
      </main>
      <DossierView d={dossier as Dossier | null} onClose={() => setOpen(null)} onStep={step} />
      <Palette open={pal} onClose={() => setPal(false)} actions={actions} />
      <div className="sg-live" aria-live="polite">{copied ? 'Email copied' : ''}</div>
    </div>
  );
}
