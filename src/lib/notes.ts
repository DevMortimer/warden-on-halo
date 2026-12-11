import { FIELD_NOTES, type FieldNote } from "@/data/field-notes";

export const TOPICS = [
  { id: "speed", label: "Speed and memory" },
  { id: "training", label: "Skill training" },
  { id: "shortcuts", label: "Catching shortcuts" },
  { id: "guards", label: "Agents and guards" },
] as const;

export type Topic = (typeof TOPICS)[number]["id"];

const NOTES_OF: Record<Topic, string[]> = {
  speed: ["001", "002", "007", "024"],
  training: ["005", "022", "025"],
  shortcuts: [
    "003",
    "006",
    "008",
    "009",
    "010",
    "011",
    "012",
    "013",
    "014",
    "015",
    "016",
    "017",
    "018",
    "019",
    "020",
  ],
  guards: ["004", "021", "023"],
};

export const topicOf = (no: string) => TOPICS.find((t) => NOTES_OF[t.id].includes(no))?.id;

/** The number of an existing study from `025`, `25`, 25 or `note-025`. */
export function noteNo(value: unknown): string | undefined {
  const digits = String(value ?? "").match(/^(?:note-)?(\d{1,3})$/)?.[1];
  const no = digits?.padStart(3, "0");
  return FIELD_NOTES.some((n) => n.no === no) ? no : undefined;
}

export function matchesStudy(note: FieldNote, query: string, topic: Topic | "all") {
  if (topic !== "all" && topicOf(note.no) !== topic) return false;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const text = `${note.no} ${note.tag} ${note.headline} ${note.summary}`.toLowerCase();
  return words.every((w) => text.includes(w));
}
