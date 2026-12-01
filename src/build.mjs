import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const assets = join(here, '..', 'assets');
const verify = process.argv.includes('--verify');

async function readJson(name) {
  return JSON.parse(await readFile(join(here, name), 'utf8'));
}

const { outputFiles } = await build({
  absWorkingDir: here,
  entryPoints: ['app.js'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'esnext',
  minify: true,
  write: false
});

const cards = await readJson('cards.json');
const tours = await readJson('tours.json');
for (const tour of tours) {
  for (const step of tour.steps) {
    if (!Object.hasOwn(cards, step.region)) {
      throw new Error(`Unknown region "${step.region}" in tour "${tour.id}"`);
    }
  }
}

const data = JSON.stringify({ cards, tours, audioExtension: 'mp3' });
const files = [
  ['atlas-app.js', Buffer.from(outputFiles[0].contents)],
  ['atlas-data.js', Buffer.from(`window.ATLAS_DATA=${data};\r\n`, 'utf8')]
];
for (const [name, expected] of files) {
  const target = join(assets, name);
  if (verify) {
    const actual = await readFile(target);
    if (!actual.equals(expected)) throw new Error(`Source and published ${name} differ`);
    console.log(`Verified ${name} (${actual.length} bytes)`);
  } else {
    await writeFile(target, expected);
    console.log(`Built ${name}`);
  }
}
