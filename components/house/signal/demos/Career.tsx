'use client';
import { useEffect, useMemo, useState } from 'react';

const TRAITS = ['Openness', 'Conscientiousness', 'Extraversion', 'Agreeableness', 'Neuroticism'] as const;
/** Same pipeline as the repository: StandardScaler, then KMeans (k=4), then the cluster-to-career mapping from assign_career(). */
const CAREERS = ['Data Analyst, Business Analyst, Project Manager', 'Software Developer, Technical Specialist, Engineer', 'Artist, Researcher, Freelancer, Startup Roles', 'HR, Product Manager, Customer Success, Teaching']; // exactly assign_career()
const NAMES = ['Structured and analytical', 'Independent and technical', 'Creative and curious', 'People-centred'];
/** Illustrative scaler and centroids. The real dataset is private, so these are not the trained values. */
const MEAN = [3.4, 3.2, 3.0, 3.7, 2.9], STD = [0.6, 0.65, 0.8, 0.55, 0.8];
const CENT = [[0.1, 0.8, 0.0, 0.1, -0.5], [0.6, 0.2, -0.8, -0.2, 0.2], [1.1, -0.7, 0.1, 0.2, 0.6], [0.1, 0.3, 0.9, 0.9, -0.2]];

export default function Career() {
  const [v, setV] = useState([3.0, 2.5, 2.8, 3.2, 2.0]);
  const out = useMemo(() => {
    const z = v.map((x, i) => (x - MEAN[i]) / STD[i]), d = CENT.map((c) => Math.sqrt(c.reduce((a, cv, i) => a + (cv - z[i]) ** 2, 0)));
    const best = d.indexOf(Math.min(...d)), inv = d.map((x) => 1 / (x + 0.15)), tot = inv.reduce((a, b) => a + b, 0);
    return { z, d, best, share: inv.map((x) => x / tot) };
  }, [v]);
  const api = process.env.NEXT_PUBLIC_CAREER_API; const [hosted, setHosted] = useState<{ cluster: number; career: string } | null>(null), [apiErr, setApiErr] = useState(false);
  useEffect(() => { if (!api) return; const t = setTimeout(() => { fetch(`${api}/predict`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ openness: v[0], conscientiousness: v[1], extraversion: v[2], agreeableness: v[3], neuroticism: v[4] }) }).then((r) => (r.ok ? r.json() : Promise.reject())).then((j) => { setHosted(j); setApiErr(false); }).catch(() => setApiErr(true)); }, 350); return () => clearTimeout(t); }, [v, api]);
  const R = 92, C = 120, pt = (i: number, f: number) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [C + Math.cos(a) * R * f, C + Math.sin(a) * R * f] as const; };
  const poly = v.map((x, i) => pt(i, (x - 1) / 4).join(',')).join(' ');
  return (
    <div className="lab">
      <div className="lab-split">
        <div className="lab-sliders">{TRAITS.map((t, i) => (<label key={t}><span>{t}<b>{v[i].toFixed(1)}</b></span><input type="range" min={1} max={5} step={0.1} value={v[i]} onChange={(e) => setV((o) => o.map((x, k) => (k === i ? Number(e.target.value) : x)))} aria-label={t} /></label>))}
          <p className="lab-note">Scores run 1 to 5, like the sample input in the repository.</p></div>
        <svg viewBox="0 0 240 240" className="lab-radar" role="img" aria-label="Trait radar chart">{[0.25, 0.5, 0.75, 1].map((f) => <polygon key={f} points={TRAITS.map((_, i) => pt(i, f).join(',')).join(' ')} className="grid" />)}{TRAITS.map((t, i) => { const [x, y] = pt(i, 1.2); return <text key={t} x={x} y={y} textAnchor="middle" className="ax">{t.slice(0, 4)}</text>; })}<polygon points={poly} className="shape" /></svg>
      </div>
      <ol className="lab-pipe">
        <li><b>1 Scale</b><span>{out.z.map((x) => x.toFixed(1)).join('  ')}</span></li>
        <li><b>2 KMeans, k=4</b><div className="lab-bars">{out.d.map((x, i) => (<div key={i} className={i === out.best ? 'on' : ''}><i style={{ width: `${out.share[i] * 100}%` }} /><span>Cluster {i} · distance {x.toFixed(2)}</span></div>))}</div></li>
        <li><b>3 Career family</b><span className="big">{NAMES[out.best]}</span><span>{CAREERS[out.best]}</span></li>
      </ol>
      {api && <div className="lab-pipe"><li><b>HOSTED MODEL (trained on the real dataset)</b>{hosted ? <><span className="big">Cluster {hosted.cluster}</span><span>{hosted.career}</span></> : <span>{apiErr ? 'The model service is unreachable, showing the demo model above.' : 'Calling the model…'}</span>}</li></div>}
      <p className="lab-warn">Demo mode: the respondent dataset is private, so these centroids are illustrative. The pipeline and the career mapping are the repository’s. A hosted model API can replace this with the trained one (see the tailored-career-prediction repository).</p>
    </div>
  );
}
