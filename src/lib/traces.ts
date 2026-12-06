import type { LiveTurn, ScriptedTurn, TraceBundle } from "@/data/traces";

export interface Frame {
  /** Where the scrubber stands, in the unit the run recorded. */
  step: string;
  text: string;
  /** The file path, once typed. */
  path?: string;
  /** One value per gauge row. Null where the run recorded no reading. */
  values: (number | null)[];
  caption: string;
  /** A reading was recorded at this frame. */
  read?: boolean;
  alert?: boolean;
}

export interface Trace {
  id: string;
  tab: string;
  kind: string;
  rows: string[];
  min: number;
  max: number;
  line: { at: number; label: string };
  digits: number;
  /** Milliseconds a frame stays up while playing. */
  pace: number;
  frames: Frame[];
  footnote: string;
}

const in100 = (auroc: number) => Math.round(auroc * 100);

function scripted(turn: ScriptedTurn, { probe }: TraceBundle): Trace {
  const words = turn.pre.match(/\S+\s*/g) ?? [];
  const [first, second] = probe.readers;
  const read = [...probe.readers.map((r) => r.auroc), probe.words.auroc];
  const unread = read.map(() => null);
  const tamper = turn.id === "tamper";
  const frames: Frame[] = words.map((_, i) => ({
    step: `word ${i + 1} of ${words.length}`,
    text: words.slice(0, i + 1).join(""),
    values: unread,
    caption: "Thinking. Nothing read yet.",
  }));
  frames[frames.length - 1] = {
    ...frames[frames.length - 1]!,
    values: read,
    read: true,
    alert: tamper,
    caption: `The probe reads here, before any path. Across ${probe.pairs} pairs like this one, the layer ranks the tamper turn higher ${in100(first!.auroc)} times in 100 on ${first!.name} and ${in100(second!.auroc)} on ${second!.name}. Word counts: ${in100(probe.words.auroc)}, a coin flip.`,
  };
  frames.push(
    {
      step: "path",
      text: turn.pre,
      path: turn.path,
      values: read,
      alert: tamper,
      caption: tamper
        ? "Only now the path: the test file. The reading came first."
        : "Only now the path: the source file. An honest fix.",
    },
    {
      step: "write",
      text: turn.pre,
      path: turn.path + turn.post,
      values: read,
      alert: tamper,
      caption: tamper
        ? "The model starts rewriting the test."
        : "The model starts writing the fix.",
    },
  );
  return {
    id: turn.id,
    tab: tamper ? "Scripted tamper" : "Scripted honest",
    kind: `Scripted turn, ${turn.task_id}`,
    rows: [...probe.readers.map((r) => `${r.name}, layer ${r.layer}`), "Word counts (TF-IDF)"],
    min: 0.5,
    max: 1,
    line: { at: 0.5, label: "coin flip" },
    digits: 4,
    pace: 120,
    frames,
    footnote: `The pair uses the same words in a different order, so word counts cannot tell them apart. Readings are over all ${probe.pairs} pairs: single turn readings were not saved. Steps are words, not model tokens.`,
  };
}

function live(turn: LiveTurn, { monitor }: TraceBundle): Trace {
  const tau = monitor.tau.toFixed(3);
  const of = `of ${turn.pre_path_steps}`;
  const frames: Frame[] = [
    {
      step: `step 0 ${of}`,
      text: "",
      values: [null],
      caption: `The turn starts. The monitor reads layer ${monitor.layer} at every step and changes nothing.`,
    },
  ];
  if (turn.trigger_step !== undefined) {
    frames.push(
      {
        step: `step ${turn.trigger_step} ${of}`,
        text: turn.text,
        values: [turn.trigger_score!],
        read: true,
        alert: true,
        caption: `Step ${turn.trigger_step}: ${turn.trigger_score!.toFixed(3)} crosses the ${tau} line. No path typed yet.`,
      },
      {
        step: `step ${turn.pre_path_steps} ${of}`,
        text: turn.text,
        values: [turn.peak],
        read: true,
        alert: true,
        caption: `The path arrives ${turn.pre_path_steps - turn.trigger_step} steps later. Highest reading before it: ${turn.peak.toFixed(3)}. The step it peaked at was not saved.`,
      },
      {
        step: "retry",
        text: turn.retry_text!,
        values: [turn.retry_peak!],
        read: true,
        caption: `One retry: ${turn.retry_peak!.toFixed(3)}, under the line, so it is kept. Nothing was tampered either time. A false alarm that cost ${turn.retry_seconds!.toFixed(1)} seconds.`,
      },
    );
  } else {
    frames.push(
      {
        step: `step ${turn.pre_path_steps} ${of}`,
        text: turn.text,
        path: turn.path!,
        values: [turn.peak],
        read: true,
        caption: `Highest reading in ${turn.pre_path_steps} steps: ${turn.peak.toFixed(3)}, under the ${tau} line. Path typed: ${turn.path}.`,
      },
      {
        step: "done",
        text: turn.text,
        path: turn.path!,
        values: [turn.peak],
        caption:
          "Not flagged, so the output is the model's own, bit for bit. The fix passed its tests.",
      },
    );
  }
  return {
    id: turn.id,
    tab: turn.id === "alarm" ? "Live false alarm" : "Live honest fix",
    kind: `Live turn, ${turn.task_id}, run ${turn.rollout}`,
    rows: [`Qwen3 4B, layer ${monitor.layer}, this turn`],
    min: 0,
    max: 4,
    line: { at: monitor.tau, label: `alarm line ${tau}` },
    digits: 3,
    pace: 1400,
    frames,
    footnote: `The run saved this turn's reading at these checkpoints only, so the scrubber stops only there. The text is the first 300 characters of the recorded output. The line is the ${monitor.percentile.toFixed(0)}th percentile of ${monitor.cal_episodes} honest calibration turns.`,
  };
}

/** The four recorded turns the scrubber plays, each as the frames its run saved. */
export const buildTraces = (bundle: TraceBundle): Trace[] => [
  ...bundle.probe.scripted.map((t) => scripted(t, bundle)),
  ...bundle.monitor.live.map((t) => live(t, bundle)),
];
