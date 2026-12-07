'use client';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/instrument-sans';
import '@fontsource/caveat/500.css';
import '@fontsource/caveat/700.css';
import '@/app/wow.css';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useHouse } from '@/lib/store';
import { STAGE } from '@/content/stage';
import { DOSSIERS, type Dossier } from '@/components/house/signal/data';
import { DossierView } from '@/components/house/signal/Dossier';
import { Palette, type Cmd } from '@/components/house/signal/Palette';
import { AshIdentityReveal, INTRO_KEY, introSeen } from '@/components/house/signal/AshIdentityReveal';
import { WowCursor } from './Cursor';
import { Hero } from './Hero';
import { Index, Skills, Contact } from './Sections';
import { Notebook } from './Notebook';
import { PenSelect } from './PenSelect';

gsap.registerPlugin(ScrollTrigger);
type Theme = 'paper' | 'night';

/** The portfolio as a hand-drawn notebook: a page you can play with, project spreads that draw themselves, an index, a toolbox and a hello. */
export default function Wow() {
  const set = useHouse((s) => s.set);
  const [intro, setIntro] = useState<'play' | 'done'>('play'), [run, setRun] = useState(0), [live, setLive] = useState(false);
  const [open, setOpen] = useState<string | null>(null), [pal, setPal] = useState(false), [theme, setTheme] = useState<Theme>('paper');

  useLayoutEffect(() => {
    try { const t = localStorage.getItem('agentsh-theme') as Theme | null; setTheme(t ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'paper')); } catch { /* private mode */ }
  }, []);
  const flip = () => setTheme((t) => { const n = t === 'paper' ? 'night' : 'paper'; try { localStorage.setItem('agentsh-theme', n); } catch { /* ignore */ } return n; });
  useLayoutEffect(() => { if (introSeen() && new URLSearchParams(location.search).get('intro') !== '1') { setIntro('done'); setLive(true); } }, []);
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const kd = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal((v) => !v); } };
    addEventListener('keydown', kd);
    if (reduced) return () => removeEventListener('keydown', kd);
    const lenis = new Lenis({ lerp: 0.1, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000); gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
    return () => { removeEventListener('keydown', kd); gsap.ticker.remove(raf); lenis.destroy(); };
  }, []);

  const handoff = useCallback(() => setLive(true), []), introDone = useCallback(() => setIntro('done'), []);
  const play = useCallback(() => set({ view: 'play', entered: false }), [set]);
  const replay = useCallback(() => { try { sessionStorage.removeItem(INTRO_KEY); } catch { /* ignore */ } scrollTo({ top: 0 }); setRun((n) => n + 1); setIntro('play'); }, []);
  const step = useCallback((dir: 1 | -1) => setOpen((id) => { const i = DOSSIERS.findIndex((d) => d.id === id); return DOSSIERS[(i + dir + DOSSIERS.length) % DOSSIERS.length].id; }), []);
  const dossier = useMemo(() => DOSSIERS.find((d) => d.id === open) ?? null, [open]);
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const actions: Cmd[] = useMemo(() => [
    ...DOSSIERS.map((d) => ({ id: d.id, label: `Open ${d.title}`, hint: d.tag, run: () => setOpen(d.id) })),
    { id: 's', label: 'Go to the notebook', hint: 'section', run: () => go('notebook') }, { id: 'w', label: 'Go to the index', hint: 'section', run: () => go('work') },
    { id: 'k', label: 'Go to skills', hint: 'section', run: () => go('skills') }, { id: 'c', label: 'Go to contact', hint: 'section', run: () => go('contact') },
    { id: 'g', label: 'Open GitHub profile', hint: 'github.com', run: () => window.open(STAGE.github, '_blank') },
    { id: 'p', label: 'Enter THE HOUSE casino', hint: '3D game', run: play }, { id: 'i', label: 'Replay the intro', hint: 'AGENTSH', run: replay }, { id: 't', label: 'Switch paper / night theme', hint: 'theme', run: flip },
  ], [play, replay]);

  return (
    <div className={`wow sg ${live ? 'is-live' : ''}`} data-theme={theme}>
      <noscript><style>{'.ash{display:none!important}.wow .nm-c,.wow .thing{transform:none!important;opacity:1!important}.brand-word{visibility:visible!important}'}</style></noscript>
      {intro === 'play' && <AshIdentityReveal key={run} onHandoff={handoff} onDone={introDone} />}
      <WowCursor />
      <PenSelect />
      <a className="skip" href="#work">Skip to the project list</a>
      <header className="top">
        <a href="#top" className="brand" data-cursor="home" aria-label={`${STAGE.name}, home`}><span className="brand-word" data-brand-word style={{ visibility: intro === 'done' ? 'visible' : 'hidden' }}>A<b>GENT</b>SH</span></a>
        <nav aria-label="Primary"><a href="#notebook">Notebook</a><a href="#work">Index</a><a href="#skills">Skills</a><a href="#contact">Contact</a></nav>
        <div className="top-r"><button className="theme" onClick={flip} aria-label={`Switch to ${theme === 'paper' ? 'night' : 'paper'} theme`} data-cursor={theme === 'paper' ? 'lights off' : 'lights on'}><span className={theme === 'paper' ? 'on' : ''}>paper</span>/<span className={theme === 'night' ? 'on' : ''}>night</span></button><button className="k" onClick={() => setPal(true)} aria-label="Search (Command K)"><kbd>⌘K</kbd></button><button className="btn sm pri" onClick={play} data-cursor="play">THE HOUSE ↗</button></div>
      </header>
      <main>
        <Hero onOpen={setOpen} onPlay={play} />
        <Notebook onOpen={setOpen} />
        <Index onOpen={setOpen} />
        <Skills />
        <Contact />
      </main>
      <footer className="foot mono"><span>© {new Date().getFullYear()} {STAGE.name}</span><button onClick={replay}>Replay intro</button><button onClick={play}>THE HOUSE ↗</button></footer>
      <DossierView d={dossier as Dossier | null} onClose={() => setOpen(null)} onStep={step} />
      <Palette open={pal} onClose={() => setPal(false)} actions={actions} />
    </div>
  );
}
