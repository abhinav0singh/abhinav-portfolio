"use client";

import { useMemo, useState } from "react";
import { repoArchive } from "@/data/projects";

const filters = ["All", "Product", "Systems", "Experiments", "Learning"] as const;

export default function ProjectArchive() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [query, setQuery] = useState("");
  const visible = useMemo(() => repoArchive.filter((repo) => { const matchesFilter = filter === "All" || repo.type === filter; const needle = query.trim().toLowerCase(); return matchesFilter && (!needle || `${repo.name} ${repo.description} ${repo.language}`.toLowerCase().includes(needle)); }), [filter, query]);
  return <section className="archive-section page-shell" id="archive" aria-labelledby="archive-title"><div className="archive-heading"><div><span className="section-number">05 / The full lab</span><h2 id="archive-title">Every build has<br /><span>a place to land.</span></h2></div><p>{repoArchive.length} public repositories, organised by intent instead of recency. Search the lab or filter the kind of work you want to see.</p></div><div className="archive-controls"><div className="archive-filters" role="tablist" aria-label="Filter projects">{filters.map((item) => <button key={item} type="button" role="tab" aria-selected={filter === item} className={filter === item ? "is-active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div><label className="archive-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects" aria-label="Search projects" /></label></div><div className="archive-grid">{visible.map((repo, index) => <a className={`archive-card archive-${repo.tone}`} href={repo.href} target="_blank" rel="noreferrer" key={repo.name}><div className="archive-card-top"><span>{String(index + 1).padStart(2, "0")}</span><small>{repo.type} · {repo.language}</small><b>↗</b></div><h3>{repo.name}</h3><p>{repo.description}</p><div className="archive-card-foot"><span>{repo.updated}</span><i /></div></a>)}</div>{!visible.length && <div className="archive-empty">No project matches that signal. Try another filter.</div>}<a className="archive-github" href="https://github.com/abhinav0singh?tab=repositories" target="_blank" rel="noreferrer">Browse all repositories on GitHub <span>↗</span></a></section>;
}
