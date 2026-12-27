// Collects cover art for the study into site/assets/covers/ (b0.jpg, f0.jpg, m0.jpg, ...).
// The titles come from the WIKI list in site/index.html, so that page is the only list to edit.
// Covers already saved for a title are reused, so Wikipedia is only asked about new titles.
// A cover that can't be fetched is left out, and the page shows its drawn cover instead.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const API = process.env.WIKI_API || 'https://en.wikipedia.org/w/api.php';
const CONTACT = process.env.WIKI_CONTACT || 'https://abdueltahir.com';
const HEADERS = { 'User-Agent': `portfolio-cover-fetch/2.0 (${CONTACT})` };
const PAGE = new URL('../site/index.html', import.meta.url);
const DIR = new URL('../site/assets/covers/', import.meta.url);
const MANIFEST = new URL('covers.json', DIR);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function readTitles() {
  const html = readFileSync(PAGE, 'utf8');
  const block = html.match(/var WIKI = (\{[\s\S]*?\n\});/);
  if (!block) throw new Error('No "var WIKI = {...};" list found in site/index.html');
  const wiki = vm.runInNewContext(`(${block[1]})`);
  const titles = {};
  for (const kind of ['books', 'films', 'music']) {
    (wiki[kind] || []).forEach((title, i) => { if (title) titles[kind[0] + i] = title; });
  }
  return titles;
}

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(30000) });
    if (res.ok) return res;
    if (attempt === 4 || (res.status !== 429 && res.status < 500)) throw new Error(`HTTP ${res.status}`);
    const wait = Number(res.headers.get('retry-after')) || 5 * 2 ** attempt;
    await sleep(Math.min(wait, 60) * 1000);
  }
}

async function findImages(titles) {
  // pilicense=any: most covers are non-free images, which this API leaves out by default.
  // 500 is one of Wikimedia's standard thumbnail widths. Other widths are rate limited.
  const query = new URLSearchParams({
    action: 'query', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: 500, pilicense: 'any',
    pilimit: 50, redirects: 1, format: 'json', formatversion: 2, titles: titles.join('|'),
  });
  const { query: found, error } = await (await get(`${API}?${query}`)).json();
  if (error) throw new Error(error.info);
  const alias = new Map([...(found.normalized || []), ...(found.redirects || [])].map((n) => [n.from, n.to]));
  const image = new Map(found.pages.map((p) => [p.title, p.thumbnail?.source]));
  return new Map(titles.map((title) => {
    let t = title;
    for (let i = 0; alias.has(t) && i < 5; i++) t = alias.get(t);
    return [title, image.get(t)];
  }));
}

async function download(titles, images, problems) {
  try {
    for (let i = 0; i < titles.length; i += 50) {
      const batch = titles.slice(i, i + 50);
      for (const [title, url] of await findImages(batch)) {
        if (!url) { problems.push(`${title}: no page or no picture with that exact title`); continue; }
        try {
          const res = await get(url);
          const type = res.headers.get('content-type') || '';
          if (!/^image\/(jpeg|png|webp|gif)/.test(type)) throw new Error(`unexpected type ${type}`);
          images.set(title, Buffer.from(await res.arrayBuffer()));
        } catch (e) { problems.push(`${title}: ${e.message}`); }
        await sleep(500);
      }
    }
  } catch (e) { problems.push(`Wikipedia lookup failed: ${e.message}`); }
}

const titles = readTitles();
mkdirSync(DIR, { recursive: true });
const saved = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
const images = new Map();
for (const [key, title] of Object.entries(saved)) {
  const file = new URL(`${key}.jpg`, DIR);
  if (existsSync(file)) images.set(title, readFileSync(file));
}
const wanted = [...new Set(Object.values(titles))];
const missing = wanted.filter((t) => !images.has(t));
const problems = [];
if (missing.length) await download(missing, images, problems);

// Rewrite the numbered files, so that a reordered list never shows the wrong cover.
for (const name of readdirSync(DIR)) if (/^[bfm]\d+\.jpg$/.test(name)) rmSync(new URL(name, DIR));
const manifest = {};
for (const [key, title] of Object.entries(titles)) {
  if (!images.has(title)) continue;
  writeFileSync(new URL(`${key}.jpg`, DIR), images.get(title));
  manifest[key] = title;
}
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');

const annotate = (level, text) => console.log(process.env.GITHUB_ACTIONS ? `::${level} title=Covers::${text}` : text);
annotate('notice', `${Object.keys(manifest).length} of ${Object.keys(titles).length} covers ready, ${missing.length} looked up`);
if (problems.length) annotate('warning', problems.join('; '));

// ---------------------------------------------------------------------------
// Large covers for the opened view: site/assets/covers/hd/{key}.jpg, about 1080 px wide.
// Wikipedia only keeps small copies of non-free covers, so these come from Apple's
// public iTunes Search API (no key needed): films, albums and Apple Books.
// A title is only used when its name matches and its year or maker matches too.
// The list of ready files is hd/index.json, which the page reads before asking for one.
// ---------------------------------------------------------------------------
const HD = new URL('hd/', DIR), HD_INDEX = new URL('index.json', HD);
const MEDIA = { b: ['ebook', 'ebook'], f: ['movie', ''], m: ['music', 'album'] };
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
function readStudy() {
  const html = readFileSync(PAGE, 'utf8'), m = html.match(/window\.STUDY = (\{[\s\S]*?\n\});/);
  if (!m) return {};
  const study = vm.runInNewContext(`(${m[1]})`), out = {};
  for (const kind of ['books', 'films', 'music']) (study[kind] || []).forEach((it, i) => { out[kind[0] + i] = it; });
  return out;
}
function pick(results, it) {
  const want = norm(it.t).replace(/ ost$/, ''), by = norm(it.a).split(' ').filter((w) => w.length > 2);
  let best = null, bestScore = 0;
  for (const r of results) {
    const name = norm(r.trackName || r.collectionName), maker = norm(r.artistName), year = +(r.releaseDate || '').slice(0, 4);
    if (!name || !(name === want || name.startsWith(want + ' ') || want.startsWith(name + ' ') || name.includes(want))) continue;
    let score = name === want ? 3 : 1;
    if (by.some((w) => maker.includes(w))) score += 3;
    if (year && it.y && Math.abs(year - it.y) <= 1) score += 2;
    if (score > bestScore) { best = r; bestScore = score; }
  }
  return bestScore >= 4 ? best : null; // a name match alone is not enough
}
async function hdCovers() {
  const study = readStudy(), notes = [];
  mkdirSync(HD, { recursive: true });
  const before = existsSync(HD_INDEX) ? JSON.parse(readFileSync(HD_INDEX, 'utf8')) : {};
  const have = new Map(); // title -> image bytes, reused across reorders
  for (const [key, title] of Object.entries(before)) { const f = new URL(`${key}.jpg`, HD); if (existsSync(f)) have.set(title, readFileSync(f)); }
  let asked = 0;
  for (const [key, title] of Object.entries(titles)) {
    if (have.has(title) || !study[key]) continue;
    const it = study[key], [media, entity] = MEDIA[key[0]];
    const q = new URLSearchParams({ term: `${it.t.replace(/ OST$/, '')} ${key[0] === 'f' ? '' : it.a}`.trim(), media, limit: '15', country: 'US' }); if (entity) q.set('entity', entity);
    try {
      asked++; await sleep(3200); // Apple allows about 20 searches a minute
      const res = await fetch(`https://itunes.apple.com/search?${q}`, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const results = (await res.json()).results || [], hit = pick(results, it);
      if (!hit || !hit.artworkUrl100) { notes.push(`${it.t}: no confident match among ${results.length} [${results.slice(0, 3).map((r) => `${r.trackName || r.collectionName} / ${r.artistName} / ${(r.releaseDate || '').slice(0, 4)}`).join('; ')}]`); continue; }
      const url = hit.artworkUrl100.replace(/\/\d+x\d+(bb)?\.(jpg|png|webp)$/, '/1620x1620bb.jpg');
      const img = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(30000) });
      if (!img.ok || !/^image\//.test(img.headers.get('content-type') || '')) throw new Error(`image HTTP ${img.status}`);
      have.set(title, Buffer.from(await img.arrayBuffer()));
    } catch (e) { notes.push(`${it.t}: ${e.message}`); }
  }
  for (const name of readdirSync(HD)) if (/^[bfm]\d+\.jpg$/.test(name)) rmSync(new URL(name, HD));
  const index = {};
  for (const [key, title] of Object.entries(titles)) { if (!have.has(title)) continue; writeFileSync(new URL(`${key}.jpg`, HD), have.get(title)); index[key] = title; }
  writeFileSync(HD_INDEX, JSON.stringify(index, null, 2) + '\n');
  annotate('notice', `${Object.keys(index).length} of ${Object.keys(titles).length} large covers ready, ${asked} looked up`);
  if (notes.length) annotate('warning', 'Large covers: ' + notes.join('; '));
}
await hdCovers();
