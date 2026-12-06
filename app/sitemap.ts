import { DOSSIERS } from '@/components/house/signal/data';
const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://example.com';
export default function sitemap() { return [{ url: site, lastModified: new Date() }, ...DOSSIERS.map((d) => ({ url: `${site}/projects/${d.id}`, lastModified: new Date() }))]; }
