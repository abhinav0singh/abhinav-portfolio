import CinemaHero from "@/components/CinemaHero";
import CountUp from "@/components/CountUp";
import FogConnection from "@/components/FogConnection";
import LedgerDemo from "@/components/LedgerDemo";
import ProfileIntro from "@/components/ProfileIntro";
import ProjectDeck from "@/components/ProjectDeck";
import Reveal from "@/components/Reveal";
import ShippedShowcase from "@/components/ShippedShowcase";
import SiteHeader from "@/components/SiteHeader";
import SkillsGrid from "@/components/SkillsGrid";
import SmoothScroll from "@/components/SmoothScroll";
import TitanTerminal from "@/components/TitanTerminal";
import { findProject } from "@/data/projects";

const product = (slug: string) => {
  const p = findProject(slug)!;
  return { live: p.live ?? p.repo, repo: p.repo, image: p.image ?? "" };
};

function DemoRow({ slug, title, body, children }: { slug: string; title: string; body: string; children: React.ReactNode }) {
  const project = findProject(slug)!;
  return (
    <Reveal className={`demo-row deck-${project.tone}`}>
      <div className="demo-copy">
        <span className="demo-name">{project.name}</span>
        <h3>{title}</h3>
        <p>{body}</p>
        <a className="text-link" href={`/projects/${slug}`} target="_blank" rel="noopener">How {project.name} works <span>→</span></a>
      </div>
      <div className="demo-view">{children}</div>
    </Reveal>
  );
}

export default function Home() {
  return (
    <div className="site">
      <a className="skip-link" href="#about-start">Skip the intro</a>
      <SmoothScroll />
      <SiteHeader home />

      <main>
        <CinemaHero />

        <ProfileIntro />

        <section className="proof-strip" aria-label="Engineering proof points">
          <div className="page-shell proof-grid">
            <div><strong><CountUp to={13.8} decimals={1} suffix="×" /></strong><span>faster TitanServer after keep-alive</span></div>
            <div><strong><CountUp to={1.1} decimals={1} suffix="M" /></strong><span>train stops cleaned for Fog Mode</span></div>
            <div><strong><CountUp to={120} /></strong><span>automated checks in TaxSaathi</span></div>
            <div><strong><CountUp to={8.64} decimals={2} /></strong><span>CGPA out of 10</span></div>
          </div>
        </section>

        <ProjectDeck />

        <section className="demos-section page-shell" id="work" aria-labelledby="demos-title">
          <div className="section-intro">
            <span className="section-number">03 / Demos</span>
            <h2 id="demos-title">Don’t read it.<br /><span>Try it.</span></h2>
            <p>Three ideas from the projects above, small enough to play with here.</p>
          </div>
          <DemoRow slug="fog-mode" title="Will you catch the second train?" body="Fog delays the first train and eats your change time. Drag the delay and see when the connection breaks."><FogConnection /></DemoRow>
          <DemoRow slug="banking-ledger" title="Try to pay twice." body="Send a transfer, drop the connection and retry. Then turn the idempotency keys off and do it again."><LedgerDemo /></DemoRow>
          <DemoRow slug="titanserver" title="One header, 13.8× faster." body="The server was closing the connection after every request and running the machine out of ports. Keeping it open changed everything."><TitanTerminal /></DemoRow>
        </section>

        <ShippedShowcase tax={product("taxsaathi")} rail={product("railcache")} />

        <SkillsGrid />

        <section className="contact-section page-shell" id="contact">
          <Reveal className="contact-card">
            <div className="contact-name" aria-hidden="true">Abhinav Singh</div>
            <span className="section-number">05 / Start a conversation</span>
            <h2>Have a hard problem<br /><em>worth untangling?</em></h2>
            <p>I’m open to backend, systems and software engineering roles.</p>
            <div className="contact-actions">
              <a className="button button-solid" href="mailto:abhinavsingh0176@gmail.com">Email me <span>↗</span></a>
              <a className="button button-quiet" href="https://www.linkedin.com/in/abhinav-singh-007-india/" target="_blank" rel="noreferrer">LinkedIn <span>↗</span></a>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="site-footer page-shell"><span>© 2026 Abhinav Singh</span><span>Built for the parts that fail.</span><div><a href="https://github.com/abhinav0singh" target="_blank" rel="noreferrer">GitHub ↗</a><a href="#top">Back to top ↑</a></div></footer>
    </div>
  );
}
