const RELEASE_FOOTER = `## Installateurs

- \`windows-x64-webview-download\` : installateur Windows léger ; Internet est requis si WebView2 Runtime n'est pas déjà installé.
- \`windows-x64-webview-offline\` : installateur Windows avec WebView2 Runtime inclus.
- \`linux-x64.AppImage\` : application Linux au format AppImage ; les dépendances système WebKitGTK restent nécessaires.
- **Mise à jour Windows :** utilisez le même format que pour votre installation actuelle. Après une installation NSIS (\`-setup.exe\`), n'utilisez pas le MSI : il ne détecte pas automatiquement NSIS et peut créer une deuxième installation. NSIS met à jour une installation NSIS et peut migrer une installation MSI.`;

const SECTIONS = [
  { title: "Nouveautés", types: new Set(["feat"]) },
  { title: "Corrections", types: new Set(["fix"]) },
  { title: "Améliorations", types: new Set(["perf", "refactor"]) },
];

export function createReleaseNotes(version, commits, changedFiles = []) {
  const grouped = new Map([
    ...SECTIONS.map(({ title }) => [title, []]),
    ["Autres changements", []],
  ]);

  for (const commit of commits) {
    const match =
      /^([a-z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/i.exec(commit.subject);
    const [, rawType, scope, breaking, rawDescription] = match ?? [];
    const section = SECTIONS.find(({ types }) => types.has(rawType?.toLowerCase()));
    const title = section?.title ?? "Autres changements";
    const description = match
      ? `${breaking ? "**Rupture de compatibilité** — " : ""}${
          scope ? `**${scope}** — ` : ""
        }${rawDescription}`
      : commit.subject;

    grouped.get(title).push(`- ${description} (\`${commit.hash}\`)`);
  }

  const content = [
    `# KronoJ v${version}`,
    ...[...grouped]
      .filter(([, entries]) => entries.length > 0)
      .flatMap(([title, entries]) => [`## ${title}`, ...entries]),
    ...(changedFiles.length > 0
      ? [
          "## Changements inclus automatiquement",
          ...changedFiles.map(
            ({ status, path }) => `- \`${path}\` (${status})`,
          ),
        ]
      : []),
    RELEASE_FOOTER,
  ];

  return `${content.join("\n\n")}\n`;
}
