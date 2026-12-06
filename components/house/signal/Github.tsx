'use client';
import { useEffect, useState } from 'react';
import { REPOS } from './data';

interface Live { stargazers_count: number; language: string | null; pushed_at: string; name: string }
const ago = (d: string) => { const days = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 864e5)); return days < 1 ? 'today' : days < 31 ? `${days}d ago` : days < 365 ? `${Math.round(days / 30)}mo ago` : `${Math.round(days / 365)}y ago`; };
const COL: Record<string, string> = { TypeScript: '#7AA2FF', JavaScript: '#E8C547', Python: '#59E0C0', 'Jupyter Notebook': '#FF8A4C', 'C++': '#B58CFF', HTML: '#FF5B2E', CSS: '#8B5CF6' };

/** Repositories straight from GitHub. The static list always shows; live details (language, stars, last push) fill in when the API answers. */
export function Github() {
  const [live, setLive] = useState<Record<string, Live>>({});
  useEffect(() => {
    try { const c = sessionStorage.getItem('sg-gh'); if (c) { const { t, d } = JSON.parse(c); if (Date.now() - t < 6e5) { setLive(d); return; } } } catch { /* ignore */ }
    fetch('https://api.github.com/users/ashish10-aga/repos?per_page=100').then((r) => (r.ok ? r.json() : Promise.reject())).then((a: Live[]) => { const m = Object.fromEntries(a.map((x) => [x.name, x])); setLive(m); try { sessionStorage.setItem('sg-gh', JSON.stringify({ t: Date.now(), d: m })); } catch { /* ignore */ } }).catch(() => { /* offline or rate limited: static list stays */ });
  }, []);
  const langs = Object.values(live).filter((r) => r.language).reduce<Record<string, number>>((a, r) => ({ ...a, [r.language as string]: (a[r.language as string] ?? 0) + 1 }), {}), total = Object.values(langs).reduce((a, b) => a + b, 0);
  return (
    <div className="gh">
      {total > 0 && <div className="gh-bar" aria-label="Languages across public repositories">{Object.entries(langs).map(([l, n]) => <i key={l} style={{ flex: n, background: COL[l] ?? '#8A93A6' }} title={`${l}: ${n}`} />)}</div>}
      {total > 0 && <ul className="gh-leg mono">{Object.entries(langs).map(([l, n]) => <li key={l}><i style={{ background: COL[l] ?? '#8A93A6' }} />{l} {n}</li>)}</ul>}
      <div className="gh-grid">{REPOS.map((r) => { const l = live[r.name]; return (
        <a key={r.name} className="gh-card" href={r.url} target="_blank" rel="noreferrer" data-r>
          <span className="mono">{r.name}</span><p>{r.desc}</p>
          <div className="gh-meta mono">{l?.language && <span><i style={{ background: COL[l.language] ?? '#8A93A6' }} />{l.language}</span>}{l && <span>★ {l.stargazers_count}</span>}{l && <span>pushed {ago(l.pushed_at)}</span>}<span className="arr">↗</span></div>
        </a>); })}</div>
    </div>
  );
}
