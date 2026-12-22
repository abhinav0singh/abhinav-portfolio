import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import FlowSteps from "@/components/FlowSteps";
import FogConnection from "@/components/FogConnection";
import LedgerDemo from "@/components/LedgerDemo";
import SiteHeader from "@/components/SiteHeader";
import TaxWall from "@/components/TaxWall";
import TitanTerminal from "@/components/TitanTerminal";
import { findProject, projects, type Demo } from "@/data/projects";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = findProject((await params).slug);
  if (!project) return {};
  const title = `${project.name} — how it works | Abhinav Singh`;
  return {
    title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: { title, description: project.summary, type: "article", images: [project.image ?? "/opengraph-image"] },
    twitter: { card: "summary_large_image", title, description: project.summary },
  };
}

const DEMOS: Record<Demo, { title: string; body: string; view: React.ReactNode }> = {
  fog: { title: "Delay the first train.", body: "Drag the delay and watch the time you have left to change trains.", view: <FogConnection /> },
  tax: { title: "Walk into a wall.", body: "Pick a wall, or drag the income, and look at what the next ₹1,000 costs.", view: <TaxWall /> },
  titan: { title: "The run that changed it.", body: "The keep-alive result, from the benchmark table in the repository.", view: <TitanTerminal /> },
  ledger: { title: "Try to pay twice.", body: "Send a transfer, drop the connection and retry. Then turn the keys off and do it again.", view: <LedgerDemo /> },
};

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const index = projects.findIndex((p) => p.slug === slug);
  if (index < 0) notFound();
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];
  const demo = project.demo && DEMOS[project.demo];

  return (
    <div className={`site case deck-${project.tone}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">
        <header className="case-hero page-shell">
          <a className="case-back" href="/#archive">← All projects</a>
          <h1>{project.name}</h1>
          <p className="case-summary">{project.summary}</p>
          <div className="case-actions">
            {project.live && <a className="button button-solid" href={project.live} target="_blank" rel="noreferrer">Open live demo <span>↗</span></a>}
            {project.walkthrough && <a className="button button-quiet" href={project.walkthrough} target="_blank" rel="noreferrer">Walkthrough <span>↗</span></a>}
            <a className={`button ${project.live ? "button-quiet" : "button-solid"}`} href={project.repo} target="_blank" rel="noreferrer">Source code <span>↗</span></a>
          </div>
          <p className="case-meta">{project.type} · {project.updated} · {project.stack.join(" · ")}</p>
          {project.role && <p className="case-role">{project.role}</p>}
        </header>

        {project.image && <div className="case-shot page-shell"><Image src={project.image} alt={`Screenshot of ${project.name}`} width={1440} height={900} sizes="(max-width: 840px) 100vw, 1160px" priority /></div>}

        <section className="case-block page-shell">
          <h2>The problem</h2>
          <p className="case-lede">{project.problem}</p>
        </section>

        <section className="case-block page-shell">
          <h2>How it works</h2>
          <FlowSteps steps={project.flow} />
        </section>

        {demo && (
          <section className="case-block page-shell">
            <div><h2>{demo.title}</h2><p className="case-note">{demo.body}</p></div>
            <div className="case-demo">{demo.view}</div>
          </section>
        )}

        <section className="case-block page-shell">
          <h2>What mattered</h2>
          <div className="case-decisions">
            {project.decisions.map((d) => <div key={d.title}><h3>{d.title}</h3><p>{d.body}</p></div>)}
          </div>
        </section>

        {project.results && (
          <section className="case-block page-shell">
            <h2>Measured</h2>
            <div>
              <dl className="case-results">
                {project.results.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}
              </dl>
              {project.resultsNote && <p className="case-note">{project.resultsNote}</p>}
            </div>
          </section>
        )}

        <section className="case-block page-shell">
          <h2>Where it falls short</h2>
          <ul className="case-limits">{project.limits.map((l) => <li key={l}>{l}</li>)}</ul>
        </section>

        <a className="case-next" href={`/projects/${next.slug}`}>
          <span className="page-shell"><small>Next project</small><strong>{next.name} <b>→</b></strong></span>
        </a>
      </main>
    </div>
  );
}
