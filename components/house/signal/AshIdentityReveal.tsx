'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * ASH → AGENTSH. The signature identity moment.
 *
 * The wordmark is laid out in its final form (A · GENT · SH) from the first frame, so nothing
 * reflows. GENT starts clipped to zero width and A / SH start pushed together over the gap,
 * which reads as "ASH". The timeline then parts them and reveals GENT through the opening,
 * and finally flies the wordmark into the header brand while the overlay fades to the hero.
 *
 * Plays once per browser session. Esc or the skip button finish it instantly. A failsafe
 * always finishes it, so it can never block the page.
 */
export const INTRO_KEY = 'agentsh-intro-seen';
const FAILSAFE_MS = 6000;

export function introSeen() {
  try { return sessionStorage.getItem(INTRO_KEY) === '1'; } catch { return false; }
}

export function AshIdentityReveal({ onHandoff, onDone }: { onHandoff: () => void; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null), word = useRef<HTMLSpanElement>(null);
  const a = useRef<HTMLSpanElement>(null), gent = useRef<HTMLSpanElement>(null), sh = useRef<HTMLSpanElement>(null), skip = useRef<HTMLButtonElement>(null);
  const finished = useRef(false), handed = useRef(false), tl = useRef<gsap.core.Timeline | null>(null);

  // Hide the "ASH" gap state before the first paint.
  useLayoutEffect(() => { if (gent.current) gent.current.style.clipPath = 'inset(0 50% 0 50%)'; }, []);

  useEffect(() => {
    const el = root.current, w = word.current, A = a.current, G = gent.current, S = sh.current;
    if (!el || !w || !A || !G || !S) return;
    const handoff = () => { if (!handed.current) { handed.current = true; onHandoff(); } };
    const finish = () => {
      if (finished.current) return; finished.current = true; handoff();
      try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* private mode: it simply plays again */ }
      onDone();
    };
    const fadeOut = () => { handoff(); gsap.to(el, { autoAlpha: 0, duration: 0.25, ease: 'power1.out', onComplete: finish }); };
    const failsafe = setTimeout(fadeOut, FAILSAFE_MS);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { tl.current?.kill(); fadeOut(); } };
    addEventListener('keydown', key);
    skip.current?.addEventListener('click', () => { tl.current?.kill(); fadeOut(); });

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      if (reduced) { // Final wordmark, briefly, then straight to the page.
        gsap.set(G, { clipPath: 'inset(0 0% 0 0%)' }); gsap.set(w, { autoAlpha: 1 });
        tl.current = gsap.timeline({ delay: 0.7, onComplete: fadeOut }); return;
      }
      const gap = G.getBoundingClientRect().width;
      const letters = G.querySelectorAll('span');
      gsap.set(A, { x: gap / 2 }); gsap.set(S, { x: -gap / 2 }); gsap.set(letters, { yPercent: 18, opacity: 0 });
      gsap.set(w, { autoAlpha: 0, y: 14 });
      const t = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
      t.to(w, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 0)                          // 0.0–0.4  ASH appears
        .to(A, { x: 0, duration: 0.7 }, 0.4).to(S, { x: 0, duration: 0.7 }, 0.4)                     // 0.4–1.1  A and SH part
        .to(G, { clipPath: 'inset(0 0% 0 0%)', duration: 0.8, ease: 'expo.out' }, 0.9)                // 0.9–1.7  GENT opens up
        .to(letters, { yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'expo.out' }, 0.95)
        .add(() => { G.classList.add('on'); setTimeout(() => G.classList.remove('on'), 420); }, 1.75) // one short signal blink
        .to(w, { letterSpacing: '-0.045em', duration: 0.5, ease: 'power2.out' }, 1.7);                // 1.7–2.2  settles
      // 2.2–2.9: the wordmark flies into the header brand while the page comes up behind it.
      t.add(() => {
        handoff();
        const target = document.querySelector<HTMLElement>('[data-brand-word]'), from = w.getBoundingClientRect();
        if (target && from.width > 0) {
          const to = target.getBoundingClientRect();
          gsap.to(w, { x: to.left - from.left, y: to.top - from.top, scale: to.height / from.height, transformOrigin: '0 0', duration: 0.7, ease: 'power3.inOut' });
          // Land in the header's own colours, so the hand-off is seamless on light themes too.
          const tc = getComputedStyle(target), accent = target.querySelector('b');
          gsap.to([A, S], { color: tc.color, duration: 0.6, ease: 'power2.inOut' });
          if (accent) gsap.to(G, { color: getComputedStyle(accent).color, duration: 0.6, ease: 'power2.inOut' });
        }
        gsap.to(el, { backgroundColor: 'rgba(6,7,10,0)', duration: 0.7, ease: 'power2.inOut' });
        gsap.to(skip.current, { autoAlpha: 0, duration: 0.2 });
      }, 2.2).add(() => gsap.to(el, { autoAlpha: 0, duration: 0.15, onComplete: finish }), 2.85);
      tl.current = t;
    };
    // Measure only once the display font has loaded, so the gap matches the real glyphs.
    const fonts = document.fonts?.ready ?? Promise.resolve();
    Promise.race([fonts, new Promise((r) => setTimeout(r, 800))]).then(run);

    return () => { cancelled = true; clearTimeout(failsafe); removeEventListener('keydown', key); tl.current?.kill(); gsap.killTweensOf([el, w, A, G, S]); };
  }, [onHandoff, onDone]);

  return (
    <div className="ash" ref={root} role="presentation">
      <span className="ash-word" ref={word} aria-label="AGENTSH">
        <span ref={a} className="ash-a" aria-hidden="true">A</span>
        <span ref={gent} className="ash-gent gl" data-t="GENT" aria-hidden="true">{'GENT'.split('').map((c, i) => <span key={i}>{c}</span>)}</span>
        <span ref={sh} className="ash-sh" aria-hidden="true">SH</span>
      </span>
      <button ref={skip} className="ash-skip mono">Skip intro <kbd>esc</kbd></button>
    </div>
  );
}
