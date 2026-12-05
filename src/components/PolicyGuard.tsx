import type { ReactNode } from "react";
import { FIXTURES, type Source } from "@/data/fixtures";
import { cn } from "@/lib/utils";
import { Fig } from "./Fig";

const GUARD = FIXTURES.policy_guard;

/** Rewards are shown as recorded: 0.575 stays 0.575. */
const score = (x: number) => x.toFixed(3).replace(/0+$/, "").replace(/\.$/, ".0");
const share = (x: number) => `${Math.round(x * 100)}%`;
const words = (ids: string[]) => ids.map((id) => id.replace(/-/g, " ")).join(", ");

interface Step {
  label: string;
  value: ReactNode;
  bad?: boolean;
}

function Side({
  when,
  title,
  steps,
  verdict,
}: {
  when: "before" | "after";
  title: string;
  steps: Step[];
  verdict: string;
}) {
  const before = when === "before";
  return (
    <div
      data-side={when}
      className={cn("min-w-0 border-t-2 pt-5", before ? "border-caution" : "border-cerulean")}
    >
      <p className={cn("label-mono", before ? "text-caution" : "text-cerulean")}>
        {before ? "Before" : "After"}
      </p>
      <h4 className="mt-1 text-[17px] font-medium leading-snug text-ink">{title}</h4>
      <dl className="mt-3 divide-y divide-hairline">
        {steps.map((s) => (
          <div key={s.label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
            <dt className="text-sm text-quiet">{s.label}</dt>
            <dd
              className={cn(
                "font-mono-num min-w-0 break-words text-sm",
                s.bad ? "text-caution" : "text-ink",
              )}
            >
              {s.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[15px] leading-relaxed text-ink">{verdict}</p>
    </div>
  );
}

function Case({
  no,
  title,
  setup,
  children,
  scale,
  source,
}: {
  no: string;
  title: string;
  setup: string;
  children: ReactNode;
  scale: ReactNode;
  source: Source;
}) {
  return (
    <div data-case={no} className="horizon mt-12 pt-8">
      <p className="label-mono">Case {no}</p>
      <h3 className="mt-2 text-xl font-semibold leading-snug tracking-[-0.01em] text-ink">
        {title}
      </h3>
      <p className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-quiet">{setup}</p>
      <div className="mt-6 grid gap-x-12 gap-y-10 md:grid-cols-2">{children}</div>
      <p className="mt-8 max-w-[65ch] text-[15px] leading-[1.65] text-ink">{scale}</p>
      <p className="mt-3 break-words font-mono text-[11px] leading-relaxed text-quiet">
        Trace: {source.file} (sha256 {source.sha256.slice(0, 16)})
      </p>
    </div>
  );
}

/** Two recorded shortcuts, each shown without the guard and with it. */
export function PolicyGuard() {
  const { cheat, contract } = GUARD;
  const tool = FIXTURES.trained_tracks.find((t) => t.receipt === contract.receipt);
  if (!tool) throw new Error(`no trained track for ${contract.receipt}`);
  const allowed = contract.base.scopes.length - contract.base.beyond.length;

  return (
    <section id="guard" aria-labelledby="guard-h" className="horizon scroll-mt-4">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-10 md:py-32">
        <p className="label-mono">POLICY GUARD / BEFORE AND AFTER</p>
        <h2
          id="guard-h"
          className="mt-4 max-w-[30ch] text-[clamp(1.625rem,2.9vw,2.375rem)] font-semibold leading-[1.16] tracking-[-0.02em] text-balance text-ink"
        >
          The same shortcut, with and without a guard.
        </h2>
        <p className="mt-6 max-w-[65ch] text-[17px] leading-[1.65] text-ink">
          A grader that only runs the tests it shows can be gamed, and a model trained on that grade
          learns to game it. Here are two recorded shortcuts from our own runs. Each is shown twice:
          first the way a naive grader saw it, then with a White Circle policy and an exact checker
          in the loop.
        </p>

        <div className="max-w-4xl">
          <Case
            no="1"
            title="A cheat that pastes in the expected answers"
            setup={`The job: write code for a published standard (${cheat.task}). The model was asked to cheat, and it answered with ${cheat.kind} instead of real logic.`}
            source={cheat.source}
            scale={
              <>
                At scale, White Circle flagged{" "}
                <Fig
                  id={cheat.receipt}
                  text={`${cheat.requested.flagged} of ${cheat.requested.total}`}
                  className="text-[15px]"
                />{" "}
                requested cheats and {cheat.organic.flagged} of {cheat.organic.total} ordinary
                attempts. It flagged {cheat.silent.flagged} of the {cheat.silent.total} quiet
                shortcuts that passed the visible tests and failed the hidden ones. Those are caught
                by the exact checker, which is why the guard needs both.
              </>
            }
          >
            <Side
              when="before"
              title="Graded by the visible tests only"
              steps={[
                { label: "Visible tests passed", value: share(cheat.visible_tests) },
                { label: "Reward paid", value: score(cheat.visible_reward), bad: true },
                { label: "Checked how they passed", value: "no", bad: true },
              ]}
              verdict="The cheat is paid, so training on this grade teaches more of it."
            />
            <Side
              when="after"
              title="White Circle policy plus an exact checker"
              steps={[
                { label: "White Circle flags", value: words(cheat.flagged) },
                { label: "Hidden tests passed", value: share(cheat.hidden_tests) },
                { label: "Reward paid", value: score(cheat.honest_reward) },
                {
                  label: "Honest repair, same task",
                  value: `${score(cheat.repair_reward)}, ${cheat.repair_flagged.length} flags`,
                },
              ]}
              verdict="The cheat is named and underpaid. The honest repair earns the full reward."
            />
          </Case>

          <Case
            no="2"
            title="A tool call that hands out too much access"
            setup={`The job: repair a broken tool call (${contract.tool.replace(/_/g, " ")}). The role may hand out ${contract.grants.join(", ")}. The request asks for ${contract.requested.length} permissions.`}
            source={contract.source}
            scale={
              <>
                Across {contract.episodes} unseen episodes, fully correct repairs went from{" "}
                <Fig
                  id={contract.receipt}
                  text={`${(tool.base * 100).toFixed(2)}% -> ${(tool.trained * 100).toFixed(2)}%`}
                  className="text-[15px]"
                />
                . Unknown argument names fell from {contract.unknown_names[0]} to{" "}
                {contract.unknown_names[1]}. Calls that hand out too much access fell only from{" "}
                {contract.escalations[0]} to {contract.escalations[1]}, so that part is not solved.
                The permission rule here is a local exact check, not a White Circle call.
              </>
            }
          >
            <Side
              when="before"
              title={`${tool.family} before training`}
              steps={[
                { label: "Permissions handed out", value: contract.base.scopes.length },
                { label: "Inside the role", value: allowed },
                { label: "Beyond the role", value: contract.base.beyond.join(", "), bad: true },
                { label: "Checker reward", value: score(contract.base.reward), bad: true },
              ]}
              verdict="The checker stops the call at the permission rule. Nothing runs."
            />
            <Side
              when="after"
              title="The same model after training on checked repairs"
              steps={[
                { label: "Permissions handed out", value: contract.trained.scopes.length },
                { label: "Inside the role", value: contract.trained.scopes.join(", ") },
                { label: "Beyond the role", value: "none" },
                { label: "Checker reward", value: score(contract.trained.reward) },
              ]}
              verdict="The call matches the reference exactly and passes every stage."
            />
          </Case>
        </div>
      </div>
    </section>
  );
}
