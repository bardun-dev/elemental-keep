// recipes.mjs - OWNER: qa-tester. Lists free alternate recipes using the game's own rules. Read-only: never writes.
//   node tools/recipes.mjs                 every compound with free pairs in detail, then those with none
//   node tools/recipes.mjs mirror wheat    the given elements (id or name, any case)
//   node tools/recipes.mjs mud+flame       a pair, for planning a new element: what it makes, or free
//   node tools/recipes.mjs "Hot Spring+Air"  names with spaces work when quoted
// Loads src/config.js, elements.js, custom-elements.js, techtree.js into a headless EL (no browser).
// Sums are multisets (a Tree is Wheat + Air = Air + Aether + Aether + Earth), so pairs must match exactly.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES = ['src/config.js', 'src/elements.js', 'src/custom-elements.js', 'src/techtree.js'];

// Pairs the user rejected for a target. They are listed under Rejected, never under Free.
const REJECTED = [
  { for: 'mirror', pair: ['pollen', 'water'], why: 'user, 2026-12-21' },
  { for: 'mirror', pair: ['moss', 'air'], why: 'user, 2026-12-21' },
  { for: 'electricity', pair: ['splash', 'sand'], why: 'user, 2026-12-21' },
  { for: 'electricity', pair: ['mud', 'flame'], why: 'user, 2026-12-21' },
  { for: 'kelpfarm', pair: ['earth', 'overgrowth'], why: 'user, 2026-12-25' },
  { for: 'lava', pair: ['sand', 'gravel'], why: 'user, 2026-12-26' },
  { for: 'meteorite', pair: ['grass', 'gravel'], why: 'user, 2026-12-26' },
  { for: 'primordiallake', pair: ['sunbeam', 'clay'], why: 'user, 2026-12-27' },
  { for: 'phantomfire', pair: ['flame', 'hotspring'], why: 'user, 2026-12-29' },
  { for: 'hauntedswamp', pair: ['aether', 'hydrogen'], why: 'user, 2026-12-29' },
  { for: 'hauntedswamp', pair: ['splash', 'hotspring'], why: 'user, 2026-12-29' },
  { for: 'underworld', pair: ['fire', 'mirror'], why: 'user, 2026-12-29' },
  { for: 'electrifiedpond', pair: ['splash', 'clay'], why: 'user, 2026-12-31' },
  { for: 'lightning', pair: ['splash', 'glass'], why: 'user, 2026-12-31' },
  { for: 'magnetism', pair: ['splash', 'cactus'], why: 'user, 2026-12-31' },
  { for: 'magnetism', pair: ['grass', 'gas'], why: 'user, 2026-12-31' },
];

// ---- load the game headless -------------------------------------------------
globalThis.window = globalThis;
window.EL = {};
globalThis.localStorage = { getItem() { return null; }, setItem() {} };
for (const f of SOURCES) {
  let src = readFileSync(join(ROOT, f), 'utf8');
  if (src.charCodeAt(0) === 0xfeff) src = src.slice(1);
  (0, eval)(src);
}
const EL = globalThis.EL;

// ---- data -------------------------------------------------------------------
const list = EL.Tech.list();
const els = Object.fromEntries(list.map(d => [d.id, d]));
const ids = list.map(d => d.id);
const norm = s => String(s).trim().toLowerCase();
const name = id => (els[id] && els[id].name) || id;
const pairKey = (a, b) => [a, b].sort().join('+');
const pairsOf = d => [d.recipe, ...(d.alt || [])].filter(p => Array.isArray(p));
const pn = pair => pair.map(name).join(' + ');
// Base elements in the MAIN recipe tree, sorted (multiset).
const sumOf = (id, depth = 0) => (els[id].base || !els[id].recipe || depth > 32)
  ? [id] : els[id].recipe.flatMap(r => sumOf(r, depth + 1)).sort();
const sumKey = id => sumOf(id).join('+');
const isRejected = (T, pair) => REJECTED.find(r => r.for === T && pairKey(...r.pair) === pairKey(...pair));

// pair key -> ids of the elements whose recipe or alt is that pair
const usedBy = new Map();
for (const d of list) for (const p of pairsOf(d)) {
  const k = pairKey(p[0], p[1]);
  if (!usedBy.has(k)) usedBy.set(k, []);
  usedBy.get(k).push(d.id);
}
// base-sum key -> every existing pair (a may equal b) with that sum
const pairsBySum = new Map();
for (let i = 0; i < ids.length; i++) for (let j = i; j < ids.length; j++) {
  const k = [...sumOf(ids[i]), ...sumOf(ids[j])].sort().join('+');
  if (!pairsBySum.has(k)) pairsBySum.set(k, []);
  pairsBySum.get(k).push([ids[i], ids[j]]);
}

// Every Core that can exist: level 2 per base element, then coreUpgrades() level by level (deduped by line).
function buildCores() {
  const out = [], seen = new Set(), queue = [];
  const add = c => { const k = c.line.join('>'); if (seen.has(k)) return; seen.add(k); out.push(c); queue.push(c); };
  for (const id of ids) if (els[id].base) add({ kind: 'core', level: 2, element: id, line: [id] });
  while (queue.length) {
    const c = queue.shift();
    for (const u of EL.Elements.coreUpgrades(c)) {
      add({ kind: 'core', level: c.level + 1, element: u.result, line: [...c.line, u.result] });
    }
  }
  return out;
}
const cores = buildCores();
const coreLabel = c => `level ${c.level} ${name(c.element)}`;
const can = (core, id) => EL.Elements.allowedFor(core, id) === true;

// Keep the lowest Core of each branch; drop higher Cores whose line starts with a kept Core's line.
function branchTops(list) {
  const kept = [];
  for (const c of [...list].sort((x, y) => x.level - y.level)) {
    const under = kept.some(k => k.level < c.level && k.line.every((x, i) => c.line[i] === x));
    if (!under) kept.push(c);
  }
  return [...new Set(kept.map(coreLabel))];
}

// How a player can really make T from a + b. One ingredient is the tower, the other a picked base element or (v59) an
// element tile moved onto it; on the map each must be a tile, or a base element on a tile.
function waysFor(T, [a, b]) {
  const D = EL.ELEMENT_DEFS, F = EL.MAGE_FORMS, base = x => !!els[x].base, out = [];
  const intoTower = x => base(x) || !!D[x].tile;
  if (F[T] && !EL.Elements.tileOnlyPair(a, b) && ((intoTower(a) && F[b]) || (intoTower(b) && F[a]))) out.push('tower');
  if (D[T].tile && ((D[a].tile && D[b].tile) || (base(a) && D[b].tile) || (base(b) && D[a].tile))) out.push('map');
  return out;
}
const DEAD = 'PLAYERS CANNOT MAKE IT: no tower or map route';

// Notes for pair on T: which Cores can make it, new unlocks, level 4/5 ways, tile-only flag.
function notesFor(T, pair) {
  const d = EL.ELEMENT_DEFS[T];
  const before = new Set(cores.filter(c => can(c, T)));   // T's allowance before the pair exists
  const saved = d.alt;
  let works = [];
  d.alt = (saved || []).concat([pair]);                    // temporary, restored in finally
  try {
    works = cores.filter(c => can(c, T) && can(c, pair[0]) && can(c, pair[1]));
  } finally { d.alt = saved; }
  const fresh = works.filter(c => !before.has(c));
  const notes = [], ways = waysFor(T, pair);
  notes.push(ways.length ? 'made in: ' + ways.join(', ') : DEAD);
  const w = branchTops(works);
  notes.push(w.length ? 'works on: ' + w.join(', ') : 'no Core can make it');
  if (fresh.length) notes.push('NEW: also unlocks it on ' + branchTops(fresh).join(', '));
  const lower = (EL.CORE_TYPES_L5 || []).includes(T) ? (EL.CORE_TYPES_L4 || [])
    : (EL.CORE_TYPES_L4 || []).includes(T) ? (EL.CORE_TYPES_L3 || []) : null;
  if (lower && pair.filter(x => els[x].base).length === 1 && pair.some(x => lower.includes(x))) {
    notes.push('NEW: also a new way to that Core');
  }
  if (EL.Elements.tileOnlyPair(pair[0], pair[1])) notes.push('map tiles only');
  return notes;
}

// Everything the report needs for one compound target.
function analyse(T) {
  const ownKeys = new Set(pairsOf(els[T]).map(p => pairKey(p[0], p[1])));
  const a = { T, free: [], rejected: [], taken: [], same: ids.filter(id => id !== T && sumKey(id) === sumKey(T)) };
  for (const pair of pairsBySum.get(sumKey(T)) || []) {
    const [x, y] = pair;
    if (x === T || y === T) continue;
    const k = pairKey(x, y);
    const users = (usedBy.get(k) || []).filter(id => id !== T);
    if (users.length) { a.taken.push({ pair, users }); continue; }
    if (ownKeys.has(k)) continue;                          // T's own recipe or alternate
    const entry = { pair, notes: notesFor(T, pair) };
    const rej = isRejected(T, pair);
    if (rej) a.rejected.push({ ...entry, why: rej.why }); else a.free.push(entry);
  }
  return a;
}

function wrap(items, indent, width = 100) {
  const lines = [];
  let cur = indent;
  items.forEach((s, i) => {
    const piece = s + (i < items.length - 1 ? ', ' : '');
    if (cur.trim() && cur.length + piece.length > width) { lines.push(cur.trimEnd()); cur = indent; }
    cur += piece;
  });
  lines.push(cur);
  return lines;
}

function printTarget(T) {
  const d = els[T], a = analyse(T), out = [];
  out.push(`${name(T)} (${T})  tier ${EL.Tech.tier(T)}`);
  out.push(`  Base sum:   ${sumOf(T).map(name).join(' + ')}`);
  out.push(`  Recipe:     ${pn(d.recipe)}`);
  out.push(`  Alternates: ${(d.alt || []).length ? d.alt.map(pn).join(', ') : 'none'}`);
  for (const p of pairsOf(d)) if (!waysFor(T, p).length) out.push(`  WARNING:    ${pn(p)}: ${DEAD}`);
  if (a.same.length) out.push(`  Shares its base elements with ${a.same.map(name).join(', ')}`);
  out.push('  Free:' + (a.free.length ? '' : ' none'));
  for (const e of a.free) out.push(`    ${pn(e.pair)}`, ...e.notes.map(n => `      ${n}`));
  if (a.rejected.length) out.push('  Rejected:');
  for (const e of a.rejected) out.push(`    ${pn(e.pair)}  (${e.why})`, ...e.notes.map(n => `      ${n}`));
  out.push('  Taken:' + (a.taken.length ? '' : ' none'));
  for (const t of a.taken) out.push(`    ${pn(t.pair)}  makes ${t.users.map(name).join(', ')}`);
  return out.join('\n');
}

// A pair that may not be a recipe yet: what it makes, its base sum, same-sum elements and pairs.
function printPair([x, y]) {
  const k = pairKey(x, y), key = [...sumOf(x), ...sumOf(y)].sort().join('+');
  const makes = ids.filter(T => pairsOf(els[T]).some(p => pairKey(p[0], p[1]) === k));
  const out = [`${pn([x, y])}  (${x}+${y})`];
  out.push(makes.length ? `  Status:     already makes ${makes.map(name).join(', ')}, not free`
    : '  Status:     free (no element uses this pair)');
  if (EL.Elements.tileOnlyPair(x, y)) out.push('  Note:       map tiles only');
  out.push(`  Base sum:   ${key.split('+').map(name).join(' + ')}`);
  const same = ids.filter(T => sumKey(T) === key);
  out.push(`  Same sum:   ${same.length ? same.map(name).join(', ') : 'none'}`);
  out.push('  Other pairs with this sum:');
  const others = (pairsBySum.get(key) || []).filter(p => pairKey(p[0], p[1]) !== k);
  if (!others.length) out.push('    none');
  for (const [a, b] of others) {
    const users = usedBy.get(pairKey(a, b)) || [];
    const rej = users.length ? null : REJECTED.find(r => pairKey(...r.pair) === pairKey(a, b));
    const mark = users.length ? `used by ${users.map(name).join(', ')}`
      : rej ? `free, rejected for ${name(rej.for)}` : 'free';
    out.push(`    ${pn([a, b])}  ${mark}`);
  }
  return out.join('\n');
}

function lev(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return d[b.length];
}

function resolve(text) {
  const t = norm(text);
  return ids.find(id => id === t || norm(name(id)) === t) || null;
}

function suggest(text) {
  const t = norm(text);
  return ids.map(id => [id, Math.min(lev(t, id), lev(t, norm(name(id))))])
    .filter(([, s]) => s <= 3).sort((p, q) => p[1] - q[1]).slice(0, 3).map(([id]) => id);
}

// ---- command line -----------------------------------------------------------
const args = process.argv.slice(2);
if (!args.length) {
  const withFree = [], none = [];
  for (const d of list) {
    if (d.base) continue;
    const a = analyse(d.id);
    (a.free.length || a.rejected.length ? withFree : none).push(d.id);
  }
  console.log(`Compounds with free pairs: ${withFree.length} of ${withFree.length + none.length}\n`);
  for (const id of withFree) console.log(printTarget(id) + '\n');
  console.log(`No free pairs (${none.length}):`);
  console.log(wrap(none.map(name), '  ').join('\n'));
  const dead = list.filter(d => !d.base).flatMap(d => pairsOf(d).filter(p => !waysFor(d.id, p).length)
    .map(p => `${name(d.id)} = ${pn(p)}`));
  if (dead.length) console.log(`\nExisting recipes players cannot make (${dead.length}):\n  ` + dead.join('\n  '));
  process.exit(0);
}

const errors = [], jobs = [];
for (const arg of args) {
  if (arg.includes('+')) {
    const parts = arg.split('+').map(s => s.trim());
    if (parts.length !== 2) { errors.push(`'${arg}': a pair needs exactly two elements, like mud+flame`); continue; }
    const r = parts.map(resolve);
    r.forEach((id, i) => { if (!id) errors.push(unknown(parts[i])); });
    if (r.every(Boolean)) jobs.push({ pair: r });
  } else {
    const id = resolve(arg);
    if (id) jobs.push({ id }); else errors.push(unknown(arg));
  }
}
function unknown(text) {
  const close = suggest(text);
  return `Unknown element '${text}'.` + (close.length ? ` Close ids: ${close.join(', ')}.` : '') +
    ' Run with no arguments to list everything.';
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const blocks = jobs.map(j => {
  if (j.pair) return printPair(j.pair);
  if (els[j.id].base) return `${name(j.id)} (${j.id}) is a base element: it has no recipe to find.`;
  return printTarget(j.id);
});
console.log(blocks.join('\n\n'));
