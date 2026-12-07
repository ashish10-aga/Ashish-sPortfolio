'use client';
import { useHouse } from '@/lib/store';
/** The casino is a project inside the portfolio. This launches it, and the Portfolio button inside brings you back. */
export default function Casino() {
  const set = useHouse((s) => s.set);
  return (
    <div className="lab lab-casino">
      <p>A walkable 3D casino with 22 playable slot machines, roulette and blackjack. Every result comes from a tested engine, and chips are play money only.</p>
      <div className="sg-cta"><button className="sg-btn pri" onClick={() => set({ view: 'play', entered: false })}>Launch THE HOUSE <span>↗</span></button></div>
      <p className="lab-note mono">Walk with the mouse and W A S D. Click any machine to play. Press “← Back to the portfolio” at any time to come back here.</p>
    </div>
  );
}
