import { describe, expect, it } from "vitest";
import { createReleaseNotes } from "../scripts/release-notes.mjs";

describe("createReleaseNotes", () => {
  it("groups features, fixes, and improvements from conventional commits", () => {
    const notes = createReleaseNotes("1.2.3", [
      { hash: "a1b2c3d", subject: "feat(calendar): add Hebrew month view" },
      { hash: "b2c3d4e", subject: "fix: correct candle lighting time" },
      { hash: "c3d4e5f", subject: "perf: reduce startup work" },
    ]);

    expect(notes).toContain("## Nouveautés\n\n- **calendar** — add Hebrew month view (`a1b2c3d`)");
    expect(notes).toContain("## Corrections\n\n- correct candle lighting time (`b2c3d4e`)");
    expect(notes).toContain("## Améliorations\n\n- reduce startup work (`c3d4e5f`)");
  });

  it("includes unclassified and breaking commits instead of dropping them", () => {
    const notes = createReleaseNotes("1.2.3", [
      { hash: "d4e5f6a", subject: "feat!: replace the settings format" },
      { hash: "e5f6a7b", subject: "Document release flow" },
    ]);

    expect(notes).toContain("**Rupture de compatibilité** — replace the settings format");
    expect(notes).toContain("## Autres changements\n\n- Document release flow (`e5f6a7b`)");
  });

  it("lists uncommitted files that the release command will include", () => {
    const notes = createReleaseNotes(
      "1.2.3",
      [],
      [
        { status: "nouveau", path: "src/app/new-feature.ts" },
        { status: "modifié", path: "src/main.ts" },
      ],
    );

    expect(notes).toContain("## Changements inclus automatiquement");
    expect(notes).toContain("- `src/app/new-feature.ts` (nouveau)");
    expect(notes).toContain("- `src/main.ts` (modifié)");
  });
});
