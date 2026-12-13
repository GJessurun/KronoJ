import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createReleaseNotes } from './release-notes.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const kind = process.argv[2];

function fail(message) {
  console.error(`Release annulée : ${message}`);
  process.exit(1);
}

function git(args, options = {}) {
  return spawnSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: options.capture ? 'pipe' : 'inherit',
  });
}

function gitOutput(args) {
  const result = git(args, { capture: true });
  if (result.status !== 0) {
    fail(
      result.error?.message ||
        result.stderr?.trim() ||
        `git ${args.join(' ')} a échoué.`,
    );
  }
  return result.stdout.trim();
}

if (!['patch', 'minor', 'major'].includes(kind)) {
  fail('indiquez le type de version : npm run release patch|minor|major.');
}

const pendingChanges = gitOutput(['status', '--short', '--untracked-files=all']);
if (pendingChanges) {
  console.log('Ces changements seront inclus automatiquement dans la release :');
  console.log(pendingChanges);
}
const pendingFiles = pendingChanges
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => {
    const statusCode = line.slice(0, 2).trim();
    const path = line.slice(3).split(' -> ').at(-1);
    const status = statusCode === '??' || statusCode.includes('A')
      ? 'nouveau'
      : statusCode.includes('D')
        ? 'supprimé'
        : statusCode.includes('R')
          ? 'renommé'
          : 'modifié';
    return { status, path };
  })
  .filter(({ path }) => Boolean(path));

const branch = gitOutput(['branch', '--show-current']);
if (!branch) {
  fail('impossible de publier depuis un HEAD détaché.');
}

const fetch = git(['fetch', '--tags', 'origin', branch], { capture: true });
if (fetch.status !== 0) {
  fail(
    fetch.error?.message ||
      fetch.stderr?.trim() ||
      `impossible de récupérer origin/${branch}.`,
  );
}

const remoteHead = gitOutput(['rev-parse', 'FETCH_HEAD']);
const remoteIsAncestor = git(['merge-base', '--is-ancestor', remoteHead, 'HEAD'], {
  capture: true,
});
if (remoteIsAncestor.status === 1) {
  const merge = git(['merge', '--no-edit', '--autostash', remoteHead], {
    capture: true,
  });
  if (merge.status !== 0) {
    const mergeInProgress = git(['rev-parse', '--verify', 'MERGE_HEAD'], {
      capture: true,
    });
    let abortError = '';
    if (mergeInProgress.status === 0) {
      const abort = git(['merge', '--abort'], { capture: true });
      if (abort.status !== 0) {
        abortError =
          abort.error?.message ||
          abort.stderr?.trim() ||
          abort.stdout?.trim() ||
          'impossible d’annuler la fusion en cours.';
      }
    }
    fail(
      [
        `impossible d’intégrer origin/${branch} avant la release.`,
        merge.stderr?.trim() || merge.stdout?.trim(),
        abortError,
        'Les changements locaux sont conservés ; résolvez le conflit puis relancez la commande.',
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }
  console.log(`Branche synchronisée avec origin/${branch}.`);
} else if (remoteIsAncestor.status !== 0) {
  fail(
    remoteIsAncestor.stderr?.trim() ||
      'impossible de vérifier l’historique de la branche distante.',
  );
}

const previousTagResult = git(
  ['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*'],
  { capture: true },
);
if (previousTagResult.error) {
  fail(previousTagResult.error.message);
}
if (previousTagResult.status !== 0 && previousTagResult.status !== 128) {
  fail(previousTagResult.stderr?.trim() || 'impossible de trouver le tag de release précédent.');
}
const previousTag =
  previousTagResult.status === 0 ? previousTagResult.stdout.trim() : null;
const commitRange = previousTag ? `${previousTag}..HEAD` : 'HEAD';
const commits = gitOutput([
  'log',
  '--no-merges',
  '--reverse',
  '--format=%h%x09%s',
  commitRange,
])
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => {
    const separator = line.indexOf('\t');
    return {
      hash: line.slice(0, separator),
      subject: line.slice(separator + 1),
    };
  });
if (commits.length === 0 && pendingFiles.length === 0) {
  fail(
    previousTag
      ? `aucun commit depuis ${previousTag} ; ajoutez des commits avant de publier une release.`
      : 'aucun commit à inclure dans la release.',
  );
}

const packagePath = resolve(root, 'package.json');
const lockPath = resolve(root, 'package-lock.json');
const tauriPath = resolve(root, 'src-tauri/tauri.conf.json');
const cargoPath = resolve(root, 'src-tauri/Cargo.toml');
const cargoLockPath = resolve(root, 'src-tauri/Cargo.lock');

const packageJson = JSON.parse(readFileSync(packagePath, 'utf8'));
const lockJson = JSON.parse(readFileSync(lockPath, 'utf8'));
const tauriConfig = JSON.parse(readFileSync(tauriPath, 'utf8'));
const cargoLock = readFileSync(cargoLockPath, 'utf8');
const versionMatch = /^(\d+)\.(\d+)\.(\d+)$/.exec(packageJson.version);

if (!versionMatch) {
  fail(`la version actuelle "${packageJson.version}" n'est pas un semver x.y.z.`);
}
if (!lockJson.packages?.['']) {
  fail('package-lock.json ne contient pas les métadonnées du projet.');
}

let [, major, minor, patch] = versionMatch.map(Number);
if (kind === 'major') {
  major += 1;
  minor = 0;
  patch = 0;
} else if (kind === 'minor') {
  minor += 1;
  patch = 0;
} else {
  patch += 1;
}

const version = `${major}.${minor}.${patch}`;
const tag = `v${version}`;
if (gitOutput(['tag', '--list', tag])) {
  fail(`le tag local ${tag} existe déjà.`);
}
if (gitOutput(['ls-remote', '--tags', '--refs', 'origin', `refs/tags/${tag}`])) {
  fail(`le tag ${tag} existe déjà sur origin.`);
}

const cargoToml = readFileSync(cargoPath, 'utf8');
const packageStart = cargoToml.indexOf('[package]');
const nextSection = cargoToml.indexOf('\n[', packageStart + '[package]'.length);
const packageSection = cargoToml.slice(
  packageStart,
  nextSection === -1 ? cargoToml.length : nextSection,
);
const cargoVersion = /^version\s*=\s*"[^"]+"/m;
if (packageStart === -1 || !cargoVersion.test(packageSection)) {
  fail('impossible de trouver la version du paquet dans src-tauri/Cargo.toml.');
}

const cargoLockVersion = /(\[\[package\]\]\r?\nname = "kronoj"\r?\nversion = ")[^"]+(")/;
if (!cargoLockVersion.test(cargoLock)) {
  fail('impossible de trouver la version du paquet dans src-tauri/Cargo.lock.');
}

packageJson.version = version;
lockJson.version = version;
lockJson.packages[''].version = version;
tauriConfig.version = version;

const updatedCargo = cargoToml.replace(cargoVersion, `version = "${version}"`);
const updatedCargoLock = cargoLock.replace(cargoLockVersion, `$1${version}$2`);
const releaseNotesPath = resolve(root, 'release-notes', `${tag}.md`);
mkdirSync(resolve(root, 'release-notes'), { recursive: true });
writeFileSync(releaseNotesPath, createReleaseNotes(version, commits, pendingFiles));
writeFileSync(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`);
writeFileSync(lockPath, `${JSON.stringify(lockJson, null, 2)}\n`);
writeFileSync(tauriPath, `${JSON.stringify(tauriConfig, null, 2)}\n`);
writeFileSync(cargoPath, updatedCargo);
writeFileSync(cargoLockPath, updatedCargoLock);

const add = git(['add', '--all']);
if (add.status !== 0) {
  fail('git add --all a échoué.');
}

const commit = git(['commit', '-m', `chore: release ${tag}`]);
if (commit.status !== 0) {
  fail('la création du commit a échoué ; les fichiers versionnés sont conservés.');
}

const createTag = git(['tag', '-a', tag, '-m', `Release ${tag}`]);
if (createTag.status !== 0) {
  fail('la création du tag a échoué ; le commit local est conservé.');
}

const push = git([
  'push',
  '--atomic',
  'origin',
  `HEAD:refs/heads/${branch}`,
  `refs/tags/${tag}`,
]);
if (push.status !== 0) {
  fail(`le push atomique a échoué. Le commit et le tag ${tag} restent locaux ; vérifiez le remote puis poussez-les manuellement.`);
}

console.log(`Release ${tag} poussée sur GitHub. Le workflow Actions va compiler les installateurs.`);
