"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Github, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import CustomCursor from "@/components/CustomCursor";
import { profile, projects } from "@/content/profile";

const suits = ["♠", "♦", "♣", "♥"];

export default function Portfolio() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const active = projects.find((project) => project.id === selected) ?? projects[0];
  useEffect(() => { const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); }; window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close); }, []);
  return <>
    <CustomCursor />
    <a className="skip" href="#main">Skip to content</a>
    <header className="house-nav"><Link href="/" className="house-mark" data-cursor="link"><span>✦</span> THE HOUSE</Link><button type="button" className="menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation" aria-expanded={menuOpen} data-cursor="button">{menuOpen ? <X /> : <Menu />}</button><nav className={menuOpen ? "open" : ""} aria-label="Primary">{profile.navigation.map((item) => <a href={item.href} key={item.href} onClick={() => setMenuOpen(false)} data-cursor="link">{item.label}</a>)}</nav></header>
    <main id="main">
      <section className="casino-hero"><div className="hero-architecture" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/><i/></div><motion.div className="hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7 }}><p className="kicker">{profile.hero.kicker}</p><div className="marquee"><span className="marquee-eyebrow">{profile.hero.eyebrow}</span><h1>THE <em>HOUSE</em></h1><span className="marquee-rule">✦ &nbsp; {profile.hero.rule} &nbsp; ✦</span></div><p className="hero-deck">{profile.hero.description}</p><a href="#games" className="gold-button" data-cursor="button">{profile.hero.cta} <ArrowDownRight /></a></motion.div><div className="hero-sidecard" aria-hidden="true"><span>A</span><b>♠</b><small>THE<br/>HOUSE</small></div><span className="scroll-cue">{profile.hero.scrollCue} <b>↓</b></span></section>
      <section id="games" className="gaming-floor"><header className="section-heading"><p>{profile.floor.kicker}</p><h2>THE <em>WORK</em> IS ON<br/>THE TABLE.</h2><span>{profile.floor.instruction}</span></header><div className="table-rim"><div className="felt"><div className="project-table">{projects.map((project, index) => <button type="button" key={project.id} className={`project-card card-${index} ${selected === project.id ? "selected" : ""}`} onClick={() => setSelected(selected === project.id ? null : project.id)} data-cursor="project"><span className="card-index">0{index + 1}</span><span className="suit">{suits[index]}</span><strong>{project.title}</strong><small>{project.category}</small><i>{profile.floor.viewHand} <ArrowUpRight size={14}/></i></button>)}</div></div></div>{selected && <motion.article className="hand-detail" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35 }}><div><p className="kicker">{profile.floor.selectedHand} / {active.number}</p><h3>{active.title}</h3><p>{active.overview}</p></div><div className="detail-stack"><p>{profile.floor.stack}</p><ul>{active.stack.map((item) => <li key={item}>{item}</li>)}</ul></div><div className="detail-actions"><Link href={`/projects/${active.id}`} className="gold-button" data-cursor="button">{profile.floor.openCaseStudy} <ArrowUpRight /></Link><button type="button" className="plain-button" onClick={() => setSelected(null)} data-cursor="button">{profile.floor.returnToTable}</button></div></motion.article>}</section>
      <section id="backroom" className="backroom"><div className="section-heading"><p>{profile.backRoom.kicker}</p><h2>BUILT FOR THE<br/><em>LONG GAME.</em></h2></div><div className="ledger"><div className="ledger-top"><span>{profile.backRoom.ledgerTitle}</span><span>{profile.backRoom.ledgerSubtitle}</span></div><div className="ledger-grid">{profile.skillGroups.map((group) => <article key={group.number}><b>{group.number}</b><h3>{group.title}</h3><p>{group.description}</p></article>)}</div><div className="ledger-footer">INPUTS <i/> IMPLEMENTATION <i/> TESTING <i/> LEARNING</div></div></section>
      <section id="lounge" className="lounge"><div className="lounge-card"><p className="kicker">{profile.lounge.kicker}</p><h2>QUIET CONFIDENCE.<br/><em>CURIOUS HANDS.</em></h2>{profile.lounge.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}<a href={`mailto:${profile.email}`} className="ivory-button" data-cursor="button">{profile.lounge.cta} <ArrowUpRight /></a></div><div className="lounge-chip" aria-hidden="true"><span>THE<br/>HOUSE</span><b>✦</b><small>ASHISH<br/>AGARWAL</small></div></section>
      <section id="cashier" className="cashier"><p className="kicker">{profile.cashier.kicker}</p><h2>YOUR NEXT<br/><em>MOVE.</em></h2><p>{profile.cashier.description}</p><div className="cashier-actions"><a href={`mailto:${profile.email}`} data-cursor="link">{profile.email.toUpperCase()} <ArrowUpRight /></a><a href={profile.github} target="_blank" rel="noreferrer" data-cursor="link">{profile.cashier.githubLabel} <Github size={16}/></a><a href="#games" data-cursor="link">{profile.cashier.backToFloor} ↑</a></div></section>
    </main><footer className="house-footer"><span>{profile.footer[0]}</span><span>{profile.footer[1]}</span></footer>
  </>;
}
