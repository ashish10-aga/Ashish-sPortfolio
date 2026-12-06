import { CanvasTexture, SRGBColorSpace, RepeatWrapping } from 'three';
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 16;
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; }
  return t;
}
const BODONI = '"Bodoni Moda Variable", "Bodoni MT", serif';
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
};
export function cardFace(rank: string, suit: string) {
  return canvasTex(512, 736, (c, w, h) => {
    c.clearRect(0, 0, w, h); rr(c, 4, 4, w - 8, h - 8, 36); c.fillStyle = '#F4EBDD'; c.fill();
    rr(c, 22, 22, w - 44, h - 44, 24); c.strokeStyle = 'rgba(200,162,74,.55)'; c.lineWidth = 3; c.stroke();
    const red = suit === '♦' || suit === '♥'; c.fillStyle = red ? '#B3123F' : '#0F0D14';
    c.font = `700 120px ${BODONI}`; c.textAlign = 'center'; c.fillText(rank, 92, 150);
    c.font = `600 80px ${BODONI}`; c.fillText(suit, 92, 232);
    c.save(); c.translate(w, h); c.rotate(Math.PI); c.font = `700 120px ${BODONI}`; c.fillText(rank, 92, 150); c.font = `600 80px ${BODONI}`; c.fillText(suit, 92, 232); c.restore();
    c.font = `600 ${rank === 'A' ? 330 : 190}px ${BODONI}`; c.fillText(suit, w / 2, h / 2 + (rank === 'A' ? 110 : 66));
  });
}
export function cardBack() {
  return canvasTex(512, 736, (c, w, h) => {
    c.clearRect(0, 0, w, h); rr(c, 4, 4, w - 8, h - 8, 36); c.fillStyle = '#1A0B14'; c.fill();
    rr(c, 28, 28, w - 56, h - 56, 22); c.strokeStyle = '#C8A24A'; c.lineWidth = 4; c.stroke();
    c.save(); rr(c, 40, 40, w - 80, h - 80, 16); c.clip(); c.strokeStyle = 'rgba(255,46,120,.55)'; c.lineWidth = 2;
    for (let i = -h; i < w + h; i += 36) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); }
    c.restore(); c.fillStyle = '#1A0B14'; c.fillRect(w / 2 - 70, h / 2 - 70, 140, 140);
    c.fillStyle = '#C8A24A'; c.font = `700 90px ${BODONI}`; c.textAlign = 'center'; c.fillText('H', w / 2, h / 2 + 30);
  });
}
export function carpet() {
  const t = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#3a1634'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(230,190,90,.55)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(w / 2, 8); c.lineTo(w - 8, h / 2); c.lineTo(w / 2, h - 8); c.lineTo(8, h / 2); c.closePath(); c.stroke();
    c.strokeStyle = 'rgba(255,90,170,.5)'; c.beginPath(); c.moveTo(w / 2, 52); c.lineTo(w - 52, h / 2); c.lineTo(w / 2, h - 52); c.lineTo(52, h / 2); c.closePath(); c.stroke();
    c.fillStyle = 'rgba(255,210,110,.7)'; c.fillRect(w / 2 - 4, h / 2 - 4, 8, 8);
  }, true);
  t.repeat.set(20, 40); return t;
}
export function feltTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#0B3B2E'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }, true);
}
export function reelTex(items: string[]) {
  const n = items.length, cw = 256, ch = 320;
  const icon = (c: CanvasRenderingContext2D, k: number, x: number, y: number) => {
    c.save(); c.translate(x, y);
    if (k === 0) { c.fillStyle = '#C2123F'; c.beginPath(); c.arc(-13, 8, 15, 0, 7); c.arc(13, 8, 15, 0, 7); c.fill(); c.strokeStyle = '#2e7d32'; c.lineWidth = 4; c.beginPath(); c.moveTo(-13, -6); c.quadraticCurveTo(0, -30, 8, -34); c.moveTo(13, -6); c.quadraticCurveTo(10, -26, 8, -34); c.stroke(); }
    else if (k === 1) { c.fillStyle = '#C2123F'; c.font = '900 64px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', 0, 0); }
    else if (k === 2) { c.fillStyle = '#0F0D14'; c.fillRect(-30, -13, 60, 26); c.fillStyle = '#F4EBDD'; c.font = '800 20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BAR', 0, 1); }
    else if (k === 3) { c.fillStyle = '#2EC4F2'; c.beginPath(); c.moveTo(0, -26); c.lineTo(24, -4); c.lineTo(0, 26); c.lineTo(-24, -4); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
    else if (k === 4) { c.fillStyle = '#E3A91B'; c.beginPath(); c.arc(0, -4, 20, Math.PI, 0); c.lineTo(24, 18); c.lineTo(-24, 18); c.closePath(); c.fill(); c.beginPath(); c.arc(0, 24, 6, 0, 7); c.fill(); }
    else { c.fillStyle = '#E3A91B'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 26, a = (i * Math.PI) / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); }
    c.restore();
  };
  return canvasTex(cw * n, ch, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#efe3cf'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    items.forEach((s, i) => {
      c.save(); c.translate(i * cw + cw / 2, h / 2); c.rotate(Math.PI / 2);
      icon(c, i % 6, -ch / 2 + 62, 0);
      let size = 80; c.font = `800 ${size}px "Bricolage Grotesque Variable", sans-serif`;
      while (c.measureText(s).width > ch - 150 && size > 22) { size -= 2; c.font = `800 ${size}px "Bricolage Grotesque Variable", sans-serif`; }
      c.fillStyle = i % 2 ? '#B3123F' : '#0F0D14'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(s, -ch / 2 + 120, 0); c.restore();
      c.fillStyle = 'rgba(15,13,20,.28)'; c.fillRect(i * cw, 0, 4, h);
    });
  });
}
export function projectCard(i: number, title: string, tag: string, suit: string) {
  return canvasTex(512, 736, (c, w, h) => {
    c.clearRect(0, 0, w, h); rr(c, 4, 4, w - 8, h - 8, 36); c.fillStyle = i % 2 ? '#F4EBDD' : '#1A0B14'; c.fill();
    const fg = i % 2 ? '#1A0B14' : '#F4EBDD', ac = i % 2 ? '#B3123F' : '#C8A24A';
    rr(c, 22, 22, w - 44, h - 44, 24); c.strokeStyle = ac; c.lineWidth = 3; c.stroke();
    c.fillStyle = ac; c.font = `600 150px ${BODONI}`; c.textAlign = 'left'; c.fillText(suit, 46, 190);
    c.fillStyle = fg; c.font = `700 62px ${BODONI}`;
    const words = title.split(' '); let line = '', y = 430; const lines: string[] = [];
    for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w - 100 && line) { lines.push(line); line = wd; } else line = t; }
    lines.push(line); lines.forEach((l, k) => c.fillText(l, 46, y + k * 70));
    c.fillStyle = ac; c.font = `500 30px "JetBrains Mono Variable", monospace`; c.fillText(tag, 46, h - 70);
  });
}
export function pips(n: number) {
  return canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#F4EBDD'; c.fillRect(0, 0, w, h);
    const P: Record<number, number[][]> = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.28, .28], [.5, .5], [.72, .72]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.28, .28], [.72, .28], [.5, .5], [.28, .72], [.72, .72]], 6: [[.28, .25], [.72, .25], [.28, .5], [.72, .5], [.28, .75], [.72, .75]] };
    P[n].forEach(([x, y]) => { c.beginPath(); c.arc(x * w, y * h, n === 1 ? 17 : 11, 0, 7); c.fillStyle = n === 1 ? '#B3123F' : '#0F0D14'; c.fill(); });
  });
}

/** Top-down roulette wheel face: numbered, coloured wedges with brass frets. Disc space: u->x, v->-z, wedge k centred at k*2PI/n. */
export function rouletteTop(order: number[], red: Set<number>, gold: number[], suits: string[]) {
  return canvasTex(2048, 2048, (c, w, h) => {
    const cx = w / 2, cy = h / 2, R = w / 2, n = order.length, half = Math.PI / n;
    c.clearRect(0, 0, w, h);
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#5a3520'); g.addColorStop(0.7, '#3a2012'); g.addColorStop(1, '#241108');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    for (let i = 0; i < 900; i++) { c.strokeStyle = `rgba(${Math.random() > .5 ? '255,220,170' : '0,0,0'},${Math.random() * 0.07})`; c.lineWidth = 1 + Math.random() * 2; const a = Math.random() * 6.28, r = R * (0.1 + Math.random() * 0.62); c.beginPath(); c.arc(cx, cy, r, a, a + 0.5 + Math.random()); c.stroke(); }
    order.forEach((num, k) => {
      c.save(); c.translate(cx, cy); c.rotate((-k * 2 * Math.PI) / n);
      const gi = gold.indexOf(k);
      c.beginPath(); c.arc(0, 0, R * 0.995, -half, half); c.arc(0, 0, R * 0.73, half, -half, true); c.closePath();
      const gr = c.createLinearGradient(R * 0.73, 0, R, 0);
      if (gi >= 0) { gr.addColorStop(0, '#f7dc8a'); gr.addColorStop(1, '#c8962e'); } else { const base = num === 0 ? '#0B7A44' : red.has(num) ? '#C2123F' : '#16111f'; gr.addColorStop(0, base); gr.addColorStop(1, base); }
      c.fillStyle = gr; c.fill(); c.strokeStyle = '#d9b45a'; c.lineWidth = 6; c.stroke();
      c.translate(R * 0.88, 0); c.rotate(Math.PI / 2); c.textAlign = 'center'; c.textBaseline = 'middle';
      if (gi >= 0) { c.fillStyle = '#2a0b18'; c.font = `800 150px ${BODONI}`; c.fillText(suits[gi], 0, 0); }
      else { c.fillStyle = '#F4EBDD'; c.font = '700 78px "Bricolage Grotesque Variable", sans-serif'; c.fillText(String(num), 0, 0); }
      c.restore();
    });
    for (const [r, wd, col] of [[0.995, 14, '#d9b45a'], [0.73, 10, '#d9b45a'], [0.66, 6, '#8a6a2a'], [0.5, 8, '#d9b45a'], [0.3, 6, '#8a6a2a']] as const) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.arc(cx, cy, R * r, 0, 7); c.stroke(); }
  });
}
export function rouletteLayout(red: Set<number>) {
  return canvasTex(2048, 1024, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const x0 = w * 0.1, cw = (w * 0.86) / 12, y0 = h * 0.08, ch = h * 0.26;
    c.strokeStyle = '#d9b45a'; c.lineWidth = 6; c.fillStyle = '#0B7A44'; c.fillRect(w * 0.015, y0, x0 - w * 0.015, ch * 3); c.strokeRect(w * 0.015, y0, x0 - w * 0.015, ch * 3);
    c.fillStyle = '#F4EBDD'; c.font = `800 150px ${BODONI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0', w * 0.015 + (x0 - w * 0.015) / 2, y0 + ch * 1.5);
    for (let col = 0; col < 12; col++) for (let row = 0; row < 3; row++) {
      const num = col * 3 + (3 - row), x = x0 + col * cw, y = y0 + row * ch;
      c.fillStyle = red.has(num) ? '#C2123F' : '#16111f'; c.fillRect(x, y, cw, ch); c.strokeRect(x, y, cw, ch);
      c.fillStyle = '#F4EBDD'; c.font = '700 100px "Bricolage Grotesque Variable", sans-serif'; c.fillText(String(num), x + cw / 2, y + ch / 2);
    }
    ['1st 12', '2nd 12', '3rd 12'].forEach((t, i) => { const x = x0 + i * cw * 4; c.strokeRect(x, y0 + ch * 3, cw * 4, ch * 0.7); c.fillStyle = '#F4EBDD'; c.font = `700 80px ${BODONI}`; c.fillText(t, x + cw * 2, y0 + ch * 3.35); });
    ['1-18', 'EVEN', 'RED', 'BLACK', 'ODD', '19-36'].forEach((t, i) => { const x = x0 + i * cw * 2, y = y0 + ch * 3.7; if (t === 'RED') { c.fillStyle = '#C2123F'; c.fillRect(x, y, cw * 2, ch * 0.7); } if (t === 'BLACK') { c.fillStyle = '#16111f'; c.fillRect(x, y, cw * 2, ch * 0.7); } c.strokeRect(x, y, cw * 2, ch * 0.7); c.fillStyle = '#F4EBDD'; c.font = '700 64px "Bricolage Grotesque Variable", sans-serif'; c.fillText(t, x + cw, y + ch * 0.35); });
  });
}
export function radialShadow() {
  return canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.6, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
}
export function windowShade() {
  return canvasTex(8, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
}

/** Art-deco wallpaper: glowing gold fans on deep plum. Used as map + emissiveMap so walls are never black. */
export function wallTex() {
  const t = canvasTex(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a2a78'); g.addColorStop(0.5, '#33195a'); g.addColorStop(1, '#5a1f5a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(230,190,90,.55)'; c.lineWidth = 3;
    for (let x = 0; x <= w; x += 128) { for (let r = 20; r <= 120; r += 20) { c.beginPath(); c.arc(x, h, r, Math.PI, 0); c.stroke(); } c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let x = 64; x < w; x += 128) { c.fillStyle = 'rgba(255,200,90,.25)'; c.fillRect(x - 18, 70, 36, 250); c.strokeRect(x - 18, 70, 36, 250); }
    const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(255,255,255,.08)'); v.addColorStop(0.15, 'rgba(0,0,0,0)'); v.addColorStop(0.8, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(255,120,200,.22)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
  }, true);
  t.repeat.set(12, 1); return t;
}

/** Coffered gold-and-plum ceiling that glows on its own. */
export function ceilTex() {
  const t = canvasTex(512, 512, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); g.addColorStop(0, '#6a3a9a'); g.addColorStop(1, '#341a58'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(240,200,100,.8)'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
    c.lineWidth = 3; c.strokeRect(54, 54, w - 108, h - 108); c.strokeStyle = 'rgba(255,120,200,.7)'; c.beginPath(); c.arc(w / 2, h / 2, 90, 0, 7); c.stroke();
    c.fillStyle = 'rgba(255,220,130,.9)'; c.beginPath(); c.arc(w / 2, h / 2, 14, 0, 7); c.fill();
  }, true);
  t.repeat.set(7, 18); return t;
}

/** Symbol reel for the playable machines: one icon per cell, in games/slots SYMBOLS order. */
export function symReelTex() {
  const n = 8, cw = 256, ch = 320;
  const cols = ['#C2123F', '#E3A91B', '#E3A91B', '#2EC4F2', '#E3A91B', '#C2123F', '#0F0D14', '#C2123F'];
  return canvasTex(cw * n, ch, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#efe3cf'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      c.save(); c.translate(i * cw + cw / 2, h / 2); c.rotate(Math.PI / 2); c.fillStyle = cols[i]; c.strokeStyle = cols[i];
      if (i === 0) { c.beginPath(); c.arc(-30, 30, 38, 0, 7); c.arc(30, 30, 38, 0, 7); c.fill(); c.strokeStyle = '#2e7d32'; c.lineWidth = 10; c.beginPath(); c.moveTo(-30, -6); c.quadraticCurveTo(0, -80, 20, -90); c.moveTo(30, -6); c.quadraticCurveTo(24, -70, 20, -90); c.stroke(); }
      else if (i === 1) { c.beginPath(); c.arc(0, -10, 64, Math.PI, 0); c.lineTo(72, 60); c.lineTo(-72, 60); c.closePath(); c.fill(); c.beginPath(); c.arc(0, 78, 16, 0, 7); c.fill(); }
      else if (i === 2) { c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 36 : 92, a = (k * Math.PI) / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); }
      else if (i === 3) { c.beginPath(); c.moveTo(0, -90); c.lineTo(70, -10); c.lineTo(0, 90); c.lineTo(-70, -10); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke(); }
      else if (i === 4) { c.beginPath(); c.moveTo(-80, 60); c.lineTo(-80, -30); c.lineTo(-40, 10); c.lineTo(0, -60); c.lineTo(40, 10); c.lineTo(80, -30); c.lineTo(80, 60); c.closePath(); c.fill(); }
      else if (i === 5) { c.beginPath(); c.moveTo(0, 80); c.bezierCurveTo(-120, -10, -50, -90, 0, -30); c.bezierCurveTo(50, -90, 120, -10, 0, 80); c.fill(); }
      else if (i === 6) { c.fillRect(-90, -34, 180, 68); c.fillStyle = '#F4EBDD'; c.font = '900 52px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BAR', 0, 3); }
      else { c.font = '900 190px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', 0, 8); }
      c.restore(); c.fillStyle = 'rgba(15,13,20,.28)'; c.fillRect(i * cw, 0, 4, h);
    }
  });
}

/** ---------- Luxury palette: polished marble, burgundy damask, cream coffers ---------- */
function veins(c: CanvasRenderingContext2D, x0: number, y0: number, s: number, n: number, dark: string, gold: string) {
  for (let i = 0; i < n; i++) {
    c.strokeStyle = Math.random() < 0.3 ? gold : dark; c.lineWidth = 0.6 + Math.random() * 2.4; c.globalAlpha = 0.1 + Math.random() * 0.22;
    let x = x0 + Math.random() * s, y = y0 + Math.random() * s; c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (Math.random() - 0.4) * s * 0.28; y += (Math.random() - 0.4) * s * 0.28; c.quadraticCurveTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 60, x, y); }
    c.stroke();
  }
  c.globalAlpha = 1;
}
export function marbleTex() {
  const t = canvasTex(1024, 1024, (c, w, h) => {
    const s = w / 2;
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * s, y = Math.floor(i / 2) * s, light = (i % 3 === 0);
      const g = c.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, light ? '#cdbf9e' : '#7a5a3a'); g.addColorStop(1, light ? '#bcab88' : '#614529'); c.fillStyle = g; c.fillRect(x, y, s, s);
      veins(c, x, y, s, 26, light ? '#8a7a5a' : '#3a2616', '#d9b45a');
      c.fillStyle = 'rgba(255,255,255,.06)'; for (let k = 0; k < 400; k++) c.fillRect(x + Math.random() * s, y + Math.random() * s, 2, 2);
    }
    c.strokeStyle = '#d9b45a'; c.lineWidth = 6; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(s, 0); c.lineTo(s, h); c.moveTo(0, s); c.lineTo(w, s); c.stroke();
    c.strokeStyle = 'rgba(217,180,90,.55)'; c.lineWidth = 3; c.strokeRect(24, 24, s - 48, s - 48); c.strokeRect(s + 24, s + 24, s - 48, s - 48);
  }, true);
  t.repeat.set(9, 32); return t;
}
export function damaskTex() {
  const t = canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#7b1c38'; c.fillRect(0, 0, w, h * 0.72);
    c.fillStyle = '#9b2f50';
    for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 3; gy++) {
      c.save(); c.translate(gx * 256 + 128 + (gy % 2) * 0, gy * 120 + 66);
      c.beginPath(); c.moveTo(0, -46); c.bezierCurveTo(46, -30, 46, 30, 0, 46); c.bezierCurveTo(-46, 30, -46, -30, 0, -46); c.fill();
      c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fillStyle = '#c9a24a'; c.fill(); c.fillStyle = '#9b2f50'; c.restore();
    }
    const gr = c.createLinearGradient(0, 0, 0, h * 0.72); gr.addColorStop(0, 'rgba(0,0,0,.22)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(255,200,120,.16)'); c.fillStyle = gr; c.fillRect(0, 0, w, h * 0.72);
    c.fillStyle = '#4a2818'; c.fillRect(0, h * 0.72, w, h * 0.28);
    for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(217,180,90,.8)'; c.lineWidth = 4; c.strokeRect(i * 256 + 24, h * 0.72 + 22, 208, h * 0.28 - 44); }
    c.fillStyle = '#d9b45a'; c.fillRect(0, h * 0.715, w, 9); c.fillRect(0, 0, w, 10); c.fillRect(0, h - 8, w, 8);
  }, true);
  t.repeat.set(25, 1); return t;
}
export function cofferTex() {
  const t = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#4a2c1a'; c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.5); g.addColorStop(0, '#6a4128'); g.addColorStop(1, '#3a2214'); c.fillStyle = g; c.fillRect(48, 48, w - 96, h - 96);
    c.strokeStyle = '#c9a24a'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); c.lineWidth = 3; c.strokeRect(48, 48, w - 96, h - 96);
    c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(w / 2, h / 2, 22, 0, 7); c.fill(); c.fillStyle = '#5a3820'; c.beginPath(); c.arc(w / 2, h / 2, 11, 0, 7); c.fill();
  }, true);
  t.repeat.set(7, 18); return t;
}
