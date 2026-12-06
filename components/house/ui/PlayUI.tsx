'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import { fx, live } from '@/lib/live';
import { useHouse } from '@/lib/store';
import { audio } from '@/lib/audio';
import { MACHINES } from '@/lib/world';
import { THEMES, SYMBOLS, spin as slotSpin, type SpinResult, type Theme } from '@/lib/games/slots';
import { ORDER, RED, settle, spin as rouletteSpin, type Bet, type BetKind } from '@/lib/games/roulette';
import { Table, handValue, isBlackjack, type Round, type Card } from '@/lib/games/blackjack';
import { randInt } from '@/lib/games/rng';
import { syncBj, resetBj } from '@/lib/bjsync';

const fmt = (n: number) => n.toLocaleString('en-IN');

/** Symbol art for the DOM reels (same designs as the 3D reel texture). */
function Sym({ i }: { i: number }) {
  const c = ['#C2123F', '#E3A91B', '#E3A91B', '#2EC4F2', '#E3A91B', '#C2123F', '#0F0D14', '#C2123F'][i];
  return (
    <svg viewBox="-100 -100 200 200" width="100%" height="100%" aria-hidden="true">
      {i === 0 && <g><circle cx="-30" cy="30" r="38" fill={c} /><circle cx="30" cy="30" r="38" fill={c} /><path d="M-30 -6Q0-80 20-90M30-6Q24-70 20-90" stroke="#2e7d32" strokeWidth="9" fill="none" /></g>}
      {i === 1 && <g fill={c}><path d="M-72 60L-72 -10A72 72 0 0 1 72 -10L72 60Z" /><circle cx="0" cy="78" r="16" /></g>}
      {i === 2 && <polygon fill={c} points={Array.from({ length: 10 }, (_, k) => { const r = k % 2 ? 36 : 92, a = (k * Math.PI) / 5 - Math.PI / 2; return `${Math.cos(a) * r},${Math.sin(a) * r}`; }).join(' ')} />}
      {i === 3 && <polygon fill={c} stroke="#fff" strokeWidth="6" points="0,-90 70,-10 0,90 -70,-10" />}
      {i === 4 && <polygon fill={c} points="-80,60 -80,-30 -40,10 0,-60 40,10 80,-30 80,60" />}
      {i === 5 && <path fill={c} d="M0 80C-120-10-50-90 0-30C50-90 120-10 0 80Z" />}
      {i === 6 && <g><rect x="-90" y="-34" width="180" height="68" fill={c} /><text x="0" y="16" textAnchor="middle" fontSize="52" fontWeight="900" fill="#F4EBDD" fontFamily="sans-serif">BAR</text></g>}
      {i === 7 && <text x="0" y="62" textAnchor="middle" fontSize="190" fontWeight="900" fill={c} fontFamily="Georgia,serif">7</text>}
    </svg>
  );
}

const CELL = typeof window !== 'undefined' && window.innerWidth <= 860 ? 76 : 92;
const initStrip = () => [randInt(8), randInt(8), randInt(8)];

/** One slot machine. main = the 3D machine on the floor (reels turn in 3D). Otherwise a wall machine with its own paytable and DOM reels. */
function SlotUI({ theme, main, at }: { theme: Theme; main?: boolean; at: [number, number, number] }) {
  const chips = useHouse((s) => s.chips), adjust = useHouse((s) => s.adjust);
  const [bet, setBet] = useState(10), [busy, setBusy] = useState(false), [msg, setMsg] = useState('Press spin, or press the space bar.'), [help, setHelp] = useState(false);
  const [strips, setStrips] = useState<number[][]>([initStrip(), initStrip(), initStrip()]), [tick, setTick] = useState(0);
  const refs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const pending = useRef<SpinResult | null>(null), betRef = useRef(bet); betRef.current = bet;

  const finish = useCallback((res: SpinResult, b: number) => {
    if (res.win > 0) { adjust(res.win); audio[res.mult >= 20 ? 'jackpot' : 'chip'](); if (res.mult >= 10) { live.flash = 1; live.shake = 0.6; fx.burst(at[0], at[1], at[2], Math.min(220, 40 + res.mult * 4)); } }
    setMsg(res.win > 0 ? `You won ${fmt(res.win)} chips (${res.mult}x your bet).` : 'No win. Spin again.'); setBusy(false); void b;
  }, [adjust, at]);

  const spinNow = useCallback(() => {
    if (busy) return; const b = betRef.current, bal = useHouse.getState().chips;
    if (bal < b) { setMsg('Not enough chips for that bet. Lower the bet or visit the cashier.'); return; }
    adjust(-b); setBusy(true); setMsg('Spinning…');
    const res = slotSpin(theme, b);
    if (main) { fx.slotSpinTo(res.stops); const iv = setInterval(() => { if (!live.slot.spinning) { clearInterval(iv); finish(res, b); } }, 100); return; }
    audio.card(); pending.current = res;
    setStrips((old) => res.stops.map((stop, i) => [...old[i], ...Array.from({ length: 16 + i * 7 }, () => randInt(8)), randInt(8), stop, randInt(8)]));
    setTick((t) => t + 1);
  }, [busy, adjust, theme, main, finish]);

  useEffect(() => { // DOM reels
    if (main || !tick || !pending.current) return; const res = pending.current;
    refs.forEach((r, i) => {
      const el = r.current; if (!el) return; const len = strips[i].length;
      gsap.fromTo(el, { y: 0 }, { y: -(len - 3) * CELL, duration: 1.3 + i * 0.55, ease: 'power3.out',
        onUpdate: () => { const k = Math.floor(-(gsap.getProperty(el, 'y') as number) / CELL); if (k !== (el as unknown as { _k?: number })._k) { (el as unknown as { _k?: number })._k = k; audio.reel(); } },
        onComplete: () => { audio.chip(); if (i === 2) { pending.current = null; setStrips((cur) => cur.map((s) => s.slice(-3))); gsap.set(refs.map((q) => q.current), { y: 0 }); finish(res, betRef.current); } } });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); spinNow(); } };
    const lever = () => spinNow();
    window.addEventListener('keydown', key); window.addEventListener('house:spin', lever);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('house:spin', lever); };
  }, [spinNow]);

  return (
    <div className={`gpanel ${main ? 'g-bottom' : 'g-machine'}`} style={{ ['--accent' as string]: theme.color }}>
      <div className="g-head"><h3>{main ? 'Slots' : theme.name}</h3><span className="g-rtp">Pays back {(theme.rtp * 100).toFixed(1)}% · wins {(theme.hit * 100).toFixed(0)}% of spins</span></div>
      {!main && (
        <div className="reels" aria-label="Reels">
          {strips.map((s, i) => (
            <div className="reel" key={i}><div className="strip" ref={refs[i]}>{s.map((v, k) => <div className="cell" key={k}><Sym i={v} /></div>)}</div></div>
          ))}
          <div className="payline" aria-hidden="true" />
        </div>
      )}
      <p className="g-msg" aria-live="polite">{msg}</p>
      <div className="g-row">
        {[10, 25, 50, 100].map((b) => <button key={b} className={`gchip ${bet === b ? 'on' : ''}`} disabled={busy} onClick={() => setBet(b)} aria-pressed={bet === b}>{b}</button>)}
        <button className="btn rose big" disabled={busy} onClick={spinNow} data-cursor="SPIN">{busy ? 'Spinning…' : `Spin · ${bet}`}</button>
        <button className="btn ghost" onClick={() => setHelp(!help)}>{help ? 'Hide paytable' : 'Paytable'}</button>
      </div>
      {help && (
        <table className="paytable"><tbody>
          {SYMBOLS.map((n, i) => <tr key={n}><td className="pt-sym"><Sym i={i} /></td><td>three {n}s</td><td>{theme.pays[i]}x</td></tr>)}
          <tr><td /><td>two cherries</td><td>{theme.c2}x</td></tr><tr><td /><td>one cherry</td><td>{theme.c1}x</td></tr>
        </tbody></table>
      )}
    </div>
  );
}

const CH = [5, 10, 25, 100];
type Cell = { kind: BetKind; n?: number; label: string; cls?: string };
const OUTSIDE: Cell[] = [{ kind: 'dozen1', label: '1st 12' }, { kind: 'dozen2', label: '2nd 12' }, { kind: 'dozen3', label: '3rd 12' }, { kind: 'low', label: '1-18' }, { kind: 'even', label: 'Even' }, { kind: 'red', label: 'Red', cls: 'red' }, { kind: 'black', label: 'Black', cls: 'black' }, { kind: 'odd', label: 'Odd' }, { kind: 'high', label: '19-36' }];

function RouletteUI() {
  const chips = useHouse((s) => s.chips), adjust = useHouse((s) => s.adjust);
  const [cv, setCv] = useState(10), [bets, setBets] = useState<Bet[]>([]), [busy, setBusy] = useState(false), [msg, setMsg] = useState('Place your bets, then spin.'), [hist, setHist] = useState<number[]>([]);
  const last = useRef<Bet[]>([]);
  const stakeOf = (k: BetKind, n?: number) => bets.filter((b) => b.kind === k && b.n === n).reduce((a, b) => a + b.stake, 0);
  const total = bets.reduce((a, b) => a + b.stake, 0);
  const add = (kind: BetKind, n?: number) => { if (busy) return; audio.chip(); setBets((bs) => { const i = bs.findIndex((b) => b.kind === kind && b.n === n); if (i >= 0) { const c = bs.slice(); c[i] = { ...c[i], stake: c[i].stake + cv }; return c; } return [...bs, { kind, n, stake: cv }]; }); };
  const go = () => {
    if (busy || !total) return; if (total > chips) { setMsg('Those bets are more than your chips.'); return; }
    adjust(-total); setBusy(true); setMsg('No more bets…'); last.current = bets;
    const num = rouletteSpin(), k = ORDER.indexOf(num); fx.spinToPocket(k);
    const iv = setInterval(() => {
      if (live.roul.spinning) return; clearInterval(iv);
      const r = settle(bets, num); if (r.returned > 0) { adjust(r.returned); if (r.net > 0) { audio.jackpot(); fx.burst(-1.7, 1.3, -20, Math.min(200, 40 + r.net)); live.flash = 1; } }
      setHist((h) => [num, ...h].slice(0, 10)); setBets([]); setBusy(false);
      setMsg(`${num} ${num === 0 ? 'green' : RED.has(num) ? 'red' : 'black'}. ${r.net > 0 ? `You won ${fmt(r.returned)} chips (profit ${fmt(r.net)}).` : r.returned > 0 ? `You got ${fmt(r.returned)} back.` : 'No win this time.'}`);
    }, 120);
  };
  return (
    <div className="gpanel g-roulette">
      <div className="g-head"><h3>Roulette</h3><span className="g-rtp">European, one zero · straight up pays 35 to 1</span></div>
      <div className="hist" aria-label="Recent numbers">{hist.map((n, i) => <span key={i} className={n === 0 ? 'green' : RED.has(n) ? 'red' : 'black'}>{n}</span>)}</div>
      <div className="rboard">
        <button className="rc green" onClick={() => add('straight', 0)}>0{stakeOf('straight', 0) > 0 && <i>{stakeOf('straight', 0)}</i>}</button>
        <div className="rnums">{[3, 2, 1].flatMap((r) => Array.from({ length: 12 }, (_, c) => c * 3 + r)).map((n) => <button key={n} className={`rc ${RED.has(n) ? 'red' : 'black'}`} onClick={() => add('straight', n)}>{n}{stakeOf('straight', n) > 0 && <i>{stakeOf('straight', n)}</i>}</button>)}</div>
      </div>
      <div className="rout">{OUTSIDE.map((c) => <button key={c.kind} className={`rc wide ${c.cls ?? ''}`} onClick={() => add(c.kind)}>{c.label}{stakeOf(c.kind) > 0 && <i>{stakeOf(c.kind)}</i>}</button>)}</div>
      <p className="g-msg" aria-live="polite">{msg}</p>
      <div className="g-row">
        {CH.map((c) => <button key={c} className={`gchip ${cv === c ? 'on' : ''}`} onClick={() => setCv(c)} aria-pressed={cv === c}>{c}</button>)}
        <button className="btn rose big" disabled={busy || !total} onClick={go} data-cursor="SPIN">{busy ? 'Spinning…' : `Spin · ${fmt(total)}`}</button>
        <button className="btn ghost" disabled={busy} onClick={() => setBets([])}>Clear</button>
        <button className="btn ghost" disabled={busy || !last.current.length} onClick={() => setBets(last.current)}>Repeat</button>
      </div>
    </div>
  );
}

const BJ_NAME: Record<string, string> = { blackjack: 'Blackjack! Pays 3 to 2.', win: 'You win.', push: 'Push. Your bet comes back.', lose: 'Dealer wins.', bust: 'Bust. Dealer wins.' };
function BlackjackUI() {
  const chips = useHouse((s) => s.chips), adjust = useHouse((s) => s.adjust);
  const table = useRef<Table | null>(null); if (!table.current) table.current = new Table();
  const [bet, setBet] = useState(25), [round, setRound] = useState<Round | null>(null), [msg, setMsg] = useState('Choose a bet and deal.'), [wait, setWait] = useState(false);
  useEffect(() => { resetBj(); return () => resetBj(); }, []);
  const settleUp = (r: Round) => {
    syncBj(r.player, r.dealer, true); setWait(true);
    setTimeout(() => {
      const ret = r.returned ?? 0; if (ret > 0) adjust(ret);
      if (r.outcome === 'blackjack' || (r.outcome === 'win' && r.bet >= 100)) { audio.jackpot(); live.flash = 1; fx.burst(-1.3, 1.4, -52, 120); } else if (r.outcome === 'win') audio.chip();
      setMsg(`${BJ_NAME[r.outcome as string]} ${ret > r.bet ? `Won ${fmt(ret - r.bet)} chips.` : ''}`); setWait(false);
    }, 900 + (r.dealer.length - 2) * 500);
  };
  const deal = () => {
    if (round && round.phase === 'player') return; if (chips < bet) { setMsg('Not enough chips for that bet.'); return; }
    resetBj(); adjust(-bet); const r = table.current!.start(bet); setRound({ ...r }); setMsg(' ');
    if (r.phase === 'done') { syncBj(r.player, r.dealer, true); setTimeout(() => settleUp(r), 1200); } else syncBj(r.player, r.dealer, false);
  };
  const act = (a: 'hit' | 'stand' | 'double') => {
    if (!round || round.phase !== 'player' || wait) return; const t = table.current!;
    if (a === 'double' && chips < round.bet) { setMsg('Not enough chips to double.'); return; }
    if (a === 'double') adjust(-round.bet);
    const r = a === 'hit' ? t.hit(round) : a === 'stand' ? t.stand(round) : t.double(round); setRound({ ...r });
    if (r.phase === 'done') settleUp(r); else syncBj(r.player, r.dealer, false);
  };
  const live_ = round?.phase === 'player', pv = round ? handValue(round.player) : null, dv = round ? (round.phase === 'done' ? handValue(round.dealer).total : round.dealer[0] ? handValue([round.dealer[0]]).total : 0) : 0;
  return (
    <div className="gpanel g-bottom">
      <div className="g-head"><h3>Blackjack</h3><span className="g-rtp">6 decks · dealer stands on 17 · blackjack pays 3 to 2</span></div>
      {round && <p className="g-total">You: <b>{pv!.total}{pv!.soft && pv!.total < 21 ? ' (soft)' : ''}</b> &nbsp; Dealer: <b>{round.phase === 'done' ? dv : `${dv} + ?`}</b></p>}
      <p className="g-msg" aria-live="polite">{msg}</p>
      <div className="g-row">
        {!live_ && [10, 25, 50, 100].map((b) => <button key={b} className={`gchip ${bet === b ? 'on' : ''}`} onClick={() => setBet(b)} aria-pressed={bet === b}>{b}</button>)}
        {!live_ && <button className="btn rose big" disabled={wait} onClick={deal} data-cursor="DEAL">{round ? 'Deal again' : 'Deal me in'} · {bet}</button>}
        {live_ && <><button className="btn amber big" onClick={() => act('hit')} data-cursor="HIT">Hit</button><button className="btn ghost big" onClick={() => act('stand')} data-cursor="STAND">Stand</button>{round!.player.length === 2 && <button className="btn ghost big" onClick={() => act('double')} data-cursor="DOUBLE">Double</button>}</>}
      </div>
    </div>
  );
}
void isBlackjack;

function CashierUI() {
  const chips = useHouse((s) => s.chips), adjust = useHouse((s) => s.adjust);
  return (
    <div className="gpanel g-bottom">
      <div className="g-head"><h3>Cashier</h3><span className="g-rtp">Play money only</span></div>
      <p className="g-msg">Balance: <b>{fmt(chips)}</b> chips. These chips have no cash value and can never be withdrawn.</p>
      <div className="g-row">
        <button className="btn amber big" disabled={chips >= 200} onClick={() => adjust(500)} data-cursor="CLAIM">{chips >= 200 ? 'Free chips when you are under 200' : 'Claim 500 free chips'}</button>
        <button className="btn ghost" disabled title="Test-mode payments are not connected yet">Buy chips (Razorpay test mode, coming soon)</button>
      </div>
    </div>
  );
}

export function PlayUI() {
  const seat = useHouse((s) => s.seat);
  let body: React.ReactNode = null;
  if (seat < 0) body = null;
  else if (seat === 0) body = <RouletteUI />;
  else if (seat === 1) body = <SlotUI key="main" theme={THEMES[0]} main at={[-2.6, 2.0, -35]} />;
  else if (seat === 2) body = <BlackjackUI />;
  else if (seat === 3) body = <CashierUI />;
  else if (seat >= 100) { const m = MACHINES[seat - 100]; body = <SlotUI key={seat} theme={THEMES[m.theme]} at={[m.x + m.dir * 1.2, 1.8, m.z]} />; }
  return <div className="play"><AnimatePresence mode="wait">{seat >= 0 && <motion.div key={seat} className="play-slot" initial={{ opacity: 0, y: 36, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.97 }} transition={{ type: 'spring', stiffness: 170, damping: 22 }}>{body}</motion.div>}</AnimatePresence></div>;
}
void ({} as Card);
