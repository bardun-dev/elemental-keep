// Quality gate every agent runs before finishing:  node tools/check.mjs
// 1. Every src file parses.  2. No Phaser 3-only APIs.  3. No external assets.
// 4. Every src file is listed in index.html.  5. No Escape key bindings.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p);
  }
})(join(root, 'src'));

const banned = [
  /\bpreFX\b/, /\bpostFX\b/, /\bsetPipeline\b/, /\bpipelines?\b/i, /\bsetMask\b/,
  /\bBitmapMask\b/, /Geom\.Point\b/, /\bsetTintFill\b/,
  /\bthis\.load\.(image|audio|spritesheet|atlas)\b/, /https?:\/\//,
  /['"]esc(ape)?['"]/i, /KeyCodes\.ESC/
];

const index = readFileSync(join(root, 'index.html'), 'utf8');
let problems = 0;
for (const f of files) {
  const rel = relative(root, f).replace(/\\/g, '/');
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { problems++; console.error(`SYNTAX  ${rel}\n${e.stderr}`); }
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (line.trim().startsWith('//')) return;
    for (const re of banned) if (re.test(line)) { problems++; console.error(`BANNED  ${rel}:${i + 1}  ${re}  ->  ${line.trim()}`); }
  });
  if (!index.includes(`src="${rel}"`)) { problems++; console.error(`MISSING ${rel} is not loaded by index.html`); }
}
console.log(problems ? `\n${problems} problem(s).` : `OK: ${files.length} files checked.`);
process.exit(problems ? 1 : 0);
