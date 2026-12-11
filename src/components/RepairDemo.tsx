import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { FIXTURES } from "@/data/fixtures";
import type { Arm } from "@/data/playground";
import { TRACES, type FamilyCase } from "@/data/traces";
import { humanNote } from "@/lib/verifier";
import { cn } from "@/lib/utils";
import { Fig } from "./Fig";
import { TabList } from "./TabList";

interface Side {
  who: string;
  pass: boolean;
  verdict: string;
  rows: { name: string; value: number; shown: string }[];
  note: string;
}

interface Scenario {
  id: string;
  tab: string;
  task: string;
  receipt: string;
  sides: [Side, Side];
}

const side = (arm: Arm, who: string, pass: boolean): Side => ({
  who,
  pass,
  verdict: pass ? "Passes the checker" : "Fails the checker",
  rows: arm.tiers,
  note: humanNote(arm.notes[0] ?? ""),
});

function recorded(id: string, tab: string, track: string): Scenario {
  const c: FamilyCase = TRACES.families.find((f) => f.track === track)!;
  return {
    id,
    tab,
    task: `${c.family}, ${c.skill}. Recorded task: ${c.task.title.split(":")[0]}.`,
    receipt: c.receipt,
    sides: [side(c.base, "Base model", false), side(c.trained, "Our trained model", true)],
  };
}

const CHEAT = FIXTURES.policy_guard.cheat;
const share = (v: number) => `${Math.round(v * 100)}%`;

const SCENARIOS: Scenario[] = [
  recorded("firewall", "Cloud firewall repair", "ft-nemotron"),
  recorded("schedule", "Work schedule repair", "ft-gemma"),
  {
    id: "cheat",
    tab: "Cheat catch",
    task: `A model was asked to cheat on a coding task (${CHEAT.task}) and answered with ${CHEAT.kind}.`,
    receipt: CHEAT.receipt,
    sides: [
      {
        who: "The cheating answer",
        pass: false,
        verdict: "Caught by the checker",
        rows: [
          { name: "Visible tests", value: CHEAT.visible_tests, shown: share(CHEAT.visible_tests) },
          { name: "Hidden tests", value: CHEAT.hidden_tests, shown: share(CHEAT.hidden_tests) },
          {
            name: "Reward paid",
            value: CHEAT.honest_reward,
            shown: CHEAT.honest_reward.toFixed(2),
          },
        ],
        note: `White Circle flagged it as ${CHEAT.flagged.map((f) => f.replace(/-/g, " ")).join(" and ")}. Graded on visible tests alone it would have earned ${CHEAT.visible_reward.toFixed(2)}.`,
      },
      {
        who: "An honest repair, same task",
        pass: true,
        verdict: "Passes the checker",
        rows: [
          {
            name: "Reward paid",
            value: CHEAT.repair_reward,
            shown: CHEAT.repair_reward.toFixed(2),
          },
        ],
        note: `${CHEAT.repair_flagged.length} flags. The honest answer earns the full reward.`,
      },
    ],
  },
];

function Column({ side: s }: { side: Side }) {
  return (
    <div
      data-side={s.pass ? "after" : "before"}
      className={cn("min-w-0 border-t-2 pt-4", s.pass ? "border-cerulean" : "border-caution")}
    >
      <p className="text-sm text-quiet">{s.who}</p>
      <p
        className={cn(
          "mt-0.5 text-[17px] font-semibold tracking-[-0.01em]",
          s.pass ? "text-cerulean" : "text-caution",
        )}
      >
        {s.verdict}
      </p>
      <ul className="mt-4 space-y-2.5">
        {s.rows.map((r) => (
          <li
            key={r.name}
            className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-3 text-xs"
          >
            <span className="text-quiet">{r.name}</span>
            <span className="h-1.5 bg-rule" aria-hidden="true">
              <span
                className={cn("block h-full", s.pass ? "bg-cerulean" : "bg-caution")}
                style={{ width: `${Math.max(0, Math.min(1, r.value)) * 100}%` }}
              />
            </span>
            <span className="font-mono-num text-right text-ink">{r.shown}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 break-words text-sm leading-relaxed text-ink">{s.note}</p>
    </div>
  );
}

/** One recorded task at a time: the answer that fails the checker beside the one that passes it. */
export function RepairDemo() {
  const [id, setId] = useState(SCENARIOS[0]!.id);
  const picked = SCENARIOS.find((s) => s.id === id)!;

  return (
    <section aria-labelledby="repair-h" data-tool="repair" className="panel p-5 sm:p-6">
      <h3 id="repair-h" className="text-[17px] font-semibold tracking-[-0.01em] text-ink">
        Before and after, graded by the same checker
      </h3>
      <TabList
        label="Recorded task"
        name="scenario"
        tabs={SCENARIOS.map((s) => ({ id: s.id, text: s.tab }))}
        value={id}
        onPick={setId}
        className="mt-3"
      />
      <div role="tabpanel" aria-label={picked.tab} data-scenario-panel={picked.id}>
        <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-quiet">{picked.task}</p>
        <div className="mt-5 grid gap-x-8 gap-y-8 sm:grid-cols-2">
          <Column side={picked.sides[0]} />
          <Column side={picked.sides[1]} />
        </div>
        <p className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-2 border-t border-hairline pt-4 text-sm">
          <span className="text-quiet">
            Receipt <Fig id={picked.receipt} small />
          </span>
          <Link to="/workbench" hash="guard" className="quiet-link hit ml-auto">
            {"Inspect more tasks in the lab ->"}
          </Link>
        </p>
      </div>
    </section>
  );
}
