'use client';
import { useEffect, useRef, useState } from 'react';

type Db = { exec: (q: string) => { columns: string[]; values: unknown[][] }[]; run: (q: string) => void };
declare global { interface Window { initSqlJs?: (c: { locateFile: (f: string) => string }) => Promise<{ Database: new () => Db }> } }
const PRESETS: { name: string; q: string }[] = [
  { name: 'Load factor per flight', q: "SELECT f.id, o.city || ' to ' || d.city AS route, COUNT(b.id) AS booked, a.seats,\n       ROUND(100.0 * COUNT(b.id) / a.seats, 1) AS load_pct\nFROM flights f\nJOIN airports o ON o.code = f.origin\nJOIN airports d ON d.code = f.dest\nJOIN aircraft a ON a.id = f.aircraft_id\nLEFT JOIN bookings b ON b.flight_id = f.id AND b.status = 'CONFIRMED'\nGROUP BY f.id ORDER BY load_pct DESC;" },
  { name: 'Revenue by route', q: "SELECT o.code || '-' || d.code AS route, COUNT(*) AS tickets, ROUND(SUM(b.fare)) AS revenue\nFROM bookings b JOIN flights f ON f.id = b.flight_id\nJOIN airports o ON o.code = f.origin JOIN airports d ON d.code = f.dest\nWHERE b.status = 'CONFIRMED' GROUP BY route ORDER BY revenue DESC;" },
  { name: 'Passengers on flight 3', q: "SELECT p.name, b.seat, b.fare, b.status\nFROM bookings b JOIN passengers p ON p.id = b.passenger_id\nWHERE b.flight_id = 3 ORDER BY b.seat LIMIT 15;" },
  { name: 'Busiest airports', q: "SELECT a.code, a.city, COUNT(*) AS departures\nFROM flights f JOIN airports a ON a.code = f.origin\nGROUP BY a.code ORDER BY departures DESC;" },
  { name: 'Cancellation rate', q: "SELECT status, COUNT(*) AS n, ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM bookings), 1) AS pct\nFROM bookings GROUP BY status;" },
];
function seedSql() {
  let s = 1234; const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const airports: [string, string, string][] = [['DEL', 'Delhi', 'India'], ['BOM', 'Mumbai', 'India'], ['BLR', 'Bengaluru', 'India'], ['HYD', 'Hyderabad', 'India'], ['CCU', 'Kolkata', 'India'], ['MAA', 'Chennai', 'India'], ['JAI', 'Jaipur', 'India'], ['DXB', 'Dubai', 'UAE']];
  const craft: [number, string, number][] = [[1, 'A320', 180], [2, 'B737-800', 189], [3, 'ATR 72', 70], [4, 'A321', 220]];
  const names = ['Aarav', 'Diya', 'Vihaan', 'Ananya', 'Kabir', 'Isha', 'Reyansh', 'Meera', 'Arjun', 'Saanvi', 'Rohan', 'Kiara', 'Dev', 'Naina', 'Yash', 'Tara', 'Karan', 'Riya', 'Neel', 'Zoya'], last = ['Sharma', 'Verma', 'Gupta', 'Singh', 'Patel', 'Rao', 'Nair', 'Das', 'Joshi', 'Mehta'];
  let q = 'CREATE TABLE airports(code TEXT PRIMARY KEY, city TEXT, country TEXT);CREATE TABLE aircraft(id INTEGER PRIMARY KEY, model TEXT, seats INTEGER);CREATE TABLE flights(id INTEGER PRIMARY KEY, origin TEXT REFERENCES airports(code), dest TEXT REFERENCES airports(code), aircraft_id INTEGER REFERENCES aircraft(id), depart TEXT, status TEXT);CREATE TABLE passengers(id INTEGER PRIMARY KEY, name TEXT, email TEXT);CREATE TABLE bookings(id INTEGER PRIMARY KEY, passenger_id INTEGER REFERENCES passengers(id), flight_id INTEGER REFERENCES flights(id), seat TEXT, fare REAL, status TEXT);';
  airports.forEach((a) => (q += `INSERT INTO airports VALUES('${a[0]}','${a[1]}','${a[2]}');`)); craft.forEach((a) => (q += `INSERT INTO aircraft VALUES(${a[0]},'${a[1]}',${a[2]});`));
  for (let i = 1; i <= 14; i++) { const o = Math.floor(r() * 8); let d = Math.floor(r() * 8); if (d === o) d = (d + 1) % 8; q += `INSERT INTO flights VALUES(${i},'${airports[o][0]}','${airports[d][0]}',${1 + Math.floor(r() * 4)},'2025-06-${String(1 + Math.floor(r() * 9)).padStart(2, '0')} ${String(6 + Math.floor(r() * 16)).padStart(2, '0')}:${r() < 0.5 ? '00' : '30'}','${r() < 0.85 ? 'ON TIME' : 'DELAYED'}');`; }
  for (let i = 1; i <= 120; i++) q += `INSERT INTO passengers VALUES(${i},'${names[i % 20]} ${last[Math.floor(r() * 10)]}','p${i}@example.com');`;
  let b = 1; for (let f = 1; f <= 14; f++) { const n = 20 + Math.floor(r() * 90); for (let k = 0; k < n; k++) q += `INSERT INTO bookings VALUES(${b++},${1 + Math.floor(r() * 120)},${f},'${1 + Math.floor(r() * 30)}${'ABCDEF'[Math.floor(r() * 6)]}',${(2500 + r() * 9000).toFixed(0)},'${r() < 0.9 ? 'CONFIRMED' : 'CANCELLED'}');`; }
  return q;
}

/** A real SQL engine (SQLite compiled to WebAssembly) running in the page. Write your own queries against a sample airline schema. */
export default function Airline() {
  const db = useRef<Db | null>(null);
  const [ready, setReady] = useState(false), [q, setQ] = useState(PRESETS[0].q), [res, setRes] = useState<{ columns: string[]; values: unknown[][] } | null>(null), [err, setErr] = useState(''), [ms, setMs] = useState(0);
  const run = (sql = q) => { if (!db.current) return; const t0 = performance.now(); try { const r = db.current.exec(sql); setRes(r[0] ?? { columns: ['result'], values: [['OK, no rows returned']] }); setErr(''); } catch (e) { setErr((e as Error).message); setRes(null); } setMs(Math.round((performance.now() - t0) * 10) / 10); };
  useEffect(() => {
    let dead = false; const boot = async () => { const init = window.initSqlJs as ((c: { locateFile: (f: string) => string }) => Promise<{ Database: new () => Db }>) | undefined; if (!init) return; const SQL = await init({ locateFile: (f) => `/sql/${f}` }); if (dead) return; const d = new SQL.Database(); d.run(seedSql()); db.current = d; setReady(true); };
    if (typeof window.initSqlJs === 'function') boot(); else { const s = document.createElement('script'); s.src = '/sql/sql-wasm.js'; s.onload = boot; document.head.appendChild(s); }
    return () => { dead = true; };
  }, []);
  useEffect(() => { if (ready) run(PRESETS[0].q); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="lab">
      <div className="lab-chips">{PRESETS.map((p) => <button key={p.name} onClick={() => { setQ(p.q); run(p.q); }}>{p.name}</button>)}</div>
      <textarea className="mono" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') run(); }} rows={7} spellCheck={false} aria-label="SQL query" />
      <div className="lab-run"><button className="sg-btn pri" onClick={() => run()} disabled={!ready}>{ready ? 'Run query' : 'Loading SQLite…'} <kbd>⌘↵</kbd></button><span className="mono dim">{res ? `${res.values.length} rows · ${ms} ms` : ''}</span></div>
      {err && <p className="lab-err mono">{err}</p>}
      {res && <div className="lab-result"><table><thead><tr>{res.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{res.values.slice(0, 40).map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j}>{String(c)}</td>)}</tr>)}</tbody></table></div>}
      <p className="lab-note mono">Tables: airports · aircraft · flights · passengers · bookings. Sample data generated in your browser.</p>
    </div>
  );
}
