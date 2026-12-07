import Link from 'next/link';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource/caveat/500.css';
import '@/app/signal.css';
import '@/app/wow.css';
import { THEME_SCRIPT } from '@/lib/notebook';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main id="nb" className="wow nf" data-theme="paper" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <div>
        <p className="mono">ERROR 404</p>
        <h1>This page was <em>torn out.</em></h1>
        <p className="hand">nothing is written here, sorry.</p>
        <Link className="nf-home" href="/?view=portfolio">← Back to the portfolio</Link>
      </div>
    </main>
  );
}
