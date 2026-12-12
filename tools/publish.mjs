// Copy the single-file game build to the repository root so index.html keeps
// working from file:// with no server.
import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const src = resolve(root, 'dist/game.html');
const out = resolve(root, 'index.html');
if (!existsSync(src)) {
  console.error('build output missing:', src);
  process.exit(1);
}
copyFileSync(src, out);
console.log('published', out);
