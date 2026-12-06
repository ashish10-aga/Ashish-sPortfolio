import Link from 'next/link';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import '@/app/signal.css';
export default function NotFound() { return (<main className="nf"><div><h1>404</h1><p>SIGNAL LOST // THIS FILE DOES NOT EXIST</p><Link href="/?view=portfolio">Back to the portfolio</Link></div></main>); }
