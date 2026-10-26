"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Github, Menu, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CustomCursor from "@/components/CustomCursor";
import { projects } from "@/data/projects";

const CosmosCanvas = dynamic(() => import("@/components/3d/CosmosCanvas"), { ssr: false, loading: () => <div className="canvas-fallback" /> });
const phases = [[.08, "entry"], [.18, "portal"], [.47, "universe"], [.65, "lab"], [.8, "workstation"], [1.01, "finale"]] as const;

export default function Portfolio() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeProject, setActiveProject] = useState(projects[0].id);
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [hoveredProject, setHoveredProject] = useState<string | null>(null);
  const [journeyProgress, setJourneyProgress] = useState(0);
  const [canvasFailed, setCanvasFailed] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const active = projects.find((project) => project.id === activeProject) ?? projects[0];
  const phase = phases.find(([end]) => journeyProgress < end)?.[1] ?? "finale";
  const focusProject = useCallback((id: string) => { setActiveProject(id); setSelectedProject(id); }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !mainRef.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({ trigger: mainRef.current, start: "top top", end: "bottom bottom", onUpdate: (self) => setJourneyProgress(self.progress) });
    return () => trigger.kill();
  }, []);
  useEffect(() => { if (journeyProgress > .47 && selectedProject) setSelectedProject(null); }, [journeyProgress, selectedProject]);
  useEffect(() => { const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); }; window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close); }, []);

  return <>
    <CustomCursor />
    <a className="skip" href="#main">Skip to content</a>
    <header className="nav"><Link href="/" className="brand" data-cursor="link">CODE <i>/</i> COSMOS</Link><button className="menu" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle navigation" aria-expanded={menuOpen} data-cursor="button">{menuOpen ? <X /> : <Menu />}</button>
      <nav className={menuOpen ? "open" : ""} aria-label="Primary"><a href="#work" onClick={() => setMenuOpen(false)} data-cursor="link">WORK</a><a href="#about" onClick={() => setMenuOpen(false)} data-cursor="link">ABOUT</a><a href="#contact" onClick={() => setMenuOpen(false)} data-cursor="link">CONTACT</a><a href="https://github.com/ashish10-aga" target="_blank" rel="noreferrer" data-cursor="link">GITHUB <ArrowUpRight size={13}/></a></nav>
    </header>
    <main id="main" ref={mainRef} data-phase={phase}>
      {canvasFailed ? <div className="canvas-fallback scene-fallback" role="status">3D scene unavailable. The full portfolio remains available below.</div> : <CosmosCanvas progress={journeyProgress} focusedProject={selectedProject} hoveredProject={hoveredProject} onSelectProject={focusProject} onHoverProject={setHoveredProject} onCanvasError={() => setCanvasFailed(true)} />}
      <section className="hero section"><motion.div className="eyebrow" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35, delay: .16 }}>01 — ENTRY / COORDINATES 19°07′N 72°52′E</motion.div><motion.h1 initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .9, ease: [0.16, 1, .3, 1] }}>CODE<br/><em>/</em> COSMOS</motion.h1><motion.div className="hero-copy" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .55, delay: .5 }}><p>A software engineer’s portfolio of thoughtful systems, AI/ML research, and useful interfaces.</p><div className="actions"><a className="button orange" href="#work" data-cursor="button">EXPLORE PROJECTS <ArrowDownRight /></a><a className="button" href="#about" data-cursor="button">ABOUT / RÉSUMÉ <ArrowDownRight /></a></div></motion.div><motion.span className="scroll-note" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .35, delay: .85 }}>SCROLL TO ENTER <span>↓</span></motion.span></section>
      <section id="work" className="work section"><div className="section-label">02 — ORBIT / SELECT A SIGNAL</div><div className="work-head"><h2>PROJECT<br/><em>INDEX</em></h2><p>A curated constellation of systems, interfaces, algorithms, and experiments.</p></div><div className="project-grid">{projects.map((project) => <button type="button" key={project.id} className={`project-card ${activeProject === project.id ? "active" : ""}`} onClick={() => focusProject(project.id)} onPointerEnter={() => setHoveredProject(project.id)} onPointerLeave={() => setHoveredProject(null)} data-cursor="project"><span>{project.number}</span><strong>{project.title}</strong><small>{project.category}</small><ArrowUpRight /></button>)}</div>
        <motion.article className="project-detail" key={active.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .28 }}><div><span className="mono">{selectedProject ? "FOCUSED OBJECT" : "ORBITAL OBJECT"} / {active.number}</span><h3>{active.title}</h3><p>{active.overview}</p></div><div><span className="mono">TECHNOLOGIES</span><ul>{active.stack.map((item) => <li key={item}>{item}</li>)}</ul>{active.repository ? <a className="text-link" href={active.repository} target="_blank" rel="noreferrer" data-cursor="link">VIEW REPOSITORY <Github size={16}/></a> : <Link className="text-link" href={`/projects/${active.id}`} data-cursor="link">VIEW CASE STUDY <ArrowUpRight size={16}/></Link>}</div><div className="project-actions"><Link className="button" href={`/projects/${active.id}`} data-cursor="button">CASE STUDY <ArrowUpRight /></Link>{selectedProject && <button className="button clear-focus" onClick={() => setSelectedProject(null)} data-cursor="button">RETURN TO OVERVIEW</button>}</div></motion.article>
      </section>
      <section className="lab section"><div className="section-label">03 — LAB / ENGINEERING + INTELLIGENCE</div><div className="lab-grid"><h2>MAKE THE<br/><em>INVISIBLE</em><br/>LEGIBLE.</h2><div className="flow" aria-label="Engineering workflow"><span>INPUT DATA</span><b>→</b><span>FEATURE PREP</span><b>→</b><span>MODEL</span><b>→</b><span>PREDICTION</span><b>→</b><span>EVALUATION</span></div><div className="lab-copy"><p>The lab is where implementation meets scrutiny: data flows, trade-offs, and system limits are part of the work—not an afterthought.</p><p>The career-path work stays grounded in a verified workflow: annotated input, preprocessing, model selection, classification, and evaluation.</p></div></div></section>
      <section id="about" className="about section"><div className="section-label">04 — PROFILE / BUILT WITH INTENT</div><div className="about-grid"><h2>ENGINEERING<br/>WITH <em>CURIOUS</em><br/>HANDS.</h2><div><p>I’m Ashish, a computer science engineer focused on useful software and learning deeply from each system I build.</p><p>My work moves between full-stack web development, algorithmic problem-solving, databases, and responsible AI/ML exploration.</p><a className="button" href="mailto:ashish10aga@gmail.com" data-cursor="button">REQUEST RÉSUMÉ <ArrowUpRight /></a></div></div></section>
      <section id="contact" className="contact section"><div className="section-label">05 — WORKSTATION / OPEN CHANNEL</div><h2>LET’S BUILD<br/><em>SOMETHING.</em></h2><div className="contact-bottom"><a href="mailto:ashish10aga@gmail.com" data-cursor="link">ASHISH10AGA@GMAIL.COM <ArrowUpRight /></a><a href="https://github.com/ashish10-aga" target="_blank" rel="noreferrer" data-cursor="link">GITHUB <ArrowUpRight /></a><a href="#main" data-cursor="link">BACK TO ORIGIN ↑</a></div></section>
    </main><footer>© {new Date().getFullYear()} ASHISH — CODE / COSMOS <span>DESIGNED FOR THE OPEN WEB</span></footer>
  </>;
}
