// Twin Lanterns — hand-in program (Node 22, standard library only).
// The game itself is the static site under game/ (index.html plus ES modules,
// no build step, no network). This program copies game/ and screenshots/ to
// the output directory and writes dossier.json there with the vendored
// make.fun library, refusing with a readable report when a cap is exceeded.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it:    node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's caps: dossier text budget, at most 4 screenshots of 256 KiB,
// and generous file-count / total-size / path-length limits for game/.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log('dossier.json written to ' + outDir);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(outDir, 'game', caps, err));
  process.exitCode = 1;
}

// ---- refusal reporting: list every cap the entry breaks, not just the first ----

function refusalReport(dir: string, tree: 'game' | 'app', capsIn: DossierCaps, err: Error): string {
  const problems = collectRefusals(dir, tree, capsIn);
  if (problems.length === 0) return 'main.ts: no dossier.json written: ' + err.message;
  const lines = problems.map((p) => '  ' + p);
  return [
    'main.ts: no dossier.json written: buildDossier refuses this entry (' +
      problems.length + (problems.length === 1 ? ' reason' : ' reasons') + '):',
    ...lines,
    '(buildDossier stopped at the first it met: ' + err.message + ')',
  ].join('\n');
}

function collectRefusals(dir: string, tree: 'game' | 'app', capsIn: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const capOf = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (capsIn as unknown as Record<string, number | undefined>)[tree + '_' + k];
  const isDir = (p: string): boolean => {
    try { return lstatSync(p).isDirectory(); } catch { return false; }
  };
  const listing = (p: string, shown: string) => {
    try { return readdirSync(p, { withFileTypes: true }); }
    catch { found.push('dossier: ' + shown + ' cannot be read'); return []; }
  };

  const treeDir = join(dir, tree);
  const maxEntries = capOf('max_files') ?? Infinity;
  const maxBytes = capOf('max_bytes') ?? Infinity;
  const maxPath = capOf('path_max_bytes') ?? GAME_PATH_MAX_BYTES;

  if (!isDir(treeDir)) {
    found.push('dossier: ' + tree + '/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const longPaths: string[] = [];
    const under = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listing(rel === '' ? treeDir : join(treeDir, rel), rel === '' ? tree + '/' : tree + '/' + rel + '/')) {
        const path = rel === '' ? e.name : rel + '/' + e.name;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > maxPath) {
          longPaths.push('dossier cap: ' + tree + '/' + path + ' is a path of ' + n(pathBytes) + ' bytes (max ' + n(maxPath) + ')');
        }
        entries++;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) { dirs.push(path); stack.push(path); }
        else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push('dossier: ' + tree + '/' + path + ' is a symbolic link or special file (' + tree + '/ holds plain files and directories only)');
        if (rel !== '') under.set(top, (under.get(top) ?? 0) + 1);
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) found.push('dossier cap: ... and ' + n(longPaths.length - 5) + ' more paths under ' + tree + '/ over ' + n(maxPath) + ' bytes');
    if (entries > maxEntries) {
      const most = [...under].sort((a, b) => b[1] - a[1]).slice(0, 3)
        .map(([top, count]) => tree + '/' + top + '/ (' + n(count) + ')');
      found.push('dossier cap: ' + tree + '/ has ' + n(entries) + ' files and directories (max ' + n(maxEntries) + '); the most in ' + most.join(', '));
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3)
        .map((f) => tree + '/' + f.path + ' (' + n(f.bytes) + ' bytes)');
      found.push('dossier cap: ' + tree + "/'s files come to " + n(total) + ' bytes (max ' + n(maxBytes) + '); the largest: ' + largest.join(', '));
    }
    const index = files.find((f) => f.path === 'index.html');
    if (dirs.includes('index.html')) found.push('dossier: ' + tree + '/index.html is a directory, not the page');
    else if (index === undefined) found.push('dossier: ' + tree + '/index.html is missing (the page a browser opens, at ' + tree + "/'s root)");
    else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      found.push('dossier cap: ' + tree + '/index.html is ' + n(index.bytes) + ' bytes (max ' + n(INDEX_HTML_MAX_BYTES) + ')');
    }
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(capsIn.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(capsIn.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = listing(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) {
      found.push('dossier cap: screenshots/ has ' + n(shots.length) + ' files (max ' + n(maxShots) + '): ' + shots.join(', '));
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push('dossier: screenshots/' + name + ': a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -');
      }
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) {
        found.push('dossier cap: screenshots/' + name + ' is ' + n(bytes) + ' bytes (max ' + n(maxShotBytes) + ')');
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        found.push('dossier: screenshots/' + name + ' is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)');
      }
    }
  }
  return found;
}
