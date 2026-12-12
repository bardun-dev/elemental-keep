// Bundles index.html + every <script src="src/..."> into ONE self-contained HTML file:
//   dist/elemental-keep.html
// Only the Phaser CDN tag stays external. Run:  node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');

let count = 0;
const out = html.replace(/<script src="(src\/[^"]+)"><\/script>/g, (_, path) => {
  count++;
  const code = readFileSync(join(root, path), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script>\n// ===== ${path} =====\n${code}\n</script>`;
});

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'elemental-keep.html'), out);
console.log(`Built dist/elemental-keep.html from ${count} modules (${out.length} bytes).`);
