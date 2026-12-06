'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { STAGE } from '@/content/stage';
import { fx, live } from '@/lib/live';
import { io, sm } from '@/lib/mathx';
import { scrollToTrack } from '@/lib/scroll';
import { HAND } from '@/lib/hand';
import { MACHINES } from '@/lib/world';
import { THEMES } from '@/lib/games/slots';

gsap.registerPlugin(SplitText);
type St = { o: number; x?: number; y?: number };
type Calc = () => St;
/** 1 while the camera is parked at a table (scroll only walks you between tables; the games are played, not scrolled). */
const here = (track: number) => live.app === 'play' ? 0 : live.mode === 'explore' ? (live.seat === (track - 2) / 2 && live.seat >= 0 ? 1 : 0) : (live.track === track && live.trackP > 0.1 && live.trackP < 0.9 ? 1 : 0);
const at = (track: number) => (live.track === track ? live.trackP : -1);
const PROMPT = ['the roulette table', 'the slot machine', 'the blackjack table', 'the cashier'];
const total = (n: number) => HAND.slice(0, n).reduce((a, c) => a + c[2], 0);

export function Overlays({ onOpen }: { onOpen: (id: string) => void }) {
  const reg = useRef<{ el: HTMLElement; calc: Calc; cur: number; tl?: gsap.core.Timeline; on: boolean }[]>([]);
  const add = (calc: Calc) => (el: HTMLElement | null) => { if (el && !reg.current.find((r) => r.el === el)) reg.current.push({ el, calc, cur: 0, on: false }); };
  const r = useRef<Record<string, HTMLElement | null>>({});
  const ref = (k: string) => (el: HTMLElement | null) => { r.current[k] = el; };

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    reg.current.forEach((x) => {
      const targets = x.el.querySelectorAll<HTMLElement>('[data-rv]'); if (reduced || !targets.length) return;
      const tl = gsap.timeline({ paused: true });
      targets.forEach((t) => { const sp = SplitText.create(t, { type: 'chars,words', aria: 'auto' }); tl.from(sp.chars, { yPercent: 110, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.018 }, 0); });
      x.tl = tl;
    });
    const tick = (_t: number, dtMs: number) => {
      const k = 1 - Math.exp(-(dtMs / 1000) * 10);
      for (const x of reg.current) {
        const { o, y = 0 } = x.calc(); x.cur += (o - x.cur) * k; const c = x.cur, el = x.el;
        el.style.opacity = String(c); el.style.visibility = c < 0.01 ? 'hidden' : 'visible'; el.style.pointerEvents = c > 0.6 ? 'auto' : 'none';
        el.style.transform = `translate3d(0,${(1 - c) * 24 + y}px,0)`;
        if (x.tl) { if (o > 0.5 && !x.on) { x.on = true; x.tl.play(); } else if (o < 0.1 && x.on) { x.on = false; x.tl.reverse(); } }
      }
      const R = live.roul, S = live.slot, B = live.bj, g = r.current;
      const set = (id: string, text: string) => { const e = g[id]; if (e && e.textContent !== text) e.textContent = text; };
      const show = (id: string, on: boolean) => { const e = g[id]; if (e) e.style.display = on ? '' : 'none'; };
      set('spin', R.spinning ? 'Spinning…' : R.shown < 0 ? 'Spin the wheel' : 'Spin again'); (g.spin as HTMLButtonElement | null)?.toggleAttribute('disabled', R.spinning || R.fan);
      set('fan', R.fan ? 'Back to the wheel' : 'See all four hands'); (g.fan as HTMLButtonElement | null)?.toggleAttribute('disabled', R.spinning);
      show('picks', !R.fan);
      set('jack', S.spinning ? 'Spinning…' : S.jackpot ? `${S.big ? 'JACKPOT  ' : ''}${STAGE.skills.map((s, i) => s.reel[S.idx[i]]).join('  /  ')}` : 'Drag the lever, or press the button');
      set('pull', S.spinning ? 'Spinning…' : S.spins === 0 ? 'Pull the lever' : 'Pull again'); (g.pull as HTMLButtonElement | null)?.toggleAttribute('disabled', S.spinning);
      show('deal', B.n === 0); show('hit', B.n >= 2 && B.n < 4); show('stand', B.n >= 2 && B.n < 4 && !B.stood); show('again', B.n === 4);
      set('bjmsg', B.n === 0 ? 'Take a seat. The cards are on the house.' : B.n === 4 ? `Blackjack. ${total(4)}.` : B.stood ? `Dealer shows 18. You have ${total(B.n)}. Hit to beat the house.` : `Your hand: ${total(B.n)}`);
      if (g.badge) { const on = B.n === 4 && B.fired && here(6) ? 1 : 0; g.badge.style.transform = `scale(${on})`; g.badge.style.opacity = String(on); }
      const hb = g.help; if (hb) { const on = live.app === 'play' && live.mode === 'explore' && live.seat < 0; hb.style.opacity = on ? '1' : '0'; }
      const pr = g.prompt; if (pr) { const on = live.mode === 'explore' && live.seat < 0 && live.prompt >= 0; pr.style.opacity = on ? '1' : '0'; pr.style.pointerEvents = on ? 'auto' : 'none'; if (on) { const t = live.prompt >= 100 ? `E   Play ${THEMES[MACHINES[live.prompt - 100].theme].name}` : `E   Sit at ${PROMPT[live.prompt]}`; if (pr.textContent !== t) pr.textContent = t; } }
      const sb = g.stand; if (sb) { const on = live.mode === 'explore' && live.seat >= 0; sb.style.opacity = on ? '1' : '0'; sb.style.pointerEvents = on ? 'auto' : 'none'; }
      const bu = g.bubble; if (bu) { const b = live.bubble, on = b.on && live.seat < 0 && live.mode === 'explore' || (b.on && live.mode === 'tour'); bu.style.opacity = on ? '1' : '0'; if (on) { bu.style.transform = `translate3d(${b.sx}px,${b.sy}px,0) translate(-50%,-100%)`; if (bu.textContent !== b.text) bu.textContent = b.text; } }
      set('dice', live.dice.rolled ? `You rolled ${live.dice.total}. The House always hires you.` : 'Tap a die or press roll.');
      const rail = document.getElementById('rail'); if (rail) rail.dataset.k = String(Math.min(4, Math.floor(live.track / 2)));
    };
    gsap.ticker.add(tick); return () => gsap.ticker.remove(tick);
  }, []);

  const proj = STAGE.projects, next = (t: number) => <button className="btn ghost" data-cursor="NEXT" onClick={() => { if (live.mode === 'explore') fx.sit((t - 2) / 2); else scrollToTrack(t, 0.3); }}>Next table</button>;
  return (
    <div className="overlays">
      <div className="panel p-lobby" ref={add(() => { if (live.app === 'play') return { o: 0 }; const p = at(0); return { o: p < 0 ? 0 : io(p, 0.03, 0.2, 0.62, 0.85) }; })}>
        <h1 className="sr-only">{STAGE.name}</h1>
        <p className="kicker" data-rv>{STAGE.role}</p>
        <p className="lede" data-rv>{STAGE.tagline}</p>
        <div className="row"><button className="btn rose" data-cursor="DEAL" onClick={() => scrollToTrack(2, 0.3)}>Take a seat</button><span className="mono-note">Tip: click the sign, the ace, or anything that glows.</span></div>
      </div>
      <div className="hint" ref={add(() => { if (live.app === 'play') return { o: 0 }; const p = at(0); return { o: p < 0 ? 0 : (1 - sm(0.02, 0.12, p)) }; })}>Scroll to walk in</div>

      <div className="helpbar" ref={ref('help')} style={{ opacity: 0 }}>Move the mouse to look &nbsp;·&nbsp; Click the floor or use W A S D to walk &nbsp;·&nbsp; Click any machine, or press E, to play</div>
      <button className="prompt" ref={ref('prompt')} onClick={() => fx.sit(live.prompt)} style={{ opacity: 0 }}>E   Sit down</button>
      <button className="standbtn btn ghost" ref={ref('stand')} onClick={() => fx.stand()} style={{ opacity: 0 }}>Stand up (Esc)</button>
      <div className="bubble" ref={ref('bubble')} style={{ opacity: 0 }} />
      {/* THE FLOOR: roulette */}
      <div className="panel p-title" ref={add(() => ({ o: here(2) }))}>
        <h2 data-rv>The Floor</h2><p className="sub">Spin the wheel. Wherever the ball lands is one of my projects.</p>
      </div>
      {proj.map((p, i) => (
        <article key={p.id} className="panel p-right" ref={add(() => ({ o: here(2) && live.roul.shown === i && !live.roul.spinning && !live.roul.fan ? 1 : 0 }))}>
          <p className="kicker" data-rv>{p.suit}&nbsp; {p.tag}</p>
          <h3 data-rv>{p.title}</h3>
          <p className="lede sm" data-rv>{p.line}</p>
          <ul className="tags">{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
          <button className="btn amber" data-cursor="OPEN" onClick={() => onOpen(p.id)}>Open the hand</button>
        </article>
      ))}
      <div className="dock" ref={add(() => ({ o: here(2) }))}>
        <button className="btn rose big" ref={ref('spin')} data-cursor="SPIN" onClick={() => fx.spinWheel()}>Spin the wheel</button>
        <span ref={ref('picks')} className="picks">{proj.map((p, i) => <button key={p.id} className="btn ghost" data-cursor="BET" onClick={() => fx.spinWheel(i)} aria-label={`Bet on ${p.title}`}>{p.suit} {p.title}</button>)}</span>
        <button className="btn ghost" ref={ref('fan')} data-cursor="SHOW" onClick={() => { if (!live.roul.spinning) live.roul.fan = !live.roul.fan; }}>See all four hands</button>
        {next(4)}
      </div>

      {/* BACK ROOM: slots */}
      <div className="panel p-title" ref={add(() => ({ o: here(4) }))}>
        <h2 data-rv>Back Room</h2><p className="sub">Drag the lever down, click it, or press the button. Three reels, three skill groups.</p>
      </div>
      <div className="panel p-right wide" ref={add(() => ({ o: here(4) }))}>
        <p className="kicker">Last spin</p>
        <p className="jackpot" ref={ref('jack')}>Drag the lever, or press the button</p>
        <div className="ledger">
          {STAGE.skills.map((g) => (<section key={g.group}><h3>{g.group}</h3><p>{g.blurb}</p><ul className="tags">{Array.from(new Set(g.reel)).map((s) => <li key={s}>{s}</li>)}</ul></section>))}
        </div>
      </div>
      <div className="dock" ref={add(() => ({ o: here(4) }))}>
        <button className="btn rose big" ref={ref('pull')} data-cursor="PULL" onClick={() => fx.pullLever()}>Pull the lever</button>
        {next(6)}
      </div>

      {/* VIP LOUNGE: blackjack */}
      <div className="panel p-title" ref={add(() => ({ o: here(6) }))}>
        <h2 data-rv>{STAGE.lounge.title}</h2><p className="sub">Deal in, then hit. The ace is on its way.</p>
      </div>
      <div className="captions">
        {STAGE.lounge.statements.map((s, i) => <p key={s} className="cap" ref={add(() => ({ o: here(6) && live.bj.n >= i + 2 ? 1 : 0 }))}>{s}</p>)}
        <p className="bjmsg" ref={(el) => { ref('bjmsg')(el); add(() => ({ o: here(6) }))(el); }}>Take a seat. The cards are on the house.</p>
      </div>
      <div className="badge21" ref={ref('badge')} aria-hidden="true">21</div>
      <div className="dock" ref={add(() => ({ o: here(6) }))}>
        <button className="btn rose big" ref={ref('deal')} data-cursor="DEAL" onClick={() => fx.bjDeal()}>Deal me in</button>
        <button className="btn amber big" ref={ref('hit')} data-cursor="HIT" onClick={() => fx.bjHit()} style={{ display: 'none' }}>Hit me</button>
        <button className="btn ghost" ref={ref('stand')} data-cursor="STAND" onClick={() => fx.bjStand()} style={{ display: 'none' }}>Stand</button>
        <button className="btn ghost" ref={ref('again')} data-cursor="AGAIN" onClick={() => fx.bjReset()} style={{ display: 'none' }}>Play again</button>
        {next(8)}
      </div>

      {/* CASHIER */}
      <div className="panel p-right" ref={add(() => ({ o: here(8) }))}>
        <h2 data-rv>Cashier</h2>
        <p className="lede sm">Every table leads here. Tap the chip stacks, roll the dice, or just reach me.</p>
        <div className="row">
          {STAGE.email && <a className="btn rose" data-cursor="HIRE" href={`mailto:${STAGE.email}`}>All in. Hire me.</a>}
          {STAGE.resume && <a className="btn amber" data-cursor="CASH" href={STAGE.resume}>Cash out</a>}
          <a className="btn ghost" data-cursor="CODE" href={STAGE.github} target="_blank" rel="noreferrer">GitHub</a>
          <button className="btn ghost" data-cursor="ROLL" onClick={() => fx.roll()}>Roll for it</button>
        </div>
        <p className="mono-note" ref={ref('dice')}>Tap a die or press roll.</p>
        <p className="foot">The House always hires you.</p>
        <button className="btn ghost" data-cursor="TOP" onClick={() => scrollToTrack(0, 0)}>Back to the lobby</button>
      </div>
    </div>
  );
}
