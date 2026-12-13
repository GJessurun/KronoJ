import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));

export function createUpdaterManifest(releaseTag, repository, signatures) {
  if (!/^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(releaseTag)) {
    throw new Error(`Invalid stable release tag: ${releaseTag}`);
  }
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) {
    throw new Error(`Invalid GitHub repository: ${repository}`);
  }
  if (!signatures.windows || !signatures.linux) {
    throw new Error("Missing signature for a supported updater platform.");
  }

  const windowsAsset = `KronoJ-${releaseTag}-windows-x64-webview-download-setup.exe`;
  const linuxAsset = `KronoJ-${releaseTag}-linux-x64.AppImage`;
  const releaseUrl = `https://github.com/${repository}/releases/download/${encodeURIComponent(releaseTag)}`;

  return {
    version: releaseTag.replace(/^v/, ""),
    notes: "",
    pub_date: new Date().toISOString(),
    platforms: {
      "windows-x86_64": {
        signature: signatures.windows,
        url: `${releaseUrl}/${encodeURIComponent(windowsAsset)}`,
      },
      "linux-x86_64": {
        signature: signatures.linux,
        url: `${releaseUrl}/${encodeURIComponent(linuxAsset)}`,
      },
    },
  };
}

function publishManifest() {
  const releaseTag = process.env.RELEASE_TAG;
  const repository = process.env.GITHUB_REPOSITORY;
  if (!releaseTag || !repository) {
    throw new Error("RELEASE_TAG and GITHUB_REPOSITORY are required.");
  }

  const signatures = {
    windows: readFileSync(
      resolve(
        root,
        "release-assets",
        `KronoJ-${releaseTag}-windows-x64-webview-download-setup.exe.sig`
      ),
      "utf8"
    ).trim(),
    linux: readFileSync(
      resolve(root, "release-assets", `KronoJ-${releaseTag}-linux-x64.AppImage.sig`),
      "utf8"
    ).trim(),
  };
  const manifest = createUpdaterManifest(releaseTag, repository, signatures);
  writeFileSync(
    resolve(root, "release-assets", "latest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    publishManifest();
  } catch (error) {
    console.error(`Impossible de créer le manifeste de mise à jour : ${error.message}`);
    process.exitCode = 1;
  }
}
