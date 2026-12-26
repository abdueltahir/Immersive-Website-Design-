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
