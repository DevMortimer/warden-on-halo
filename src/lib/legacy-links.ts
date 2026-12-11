const LAB = ["replay", "trace", "results", "guard", "families"];

/** Where an anchor of the old one-page site lives now, so links shared before the split still land. */
export function movedAnchor(hash: string): { to: "/notes" | "/workbench"; hash?: string } | null {
  const id = hash.replace(/^#/, "");
  if (id === "notes") return { to: "/notes" };
  if (/^note-\d{3}$/.test(id)) return { to: "/notes", hash: id };
  if (LAB.includes(id)) return { to: "/workbench", hash: id };
  return null;
}
