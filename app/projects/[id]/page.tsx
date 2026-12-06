import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DOSSIERS } from '@/components/house/signal/data';
import { DossierBody } from '@/components/house/signal/Dossier';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import '@/app/signal.css';

export function generateStaticParams() { return DOSSIERS.map((d) => ({ id: d.id })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const d = DOSSIERS.find((x) => x.id === id);
  return d ? { title: `${d.title} | Ashish Agarwal`, description: d.summary } : {};
}
/** Standalone case study, in the same system as the portfolio. Server-rendered, readable without JavaScript. */
export default async function CaseStudy({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const i = DOSSIERS.findIndex((x) => x.id === id); if (i < 0) notFound();
  const d = DOSSIERS[i], prev = DOSSIERS[(i - 1 + DOSSIERS.length) % DOSSIERS.length], next = DOSSIERS[(i + 1) % DOSSIERS.length];
  return (
    <div className="sg cs">
      <a className="sg-skip" href="#main">Skip to content</a>
      <nav className="cs-top" aria-label="Case study"><Link href="/?view=portfolio">← Portfolio</Link><Link href="/?view=play">Play the casino ↗</Link></nav>
      <main id="main" className="cs-body"><DossierBody d={d} /></main>
      <nav className="cs-nav" aria-label="Other files"><Link href={`/projects/${prev.id}`}>← {prev.title}</Link><Link href={`/projects/${next.id}`}>{next.title} →</Link></nav>
    </div>
  );
}
