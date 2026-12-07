import type { Metadata, Viewport } from 'next';
import House from '@/components/house/House';
import { STAGE } from '@/content/stage';

export const metadata: Metadata = { title: { absolute: `${STAGE.name} | ${STAGE.role}` }, description: STAGE.tagline, openGraph: { title: `${STAGE.name} | ${STAGE.role}`, description: STAGE.tagline, type: 'website' }, twitter: { card: 'summary_large_image', title: `${STAGE.name} | ${STAGE.role}`, description: STAGE.tagline } };
export const viewport: Viewport = { themeColor: '#F3EEE3', colorScheme: 'light dark' };

/** Server-rendered semantic content: readable with JavaScript off, by screen readers and by crawlers. */
export default function Page() {
  return (
    <House>
      <h1>{STAGE.name}</h1><p>{STAGE.role}. {STAGE.tagline}</p>
      <h2>Projects</h2>
      <ul>{STAGE.projects.map((p) => <li key={p.id}><a href={`/projects/${p.id}`}>{p.title}</a>: {p.tag}. {p.line}</li>)}</ul>
      <h2>Skills</h2>
      {STAGE.skills.map((g) => <section key={g.group}><h3>{g.group}</h3><p>{g.blurb}</p></section>)}
      <h2>{STAGE.lounge.title}</h2><p>{STAGE.lounge.statements.join(' ')}</p>
      <h2>Contact</h2>
      <p>{STAGE.email && <a href={`mailto:${STAGE.email}`}>Email</a>} <a href={STAGE.github}>GitHub</a></p>
    </House>
  );
}
