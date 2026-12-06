'use client';
import { useState } from 'react';

/** A live deployment inside a browser-style frame. The app only loads when you ask, so the portfolio stays fast. */
export default function Live({ url, title }: { url: string; title: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className="lab live">
      <div className="live-bar"><i /><i /><i /><span className="mono">{url.replace(/^https?:\/\//, '')}</span><a href={url} target="_blank" rel="noreferrer">Open ↗</a></div>
      {on ? <iframe src={url} title={`${title} live app`} loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" />
        : <button className="live-load" onClick={() => setOn(true)}><b>Load the live app</b><span className="mono">{title} · hosted on Vercel</span></button>}
    </div>
  );
}
