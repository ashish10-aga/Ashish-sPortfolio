'use client';
import dynamic from 'next/dynamic';
import type { Dossier } from './data';

const Huffman = dynamic(() => import('./demos/Huffman'), { ssr: false, loading: () => <p className="lab-note mono">Loading…</p> });
const Career = dynamic(() => import('./demos/Career'), { ssr: false, loading: () => <p className="lab-note mono">Loading…</p> });
const Airline = dynamic(() => import('./demos/Airline'), { ssr: false, loading: () => <p className="lab-note mono">Loading…</p> });
const Casino = dynamic(() => import('./demos/Casino'), { ssr: false });
const Live = dynamic(() => import('./demos/Live'), { ssr: false });
const BLURB: Record<NonNullable<Dossier['demo']>, string> = { huffman: 'Interactive demo of the algorithm, running in your browser.', career: 'Same pipeline as the repository, running in your browser.', airline: 'A real SQL engine (SQLite via WebAssembly) on a sample airline schema.', casino: 'Playable right here, inside the portfolio.' };
/** The live lab for a file. */
export function Lab({ d }: { d: Dossier }) {
  if (!d.demo && d.liveUrl) return (<section className="wide lab-sec"><h3 className="mono">LIVE APP <em>Running on its real deployment.</em></h3><Live url={d.liveUrl} title={d.title} /></section>);
  if (!d.demo) return null;
  return (<section className="wide lab-sec"><h3 className="mono">LIVE LAB <em>{BLURB[d.demo]}</em></h3>{d.demo === 'huffman' && <Huffman />}{d.demo === 'career' && <Career />}{d.demo === 'airline' && <Airline />}{d.demo === 'casino' && <Casino />}</section>);
}
