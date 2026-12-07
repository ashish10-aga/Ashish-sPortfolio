import { DOSSIERS } from '@/components/house/signal/data';
import { SITE_URL } from '@/lib/site';
export default function sitemap() { return [{ url: SITE_URL, lastModified: new Date() }, ...DOSSIERS.map((d) => ({ url: `${SITE_URL}/projects/${d.id}`, lastModified: new Date() }))]; }
