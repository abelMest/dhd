// Builds src/data/africa-map.json: SVG paths for African countries, projected once at build time.
// Run: node scripts/make-africa-map.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoMercator, geoPath, geoCentroid } from 'd3-geo';

const require = createRequire(import.meta.url);
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));
const all = feature(topo, topo.objects.countries).features;

// ISO 3166-1 numeric codes of African countries and territories.
const AFRICA = new Set(['012','024','204','072','854','108','132','120','140','148','174','178','180','262','818','226','232','748','231','266','270','288','324','624','384','404','426','430','434','450','454','466','478','480','504','508','516','562','566','646','678','686','690','694','706','710','728','729','834','768','788','800','732','894','716']);
const countries = all.filter(f => AFRICA.has(String(f.id)) || f.properties.name === 'Somaliland');

const W = 560, H = 600;
const projection = geoMercator().fitExtent([[10, 10], [W - 10, H - 10]], { type: 'FeatureCollection', features: countries });
const path = geoPath(projection).digits(1);

const out = countries.map(f => {
  const [x, y] = projection(geoCentroid(f));
  return { id: String(f.id ?? ''), name: f.properties.name, d: path(f), cx: +x.toFixed(1), cy: +y.toFixed(1) };
});
writeFileSync(new URL('../src/data/africa-map.json', import.meta.url), JSON.stringify({ width: W, height: H, countries: out }));
console.log(`${out.length} countries written`);
