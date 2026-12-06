'use client';
import { motion } from 'motion/react';
import { STAGE } from '@/content/stage';
import { useHouse } from '@/lib/store';
import { Backdrop } from '../signal/Backdrop';
import { Glitch } from '../signal/Glitch';

/** The front door: two separate places. The work, and the playground. */
export function Choose() {
  const set = useHouse((s) => s.set), tier = useHouse((s) => s.tier);
  return (
    <section className="ch" aria-label="Choose how to explore">
      <Backdrop />
      <div className="ch-in">
        <p className="ch-sub">{STAGE.name.toUpperCase()}  //  {STAGE.role.toUpperCase()}</p>
        <h1 className="ch-mark"><Glitch text="THE HOUSE" /></h1>
        <p className="ch-sub" style={{ marginTop: 10 }}>SELECT A DESTINATION</p>
        <div className="ch-grid">
          <motion.button className="ch-tile" onClick={() => set({ view: 'portfolio' })} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 130, damping: 18, delay: 0.15 }} data-cursor="OPEN">
            <span className="n">01 / THE WORK</span><h2>Portfolio</h2><p>Project files, architecture, results and contact. Built like an operator console. About two minutes.</p><span className="go">ENTER →</span>
          </motion.button>
          {tier !== 'none' && (
            <motion.button className="ch-tile play" onClick={() => set({ view: 'play', entered: false })} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 130, damping: 18, delay: 0.3 }} data-cursor="PLAY">
              <span className="n">02 / THE PLAYGROUND</span><h2>Play</h2><p>Walk a 3D casino and play real games: 22 slot machines, roulette and blackjack, each run by a tested engine. Play money only.</p><span className="go">ENTER →</span>
            </motion.button>
          )}
        </div>
        <p className="ch-note">CHIPS ARE PLAY MONEY WITH NO CASH VALUE. NOTHING HERE TAKES REAL MONEY.</p>
      </div>
    </section>
  );
}
