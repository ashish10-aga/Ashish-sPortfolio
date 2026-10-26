"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Github, Menu, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects } from "@/data/projects";

const CosmosCanvas = dynamic(() => import("@/components/3d/CosmosCanvas"), { ssr: false, loading: () => <div className="canvas-fallback" /> });

export default function Portfolio() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeProject, setActiveProject] = useState(projects[0].id);
  const [focusedProject, setFocusedProject] = useState<string | null>(null);
  const [journeyProgress, setJourneyProgress] = useState(0);
  const [canvasFailed, setCanvasFailed] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const active = projects.find((project) => project.id === activeProject) ?? projects[0];
  const focusProject = useCallback((id: string) => { setActiveProject(id); setFocusedProject(id); }, []);
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || !mainRef.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const updateProgress = () => {
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      setJourneyProgress(limit > 0 ? Math.min(1, Math.max(0, window.scrollY / limit)) : 0);
    };
    updateProgress();
    const trigger = ScrollTrigger.create({ trigger: mainRef.current, start: "top top", end: "bottom bottom", onUpdate: updateProgress });
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => { trigger.kill(); window.removeEventListener("scroll", updateProgress); };
  }, []);
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="nav"><Link href="/" className="brand">CODE <i>/</i> COSMOS</Link><button className="menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X /> : <Menu />}</button>
      <nav className={menuOpen ? "open" : ""} aria-label="Primary"><a href="#work">WORK</a><a href="#about">ABOUT</a><a href="#contact">CONTACT</a><a href="https://github.com/ashish10-aga" target="_blank" rel="noreferrer">GITHUB <ArrowUpRight size={13}/></a></nav>
    </header>
    <main id="main" ref={mainRef}>
      {canvasFailed ? <div className="canvas-fallback scene-fallback" role="status">3D scene unavailable. The full portfolio remains available below.</div> : <CosmosCanvas progress={journeyProgress} focusedProject={focusedProject} onSelectProject={focusProject} onCanvasError={() => setCanvasFailed(true)} />}
      <section className="hero section"><div className="eyebrow">01 — ENTRY / COORDINATES 19°07′N 72°52′E</div><motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>I BUILD<br/><em>WORLDS</em><br/>WITH CODE.</motion.h1><div className="hero-copy"><p>Computer science engineer creating thoughtful software systems and exploring AI/ML through code, research, and interaction.</p><div className="actions"><a className="button orange" href="#work">EXPLORE PROJECTS <ArrowDownRight /></a><a className="button" href="#about">ABOUT / RÉSUMÉ <ArrowDownRight /></a></div></div><span className="scroll-note">SCROLL TO ENTER <span>↓</span></span></section>
      <section id="work" className="work section"><div className="section-label">02 — ORBIT / SELECT A SIGNAL</div><div className="work-head"><h2>PROJECT<br/><em>INDEX</em></h2><p>A small constellation of systems, interfaces, algorithms, and experiments.</p></div><div className="project-grid">{projects.map((project) => <button key={project.id} className={`project-card ${activeProject === project.id ? "active" : ""}`} onClick={() => focusProject(project.id)}><span>{project.number}</span><strong>{project.title}</strong><small>{project.category}</small><ArrowUpRight /></button>)}</div>
        <motion.article className="project-detail" key={active.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><div><span className="mono">{focusedProject ? "FOCUSED OBJECT" : "ORBITAL OBJECT"} / {active.number}</span><h3>{active.title}</h3><p>{active.overview}</p></div><div><span className="mono">TECHNOLOGIES</span><ul>{active.stack.map((item) => <li key={item}>{item}</li>)}</ul>{active.repository ? <a className="text-link" href={active.repository} target="_blank" rel="noreferrer">VIEW REPOSITORY <Github size={16}/></a> : <Link className="text-link" href={`/projects/${active.id}`}>VIEW CASE STUDY <ArrowUpRight size={16}/></Link>}</div><div className="project-actions"><Link className="button" href={`/projects/${active.id}`}>CASE STUDY <ArrowUpRight /></Link>{focusedProject && <button className="button clear-focus" onClick={() => setFocusedProject(null)}>RETURN TO OVERVIEW</button>}</div></motion.article>
      </section>
      <section className="lab section"><div className="section-label">03 — LAB / ENGINEERING + INTELLIGENCE</div><div className="lab-grid"><h2>MAKE THE<br/><em>INVISIBLE</em><br/>LEGIBLE.</h2><div className="flow"><span>INPUT DATA</span><b>→</b><span>FEATURE PREP</span><b>→</b><span>MODEL</span><b>→</b><span>PREDICTION</span><b>→</b><span>EVALUATION</span></div><div className="lab-copy"><p>The lab is where implementation meets scrutiny: data flows, trade-offs, and the limits of a system are part of the work—not an afterthought.</p><p>For the career-path project, the public narrative stays deliberately grounded in a verified workflow: annotated input, preprocessing, model selection, classification, and evaluation.</p></div></div></section>
      <section id="about" className="about section"><div className="section-label">04 — PROFILE / BUILT WITH INTENT</div><div className="about-grid"><h2>ENGINEERING<br/>WITH <em>CURIOUS</em><br/>HANDS.</h2><div><p>I’m Ashish, a computer science engineer focused on creating useful software and learning deeply from each system I build.</p><p>My work moves between full-stack web development, algorithmic problem-solving, databases, and responsible AI/ML exploration.</p><a className="button" href="mailto:ashish10aga@gmail.com">REQUEST RÉSUMÉ <ArrowUpRight /></a></div></div></section>
      <section id="contact" className="contact section"><div className="section-label">05 — WORKSTATION / OPEN CHANNEL</div><h2>LET’S BUILD<br/><em>SOMETHING.</em></h2><div className="contact-bottom"><a href="mailto:ashish10aga@gmail.com">ASHISH10AGA@GMAIL.COM <ArrowUpRight /></a><a href="https://github.com/ashish10-aga" target="_blank" rel="noreferrer">GITHUB <ArrowUpRight /></a><a href="#main">BACK TO ORIGIN ↑</a></div></section>
    </main><footer>© {new Date().getFullYear()} ASHISH — CODE / COSMOS <span>DESIGNED FOR THE OPEN WEB</span></footer>
  </>;
}
