import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { Route as NotesRoute } from "@/routes/notes";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each(["/", "/workbench", "/notes"])(
    "matches a page for %s instead of falling back to not found",
    (path) => {
      const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

      const matches = router.matchRoutes(path);

      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
      expect(matches.at(-1)?.routeId).toBe(path);
    },
  );

  it("reads the study of /notes from ?note= and drops a number no study has", () => {
    const search = NotesRoute.options.validateSearch as (raw: object) => object;

    expect(search({ note: 25 })).toEqual({ note: "025" });
    expect(search({ note: "999", all: 1 })).toEqual({ all: true });
  });
});
