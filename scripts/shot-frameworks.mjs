// Screenshots each panel of /frameworks/ at desktop and mobile widths, for visual checks.
// Run with the dev server up: node scripts/shot-frameworks.mjs <outDir> [baseUrl]
import { chromium } from 'playwright';

const out = process.argv[2] ?? '.';
const base = process.argv[3] ?? 'http://localhost:4322';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`${base}/frameworks/`, { waitUntil: 'networkidle' });
const panels = await p.$$('.fw .panel');
for (let i = 0; i < panels.length; i++) await panels[i].screenshot({ path: `${out}/panel-${i + 1}.png` });
await p.setViewportSize({ width: 390, height: 844 });
await p.reload({ waitUntil: 'networkidle' });
const m = await p.$$('.fw .panel');
for (const i of [0, 3]) await m[i].screenshot({ path: `${out}/mobile-${i + 1}.png` });
console.log('panels', panels.length, 'errors', errs);
await b.close();
