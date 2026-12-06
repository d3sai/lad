// Складає «Figma | код» (і за потреби diff) в одне зображення: node scripts/side.mjs 03-inbox [diff]
import { PNG } from 'pngjs';
import { readFileSync, writeFileSync } from 'node:fs';

const [name, withDiff] = process.argv.slice(2);
const parts = [`design/${name}.png`, `report/compare/${name}.png`];
if (withDiff) parts.push(`report/compare/${name}.diff.png`);
const imgs = parts.map(p => PNG.sync.read(readFileSync(p)));
const gap = 16, w = imgs.reduce((s, i) => s + i.width, 0) + gap * (imgs.length - 1), h = Math.max(...imgs.map(i => i.height));
const out = new PNG({ width: w, height: h });
out.data.fill(255);
let x = 0;
for (const img of imgs) { PNG.bitblt(img, out, 0, 0, img.width, img.height, x, 0); x += img.width + gap; }
writeFileSync(`report/compare/${name}.side.png`, PNG.sync.write(out));
