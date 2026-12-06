/** Liquid-glass refraction (Chromium). Builds one displacement map for a convex glass bezel and registers an SVG filter. Other browsers keep the CSS glass. */
export function initLiquid() {
  if (typeof document === 'undefined' || document.getElementById('lg-svg')) return;
  const ua = navigator.userAgent; if (!/Chrome|Chromium|Edg|Brave/i.test(ua) || /Safari/i.test(ua) && !/Chrome|Chromium|Edg/i.test(ua)) return;
  const S = 256, b = 0.2, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); if (!c) return;
  const img = c.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / (S - 1), v = y / (S - 1), dx = u < b ? (b - u) / b : u > 1 - b ? -(u - (1 - b)) / b : 0, dy = v < b ? (b - v) / b : v > 1 - b ? -(v - (1 - b)) / b : 0;
    const m = Math.min(1, Math.hypot(dx, dy)), f = m * m, i = (y * S + x) * 4;
    img.data[i] = 128 + 127 * Math.sign(dx) * Math.min(1, Math.abs(dx)) * f; img.data[i + 1] = 128 + 127 * Math.sign(dy) * Math.min(1, Math.abs(dy)) * f; img.data[i + 2] = 128; img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  const svg = `<svg id="lg-svg" xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute"><defs><filter id="lg-refract" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage href="${cv.toDataURL()}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>`;
  document.body.insertAdjacentHTML('beforeend', svg); document.documentElement.classList.add('lg-refract');
}
