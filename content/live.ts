/**
 * Live deployments of each project. Set these as environment variables in Vercel
 * (Project → Settings → Environment Variables) after each app is deployed, then redeploy.
 * Anything left empty is simply not shown.
 */
const url = (v: string | undefined) => (v && /^https?:\/\//.test(v) ? v.replace(/\/$/, '') : null);

export const LIVE: Record<string, string | null> = {
  pixelpeek: url(process.env.NEXT_PUBLIC_LIVE_PIXELPEEK),
  'pdf-ai-scoper': url(process.env.NEXT_PUBLIC_LIVE_PDF_AI_SCOPER),
  'vibe-commerce': url(process.env.NEXT_PUBLIC_LIVE_VIBE_COMMERCE),
  'career-path-prediction': url(process.env.NEXT_PUBLIC_LIVE_CAREER),
};
