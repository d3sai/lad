// node scripts/measure.mjs '#/welcome' '.app-logo' '.welcome-cta' ...
import { chromium } from '@playwright/test';
const [hash, ...sels] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 393, height: 852 }, reducedMotion: 'reduce' });
await p.goto('http://localhost:5173/' + hash);
await p.addStyleTag({ content: ':root{--safe-top:46px;--safe-bottom:34px}' });
await p.evaluate(() => document.fonts.ready);
for (const s of sels) console.log(s, JSON.stringify(await p.$$eval(s, els => els.map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }))));
await b.close();
