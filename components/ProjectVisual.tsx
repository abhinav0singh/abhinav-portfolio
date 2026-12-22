import Image from "next/image";
import type { Project } from "@/data/projects";

/** The picture at the top of a project card: a screenshot, or a small drawing when there is no UI to show. */
export default function ProjectVisual({ project, sizes }: { project: Project; sizes: string }) {
  if (project.image) return <div className="deck-visual deck-visual-image"><Image src={project.image} alt="" fill sizes={sizes} draggable={false} /></div>;
  switch (project.slug) {
    case "titanserver":
      return <div className="deck-visual deck-visual-terminal"><span>keep-alive on</span><b>42,558 req/s</b><i>p99 latency ..... 15 ms</i><i>errors .......... 0</i></div>;
    case "banking-ledger":
      return <div className="deck-visual deck-visual-ledger"><span>append-only ledger</span><i>DEBIT&nbsp;&nbsp; ₹500</i><i>CREDIT&nbsp; ₹500</i><b>retry → no new entry</b></div>;
    case "restaurant-reconciliation":
      return <div className="deck-visual deck-visual-ledger"><span>order export ↔ settlement export</span><i>matched ......... 97.7%</i><i>the rest ........ named and costed</i><b>held-out batch</b></div>;
    case "dayflow-hrms":
      return <div className="deck-visual deck-visual-workflow"><i>ATTENDANCE</i><b>LEAVE → PAYROLL</b><i>TEAM DIGEST</i></div>;
    default:
      return <div className="deck-visual deck-visual-terminal"><span>ask</span><i>young Brazilian striker, under €20M</i><b>plan → search → compare</b></div>;
  }
}
