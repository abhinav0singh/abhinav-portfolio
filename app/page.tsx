import CinemaHero from "@/components/CinemaHero";
import CoderScene from "@/components/CoderScene";
import CountUp from "@/components/CountUp";
import Cursor from "@/components/Cursor";
import LedgerDemo from "@/components/LedgerDemo";
import ShippedShowcase from "@/components/ShippedShowcase";
import SmoothScroll from "@/components/SmoothScroll";
import TiltCard from "@/components/TiltCard";
import TitanTerminal from "@/components/TitanTerminal";
import PortfolioClient from "@/components/PortfolioClient";
import Reveal from "@/components/Reveal";
import Image from "next/image";
import {
  backendProject,
  featuredProjects,
  learningProjects,
  lowWeightProjects,
  type Project,
} from "@/data/projects";

function ArrowLink({ href, children, variant = "quiet" }: { href: string; children: React.ReactNode; variant?: "quiet" | "solid" }) {
  return <a className={`button button-${variant}`} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noreferrer" : undefined}>{children}<span>↗</span></a>;
}

function TagList({ stack }: { stack: string[] }) {
  return <div className="tag-list">{stack.map((item) => <span key={item}>{item}</span>)}</div>;
}

function FeaturedCard({ project, index }: { project: Project; index: string }) {
  return (
    <article className={`featured-card accent-${project.accent}`}>
      <div className="featured-card-top">
        <span className="project-index">{index}</span>
        <span className="project-eyebrow">{project.eyebrow}</span>
        <a href={project.href} target="_blank" rel="noreferrer" aria-label={`Open ${project.name} repository`}>Repo ↗</a>
      </div>
      {project.image && <div className="featured-media"><Image src={project.image} alt={`${project.name} landing page`} fill sizes="(max-width: 840px) 100vw, 50vw" /><div className="media-overlay"><span className="live-badge"><i />Live demo</span>{project.live && <a className="demo-button" href={project.live} target="_blank" rel="noreferrer">Open live demo <span>↗</span></a>}</div></div>}
      <div className="featured-card-body">
        <div className="project-title-wrap">
          <h3>{project.name}</h3>
          <span className="project-symbol" aria-hidden="true">{project.accent === "lime" ? "◒" : "⌁"}</span>
        </div>
        <p>{project.description}</p>
        {project.proof && <div className="project-proof"><span>↳</span>{project.proof}</div>}
        <div className="featured-card-bottom">
          <TagList stack={project.stack} />
          <div className="project-links">
            {project.live && <a href={project.live} target="_blank" rel="noreferrer">Live demo ↗</a>}
            <a href={project.href} target="_blank" rel="noreferrer">Source ↗</a>
          </div>
        </div>
      </div>
    </article>
  );
}

function MiniCard({ project }: { project: Project }) {
  return (
    <article className={`mini-card accent-${project.accent}`}>
      <div className="mini-card-top"><span>{project.eyebrow}</span><span>↗</span></div>
      {project.image && <div className="mini-media"><Image src={project.image} alt={`${project.name} landing page`} fill sizes="(max-width: 840px) 100vw, 50vw" /></div>}
      <h3>{project.name}</h3>
      <p>{project.description}</p>
      <div className="mini-card-footer"><TagList stack={project.stack} /><a href={project.live ?? project.href} target="_blank" rel="noreferrer">{project.live ? "Live demo ↗" : "Source ↗"}</a></div>
    </article>
  );
}

export default function Home() {
  return (
    <div className="site">
      <SmoothScroll />
      <Cursor />
      <header className="site-header page-shell">
        <a className="wordmark" href="#top" aria-label="Abhinav Singh home"><span className="wordmark-mark">AS</span><span>abhinav<span className="wordmark-dim">/systems</span></span></a>
        <PortfolioClient />
      </header>

      <main>
        <CinemaHero />

        <section className="proof-strip" aria-label="Engineering proof points">
          <div className="page-shell proof-grid">
            <div><strong><CountUp to={13.8} decimals={1} suffix="×" /></strong><span>TitanServer throughput gain</span></div>
            <div><strong><CountUp to={79} /></strong><span>TaxSaathi automated checks</span></div>
            <div><strong>0×</strong><span>duplicate transfers by design</span></div>
            <div><strong><CountUp to={8.52} decimals={2} /></strong><span>CGPA / 10</span></div>
          </div>
        </section>

        <div className="name-marquee" aria-hidden="true">
          <div className="name-marquee-track">
            {Array.from({ length: 2 }).map((_, k) => (
              <div key={k}>{["Abhinav Singh", "Backend", "Abhinav Singh", "Systems", "Abhinav Singh", "Correctness"].map((w, i) => <span key={`${k}-${i}`} className={w === "Abhinav Singh" ? "is-name" : ""}>{w}<i>✦</i></span>)}</div>
            ))}
          </div>
        </div>

        <section className="work-section page-shell" id="work">
          <Reveal className="section-heading"><div><span className="section-number">02 / Selected work</span><h2>Shipped products<br /><span>with real constraints.</span></h2></div><p>Three kinds of engineering evidence: a systems framework, deployed products, and a backend where correctness is the feature.</p></Reveal>

          <Reveal className="titan-panel">
            <div className="titan-panel-grid">
              <div><span className="section-number">Flagship / C++ systems</span><h3>TitanServer</h3><p>A high-performance C++ server framework with a thread pool and LRU cache. The project started with a simple question: what actually happens inside a server when the load stops being friendly?</p><div className="titan-metrics"><div><strong>228k</strong><span>requests tested</span></div><div><strong>15ms</strong><span>p99 after tuning</span></div><div><strong>11.5×</strong><span>static-serving gain</span></div></div><div className="titan-links"><ArrowLink href="https://github.com/abhinav0singh/TitanServer" variant="solid">Read the build log</ArrowLink><span>Concurrency · networking · performance</span></div></div>
              <TitanTerminal />
            </div>
          </Reveal>

          <div className="featured-grid">
            {featuredProjects.map((project, index) => <Reveal key={project.name} className={index === 1 ? "reveal-delay" : ""}><TiltCard><FeaturedCard project={project} index={`0${index + 3}`} /></TiltCard></Reveal>)}
          </div>

          <Reveal className="backend-deep-dive">
            <div className="backend-visual"><LedgerDemo /></div>
            <div className="backend-copy"><span className="section-number">04 / Backend deep-dive</span><h3>{backendProject.name}</h3><p>{backendProject.description}</p><div className="backend-principles"><span><b>01</b>Append-only history</span><span><b>02</b>Idempotent retries</span><span><b>03</b>Session consistency</span></div><div className="backend-footer"><TagList stack={backendProject.stack} /><a href={backendProject.href} target="_blank" rel="noreferrer">Open repository ↗</a></div></div>
          </Reveal>
        </section>

        <ShippedShowcase rail={{ live: featuredProjects[1].live ?? featuredProjects[1].href, repo: featuredProjects[1].href, image: featuredProjects[1].image ?? "" }} tax={{ live: featuredProjects[0].live ?? featuredProjects[0].href, repo: featuredProjects[0].href, image: featuredProjects[0].image ?? "" }} />

        <section className="learning-section page-shell" id="approach">
          <Reveal className="section-heading"><div><span className="section-number">05 / Learning builds</span><h2>Not every build<br /><span>needs to be a startup.</span></h2></div><p>These stay visible as part of the learning trail, with less visual weight than the products and systems work above.</p></Reveal>
          <div className="mini-grid">{learningProjects.map((project) => <Reveal key={project.name}><MiniCard project={project} /></Reveal>)}</div>
        </section>

        <section className="experiments-section page-shell">
          <Reveal className="experiments-row"><div><span className="section-number">06 / More on GitHub</span><h2>Other experiments<br /><span>worth browsing.</span></h2></div><div className="low-weight-list">{lowWeightProjects.map((project) => <a key={project.name} href={project.href} target="_blank" rel="noreferrer"><span>{project.name}</span><small>{project.eyebrow}</small><b>↗</b></a>)}</div></Reveal>
        </section>

        <section className="about-section page-shell" id="about">
          <Reveal><span className="section-number">07 / Working style</span><CoderScene /></Reveal>
          <Reveal className="about-content"><h2>Correctness is<br /><em>a design choice.</em></h2><p>I’m a pre-final year Information Technology student at Manipal Institute of Technology, Bengaluru. I gravitate toward backend work because the best parts are often invisible: the retry that does not double-charge, the timeout that fails honestly, the bottleneck you can explain with a profile.</p><div className="about-facts"><div><span>Focus</span><strong>Backend + systems</strong></div><div><span>Base</span><strong>Bengaluru, India</strong></div><div><span>Outside code</span><strong>DSA · quant · learning</strong></div></div></Reveal>
        </section>

        <section className="contact-section page-shell" id="contact">
          <Reveal className="contact-card"><div className="contact-name" aria-hidden="true">Abhinav Singh</div><span className="section-number">08 / Start a conversation</span><h2>Have a hard problem<br /><em>worth untangling?</em></h2><p>Tell me what you’re building and where the interesting constraints are.</p><ArrowLink href="mailto:abhinavsingh0176@gmail.com" variant="solid">Email Abhinav</ArrowLink></Reveal>
        </section>
      </main>

      <footer className="site-footer page-shell"><span>© 2026 Abhinav Singh</span><span>Built for the parts that fail.</span><div><a href="https://github.com/abhinav0singh" target="_blank" rel="noreferrer">GitHub ↗</a><a href="mailto:abhinavsingh0176@gmail.com">Email ↗</a></div></footer>
    </div>
  );
}
