import { notFound } from "next/navigation";
import Link from "next/link";
import { projectById, projects } from "@/content/profile";

export function generateStaticParams() { return projects.map(({ id }) => ({ id })); }
export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const project = projectById((await params).id); if (!project) notFound();
  return <main className="case"><header className="nav"><Link href="/" className="brand">CODE <i>/</i> COSMOS</Link><Link href="/#work">← PROJECT INDEX</Link></header><div className="case-hero"><span>{project.number} — {project.category.toUpperCase()}</span><h1>{project.title}</h1><p>{project.overview}</p>{project.repository && <a className="button orange" href={project.repository} target="_blank" rel="noreferrer">VIEW VERIFIED REPOSITORY ↗</a>}</div><div className="case-grid"><section><h2>ARCHITECTURE</h2><ol>{project.architecture.map((stage) => <li key={stage}>{stage}</li>)}</ol></section><section><h2>IMPLEMENTATION NOTES</h2><p><b>Challenge.</b> {project.challenge}</p><p><b>Limitations.</b> {project.limitation}</p><p><b>Next.</b> {project.next}</p></section><section><h2>STACK</h2><p>{project.stack.join(" / ")}</p></section></div></main>;
}
