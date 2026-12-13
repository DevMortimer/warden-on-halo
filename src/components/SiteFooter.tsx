import { Link } from "@tanstack/react-router";
import { FIXTURES } from "@/data/fixtures";
import { Fig } from "./Fig";

const SEARCHES = (FIXTURES.receipts["orthogonal-retention"]!.raw as { search: { all: number } })
  .search.all;

/** `full` adds the platform credits, shown once, on the overview. */
export function SiteFooter({ full = false }: { full?: boolean }) {
  return (
    <footer className="horizon">
      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-8 px-5 py-14 text-[0.8125rem] leading-relaxed text-quiet sm:px-10 md:grid-cols-2">
        <p>
          <Link to="/" className="text-ink">
            Field Notes on Halo
          </Link>{" "}
          by Ryan Joshua Z. Gapac (<span className="font-mono text-xs">@DevMortimer</span>). Built
          on{" "}
          <a href="https://github.com/whitecircle/halo" className="quiet-link">
            whitecircle/halo
          </a>{" "}
          (v1.3.0). Every figure is tied to a result file with a recorded SHA-256. No tracking, no
          sign-in.
        </p>
        {full && (
          <div>
            <h2 className="label-mono">Platforms used</h2>
            <p className="mt-2">
              Modal and Hugging Face (GPU training, evaluation, and artifact hosting), White Circle
              (live policy and reward-hack scoring), Baseten, Nebius Token Factory, and OpenRouter
              (cross-family model baselines and rollouts), Tavily (live web search for the published
              rule behind each fine-tuning task,{" "}
              <Fig id="orthogonal-retention" small text={`${SEARCHES} searches`} />, all answered),
              Firecrawl (specification corpus extraction), and Lovable (interactive web archive
              synced via DevMortimer/warden-on-halo).
            </p>
          </div>
        )}
      </div>
    </footer>
  );
}
