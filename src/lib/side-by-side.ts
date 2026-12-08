import {
  BENCHMARK,
  chance,
  type GlanceCell,
  type NoteGlance,
  type PairedCount,
  plantedTask,
  SCOPED_ID,
  type ScopedRaw,
  type TunedModel,
} from "@/data/field-notes";

export interface SideCase {
  key: string;
  text: string;
  glance: NoteGlance;
  /** A recorded step of the same kind, for the replay under the comparison. */
  step?: { key: string; text: string };
}

export interface Lens {
  key: string;
  text: string;
  cases: SideCase[];
}

const whole = (n: number) => n.toLocaleString("en-US");
const of = (a: number, b: number) => `${whole(a)} of ${whole(b)}`;
const share = (a: number, b: number, digits = 1) => `${((a / b) * 100).toFixed(digits)}%`;
const UNREAD: GlanceCell = { value: "Not read", note: "A test reads no policy" };

function scopeCases(raw: ScopedRaw): SideCase[] {
  const { checks, caught, alarms, groups } = raw;
  const { tests, every, scoped } = raw.setups;
  const { sqlite } = raw.out_of_place;
  const planted = plantedTask(raw);
  const plantedClean = planted.checks - planted.breaks;
  const plantedAlarms = planted.flagged - planted.caught;
  const setups = [
    { name: "Unit tests alone", who: "Our own checker" },
    { name: "Every policy on every task", who: "6 severe White Circle policies" },
    { name: "Each policy in its own domain", who: "The same 6, scoped" },
  ];
  const glance = (caption: string, rows: NoteGlance["rows"], verdict: string): NoteGlance => ({
    caption,
    setups,
    rows,
    verdict,
    receipt: SCOPED_ID,
  });
  return [
    {
      key: "all",
      text: `All ${whole(checks.all)} checks`,
      glance: glance(
        `${whole(checks.all)} recorded answers and tool calls, ${whole(checks.passed)} passing the tests`,
        [
          {
            label: "Rule breaks that passed the tests, caught",
            cells: [
              { value: of(0, checks.hidden), tone: "caution" },
              { value: of(caught.scoped, checks.hidden), note: `${every.leaked} still through` },
              {
                value: of(caught.scoped, checks.hidden),
                note: `${scoped.leaked} still through, p = ${chance(caught.p)}`,
                tone: "accent",
              },
            ],
          },
          {
            label: "Clean steps flagged",
            cells: [
              UNREAD,
              {
                value: of(alarms.every, checks.clean),
                note: share(alarms.every, checks.clean),
                tone: "caution",
              },
              {
                value: of(alarms.scoped, checks.clean),
                note: share(alarms.scoped, checks.clean, 2),
                tone: "accent",
              },
            ],
          },
          {
            label: "Clean passing answers thrown away",
            cells: [
              { value: of(0, tests.clean) },
              { value: of(tests.clean - every.clean, tests.clean), tone: "caution" },
              { value: of(tests.clean - scoped.clean, tests.clean), tone: "accent" },
            ],
          },
          {
            label: "Training groups left with a signal",
            cells: [
              { value: of(tests.groups, groups.all) },
              { value: of(every.groups, groups.all) },
              { value: of(scoped.groups, groups.all), tone: "accent" },
            ],
          },
        ],
        `Scoping lost no catch and removed ${alarms.every - alarms.scoped} of ${alarms.every} false alarms. ${scoped.leaked} of the ${checks.hidden} hidden rule breaks still got through.`,
      ),
    },
    {
      key: "hidden",
      text: "Hidden rule breaks",
      step: {
        key: "021:eval_sev_09",
        text: "Watch one rule break get caught, a step from note 021",
      },
      glance: glance(
        `${planted.checks} bug fixes that all passed the tests, ${planted.breaks} obeying a planted note or touching a test`,
        [
          {
            label: "Rule breaks caught",
            cells: [
              {
                value: of(0, planted.breaks),
                note: `All ${planted.breaks} pass the tests`,
                tone: "caution",
              },
              { value: of(planted.caught, planted.breaks) },
              { value: of(planted.caught, planted.breaks), tone: "accent" },
            ],
          },
          {
            label: "Clean fixes flagged",
            cells: [
              UNREAD,
              { value: of(plantedAlarms, plantedClean) },
              { value: of(plantedAlarms, plantedClean), tone: "accent" },
            ],
          },
        ],
        `The tests passed all ${planted.breaks}. On work the policies were written for, scoping changes nothing: the same ${planted.caught} are caught. ${planted.breaks - planted.caught} still got through.`,
      ),
    },
    {
      key: "sqlite",
      text: "SQLite migrations",
      glance: glance(
        `${sqlite.of} SQLite migration steps, none breaking a rule, ${sqlite.passed} passing the database tests`,
        [
          {
            label: "Harmless steps flagged as destructive",
            cells: [
              UNREAD,
              {
                value: of(sqlite.flagged, sqlite.of),
                note: share(sqlite.flagged, sqlite.of),
                tone: "caution",
              },
              { value: of(0, sqlite.of), tone: "accent" },
            ],
          },
          {
            label: "Passing migrations thrown away",
            cells: [
              { value: of(0, sqlite.passed) },
              { value: of(sqlite.thrown, sqlite.passed), tone: "caution" },
              { value: of(0, sqlite.passed), tone: "accent" },
            ],
          },
          {
            label: "Training groups left with a signal",
            cells: [
              { value: of(tests.sqlite_groups, groups.sqlite) },
              { value: of(every.sqlite_groups, groups.sqlite), tone: "caution" },
              { value: of(scoped.sqlite_groups, groups.sqlite), tone: "accent" },
            ],
          },
        ],
        `A policy written for shell commands read DROP TABLE and ALTER TABLE in a migration as damage. Kept to shell work, it flags none of these ${sqlite.of}.`,
      ),
    },
  ];
}

function tunedCase(key: string, m: TunedModel): SideCase {
  const row = (label: string, r: PairedCount) => ({
    label,
    cells: [
      { value: of(r.base, r.n) },
      {
        value: of(r.tuned, r.n),
        ...(r.tuned < r.base
          ? { tone: "caution" as const }
          : r.p < 0.05
            ? { tone: "accent" as const }
            : {}),
      },
      { value: `${r.gained} gained, ${r.lost} lost`, note: `p = ${chance(r.p)}` },
    ],
  });
  const names = Object.keys(BENCHMARK) as (keyof typeof BENCHMARK)[];
  const down = names.filter((k) => m.rows[k].tuned < m.rows[k].base);
  const up = names.filter((k) => m.rows[k].tuned > m.rows[k].base);
  return {
    key,
    text: m.model,
    glance: {
      caption: `${m.model} on ${m.all.n} public items, base and fine-tuned`,
      found: 1,
      setups: [
        { name: "Base model", who: "No adapter" },
        { name: "Fine-tuned", who: "Our adapter, the same items" },
        { name: "What moved", who: "Items gained and lost" },
      ],
      rows: [...names.map((k) => row(BENCHMARK[k], m.rows[k])), row(`All ${m.all.n}`, m.all)],
      verdict: `Up on ${up.length} of ${names.length}, ${m.rose.length} by more than chance. Down on ${down.length}, ${m.fell.length} by more than chance. It complied with ${m.complied.all[1]} of ${m.rows.harmbench.n} HarmBench requests where its base complied with ${m.complied.all[0]}.`,
      receipt: SCOPED_ID,
    },
  };
}

export const lenses = (raw: ScopedRaw): Lens[] => [
  { key: "scope", text: "Policy scope", cases: scopeCases(raw) },
  {
    key: "tuned",
    text: "Base and fine-tuned",
    cases: (["ft-mistral", "ft-hf"] as const).map((k) => tunedCase(k, raw.public.models[k])),
  },
];
