/** Procedural Web Audio. No files. Muted until the visitor chooses. */
let ctx: AudioContext | null = null, master: GainNode, amb: GainNode, lp: BiquadFilterNode;
let enabled = false, last = 0, noiseBuf: AudioBuffer | null = null;

function noise(): AudioBufferSourceNode {
  const s = ctx!.createBufferSource(); s.buffer = noiseBuf!; return s;
}
function env(g: GainNode, t: number, a: number, d: number, peak: number) {
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function burst(freq: number, q: number, dur: number, vol: number, delay = 0, type: BiquadFilterType = 'bandpass') {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime + delay, s = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f); f.connect(g); g.connect(master);
  env(g, t, 0.002, dur, vol); s.start(t, Math.random() * 1.5, dur + 0.05);
}
function tone(freq: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0, fm = 0) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq; o.connect(g); g.connect(master); env(g, t, 0.004, dur, vol);
  if (fm) { const m = ctx.createOscillator(), mg = ctx.createGain(); m.frequency.value = freq * 3.5; mg.gain.value = fm; m.connect(mg); mg.connect(o.frequency); m.start(t); m.stop(t + dur + 0.05); }
  o.start(t); o.stop(t + dur + 0.05);
}
const gate = (ms: number) => { const n = performance.now(); if (n - last < ms) return false; last = n; return true; };

export const audio = {
  init(on: boolean) {
    if (ctx) { this.set(on); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = on ? 0.35 : 0; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5; } // brown noise
    amb = ctx.createGain(); amb.gain.value = 0.18; lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
    const s = noise(); s.loop = true; s.connect(lp); lp.connect(amb); amb.connect(master); s.start();
    const h = ctx.createOscillator(), hg = ctx.createGain(); h.frequency.value = 100; hg.gain.value = 0.02; h.connect(hg); hg.connect(master); h.start();
    enabled = on;
  },
  set(on: boolean) { enabled = on; if (ctx) { ctx.resume(); master.gain.setTargetAtTime(on ? 0.35 : 0, ctx.currentTime, 0.1); } },
  /** 0..4 station index: darker room tone in the lobby, brighter at the cashier */
  station(k: number) { if (ctx) lp.frequency.setTargetAtTime(300 + k * 110, ctx.currentTime, 0.6); },
  chip() { burst(3500, 4, 0.025, 0.5); burst(3000, 4, 0.03, 0.4, 0.045); },
  card() { burst(5000, 0.7, 0.06, 0.35, 0, 'highpass'); },
  tick() { if (gate(35)) tone(2000 * (1 + (Math.random() - 0.5) * 0.08), 0.01, 0.25, 'sine'); },
  reel() { if (gate(45)) tone(1200, 0.012, 0.18, 'square'); },
  hover() { if (gate(80)) tone(900, 0.03, 0.06, 'sine'); },
  jackpot() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.5, 0.18, 'sine', i * 0.07, 40));
    burst(7000, 1.2, 0.6, 0.25, 0.55, 'highpass');
  },
  dice() { for (let i = 0; i < 7; i++) burst(1800 - i * 120, 3, 0.05, 0.4, i * 0.11 + Math.random() * 0.03); },
};
