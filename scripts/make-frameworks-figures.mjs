// In-article figures for "Which digital health framework do you need?", in the style of the
// /frameworks/ dashboard and the LinkedIn carousel (navy panel, tab label, Newsreader headline, DHD blue + amber).
// Renders 1456x816 JPEGs to scripts/covers/out/frameworks/, uploads them to Storage and swaps them into the edition.
// Run: node --env-file=.env scripts/make-frameworks-figures.mjs [--no-upload]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ID = 'which-digital-health-framework-do-you-need';
const outDir = path.join(root, 'scripts/covers/out/frameworks');
const font = (p) => pathToFileURL(path.join(root, 'node_modules/@fontsource-variable', p)).href;
const icon = pathToFileURL(path.join(root, '../brand-kit/dhd-icon-pulse-256.png')).href;
const C = { bg: '#071a29', panel: '#0e2c45', line: '#1f4561', ink: '#eaf2f8', ink2: '#a9bccb', blue: '#4fb0e6', amber: '#f5a524', light: '#c9dceb', mid: '#6d8597' };
export const NAMES = JSON.parse(fs.readFileSync(path.join(root, 'scripts/data/framework-names.json'), 'utf8'));

const tools = [{ k: 'Usable tools', n: 7, c: C.blue }, { k: 'Partly', n: 3, c: C.light }, { k: 'Not yet', n: 2, c: C.mid }, { k: 'No tools', n: 6, c: C.amber }];
const R = 150, CIRC = 2 * Math.PI * R;
let off = 0;
const donut = tools.map((t) => { const len = (t.n / 18) * CIRC; const s = `<circle cx="200" cy="200" r="${R}" fill="none" stroke="${t.c}" stroke-width="46" stroke-dasharray="${len - 4} ${CIRC}" stroke-dashoffset="${-off}"/>`; off += len; return s; }).join('');

const fig = (tag, title, body, source) => `<section class="fig"><span class="tab">${tag}</span><h2>${title}</h2><div class="body">${body}</div><footer><span>${source}</span><span class="brand"><img src="${icon}" alt="">Digital Health Digest</span></footer></section>`;

export const FIGS = [
  {
    alt: 'Only 7 of the 18 frameworks come with tools a team can use this week: 7 usable tools, 3 partly, 2 not yet, 6 no tools.',
    html: fig('Ready to use', `Only <span class="b">7 of 18</span> frameworks come with tools a team can use this week`, `
      <div class="split"><svg viewBox="0 0 400 400" class="donut"><g transform="rotate(-90 200 200)">${donut}</g><text x="200" y="200" class="dn">39%</text><text x="200" y="240" class="dk">usable tools</text></svg>
      <ul class="legend">${tools.map((t) => `<li><i style="background:${t.c}"></i><b>${t.n}</b>${t.k}</li>`).join('')}</ul></div>`,
      '"Usable tools": templates, software, code lists or scoring sheets. Share of the 18 frameworks, November 2026.'),
  },
  {
    alt: `The frameworks do not compete; each does one job. 1 Set direction: ${NAMES.jobs[0].join('; ')}. 2 Plan and cost: ${NAMES.jobs[1].join('; ')}. 3 Set the rules and parts: ${NAMES.jobs[2].join('; ')}. 4 Measure: ${NAMES.jobs[3].join('; ')}.`,
    html: fig('The framework map', `The frameworks do not compete. <span class="b">Each does one job.</span>`, `
      <div class="jobs">${['Set direction', 'Plan and cost', 'Set the rules and parts', 'Measure'].map((h, i) => `<div class="job"><span class="jn">${i + 1}</span><b>${h}</b><ul>${NAMES.jobs[i].map((n) => `<li>${n}</li>`).join('')}</ul></div>`).join('')}</div>`,
      'Most countries use only the first stage or two. Planning and costing is the step most often skipped.'),
  },
  {
    alt: 'Three gaps no framework fills yet: approving AI tools (no African process to check an AI tool before it reaches patients); an old toolkit (the most used planning toolkit dates from 2012); tracking use (few frameworks track whether anyone applies them).',
    html: fig('What is missing', `Three gaps <span class="a">no framework fills</span> yet`, `
      <div class="gaps">${[['01', 'Approving AI tools', 'No African process to check an AI tool before it reaches patients.'], ['02', 'An old toolkit', 'The most used planning toolkit dates from 2012.'], ['03', 'Tracking use', 'Few frameworks track whether anyone applies them.']].map(([n, h, t]) => `<div class="gap"><span class="gn">${n}</span><b>${h}</b><p>${t}</p></div>`).join('')}</div>`,
      'From the assessment of 18 digital health frameworks, November 2026.'),
  },
];

const css = `
@font-face { font-family: 'Newsreader'; src: url('${font('newsreader/files/newsreader-latin-wght-normal.woff2')}') format('woff2'); font-weight: 200 800; }
@font-face { font-family: 'Spartan'; src: url('${font('league-spartan/files/league-spartan-latin-wght-normal.woff2')}') format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; padding: 0; } body { background: ${C.bg}; }
.fig { width: 1456px; height: 816px; position: relative; overflow: hidden; padding: 92px 72px 40px; display: flex; flex-direction: column; color: ${C.ink}; font-family: 'Spartan', sans-serif;
  background: radial-gradient(90% 70% at 90% 0%, #123a59 0%, ${C.panel} 45%, ${C.bg} 100%); }
.tab { position: absolute; top: 36px; left: 0; background: ${C.light}; color: ${C.bg}; font-weight: 600; font-size: 22px; padding: 7px 26px 7px 72px; }
h2 { font-family: 'Newsreader', serif; font-weight: 400; font-size: 52px; line-height: 1.12; max-width: 1150px; }
.b { color: ${C.blue}; } .a { color: ${C.amber}; }
.body { flex: 1; display: flex; align-items: center; }
footer { display: flex; justify-content: space-between; align-items: center; font-size: 19px; color: ${C.mid}; border-top: 1px solid ${C.line}; padding-top: 18px; }
.brand { display: flex; align-items: center; gap: 12px; color: ${C.ink2}; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; font-size: 18px; } .brand img { width: 34px; height: 34px; border-radius: 8px; }
.split { display: grid; grid-template-columns: 420px 1fr; gap: 70px; align-items: center; width: 100%; }
.donut { width: 420px; height: 420px; } .dn { font-family: 'Newsreader'; font-size: 88px; fill: ${C.ink}; text-anchor: middle; } .dk { font-family: 'Spartan'; font-size: 26px; fill: ${C.ink2}; text-anchor: middle; }
.legend { list-style: none; display: grid; gap: 26px; font-size: 34px; color: ${C.ink2}; }
.legend i { display: inline-block; width: 24px; height: 24px; border-radius: 50%; margin-right: 18px; vertical-align: -3px; } .legend b { color: ${C.ink}; font-weight: 600; margin-right: 14px; }
.jobs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; width: 100%; }
.job { background: rgba(7,26,41,.55); border: 1px solid ${C.line}; border-radius: 16px; padding: 24px 22px; align-self: stretch; }
.jn { width: 56px; height: 56px; border-radius: 50%; background: ${C.blue}; color: ${C.bg}; font-family: 'Newsreader'; font-size: 34px; display: grid; place-items: center; margin-bottom: 16px; }
.job b { font-size: 28px; font-weight: 600; display: block; margin-bottom: 12px; }
.job ul { list-style: none; display: grid; gap: 10px; } .job li { font-size: 19px; line-height: 1.3; color: ${C.ink2}; padding-left: 16px; position: relative; } .job li::before { content: ''; position: absolute; left: 0; top: 9px; width: 6px; height: 6px; border-radius: 50%; background: ${C.blue}; }
.gaps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; width: 100%; }
.gap { background: rgba(7,26,41,.55); border: 1px solid ${C.line}; border-top: 8px solid ${C.amber}; border-radius: 14px; padding: 30px 30px 34px; }
.gn { font-family: 'Newsreader'; font-size: 64px; color: ${C.amber}; line-height: 1; display: block; margin-bottom: 18px; }
.gap b { font-size: 34px; font-weight: 600; display: block; } .gap p { font-size: 25px; color: ${C.ink2}; margin-top: 12px; line-height: 1.4; }`;

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const pg = await browser.newPage({ viewport: { width: 1456, height: 816 } });
const files = [];
for (let i = 0; i < FIGS.length; i++) {
  // Written to disk and opened as file:// so the local fonts and logo load (setContent pages cannot read files).
  const htmlFile = path.join(outDir, `figure-${i + 1}.html`);
  fs.writeFileSync(htmlFile, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${FIGS[i].html}</body></html>`);
  await pg.goto(pathToFileURL(htmlFile).href, { waitUntil: 'networkidle' });
  await pg.evaluate(() => document.fonts.ready);
  const over = await pg.evaluate(() => { const f = document.querySelector('footer').getBoundingClientRect().top; return [...document.querySelectorAll('.body *')].some((e) => e.getBoundingClientRect().bottom > f - 8); });
  const file = path.join(outDir, `${ID}-${i + 1}.jpg`);
  await (await pg.$('.fig')).screenshot({ path: file, type: 'jpeg', quality: 92 });
  files.push(file);
  console.log(`figure ${i + 1}${over ? ' OVERFLOWS' : ''}`);
}
await browser.close();
if (process.argv.includes('--no-upload')) process.exit(0);

// Upload and swap the three figure images (and their alt text) in the edition body.
const db = createClient(process.env.PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const v = Date.now().toString(36);
const { data: art, error } = await db.from('articles').select('body_md').eq('id', ID).single();
if (error) throw error;
let body = art.body_md;
for (let i = 0; i < files.length; i++) {
  const key = `editions/figures/${ID}-${i + 1}.jpg`;
  const up = await db.storage.from('photos').upload(key, fs.readFileSync(files[i]), { contentType: 'image/jpeg', upsert: true });
  if (up.error) throw up.error;
  const url = `${db.storage.from('photos').getPublicUrl(key).data.publicUrl}?v=${v}`;
  const re = new RegExp(`!\\[[^\\]]*\\]\\([^)]*${ID}-${i + 1}\\.jpg[^)]*\\)`);
  if (!re.test(body)) throw new Error(`figure ${i + 1} not found in body`);
  body = body.replace(re, `![${FIGS[i].alt.replace(/[\[\]]/g, '')}](${url})`);
}
const { error: e2 } = await db.from('articles').update({ body_md: body }).eq('id', ID);
console.log(e2 ? e2.message : 'uploaded and swapped 3 figures');
