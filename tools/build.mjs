// Builds index.html from src/index.html, filling the site index from assets/sites.json
// (a copy of https://nixfred.com/sites.json).
// Refresh the registry:  curl -sL https://nixfred.com/sites.json -o assets/sites.json
// Build:                 node tools/build.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const reg = JSON.parse(readFileSync(join(root, 'assets/sites.json'), 'utf8'));

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Sites the registry has no poster for, but that have a project screenshot on this page.
const projectShots = {
  'blip.technology': 'assets/projects/blip.webp',
  'infomarchy.io': 'assets/projects/infomarchy.webp',
  'cognition-mesh.com': 'assets/projects/cognition-mesh.webp',
  'buildlarry.com': 'assets/projects/buildlarry.webp',
  'myowndatacenter.com': 'assets/projects/my-own-data-center.webp',
  'nixfred.cloud': 'assets/projects/nixnet.webp',
  'graf.nixnet.dev': 'assets/projects/grafana.webp',
  'larry.nixfred.com': 'assets/projects/larry.webp',
  'playsigkill.com': 'assets/projects/sigkill.webp',
  'radio.nixfred.com': 'assets/projects/nixfm.jpg',
};
const poster = (s) => {
  const p = s.media && s.media.poster;
  if (!p) return projectShots[s.host] && existsSync(join(root, projectShots[s.host])) ? projectShots[s.host] : '';
  const local = 'assets/media/' + p.split('/').pop();
  return existsSync(join(root, local)) ? local : '';
};

const live = reg.sites.filter((s) => s.status === 'live');
const groups = new Map(reg.sectionOrder.map((k) => [k, []]));
for (const s of live) {
  if (!groups.has(s.section)) groups.set(s.section, []);
  groups.get(s.section).push(s);
}
for (const list of groups.values()) list.sort((a, b) => (a.weight ?? 99) - (b.weight ?? 99));
const filled = [...groups.entries()].filter(([, l]) => l.length);

// One row of the index.
const row = (s, section) => {
  const img = poster(s);
  const line = (s.desc && (s.desc.line || s.desc.card)) || '';
  const text = [s.title, s.host, s.tag, section, line].join(' ').toLowerCase();
  const thumb = img
    ? `<img src="${esc(img)}" width="168" height="105" alt="" loading="lazy" decoding="async">`
    : `<span class="site__ph" aria-hidden="true">${esc((s.title.match(/[A-Za-z0-9]/) || ['.'])[0].toUpperCase())}</span>`;
  return `            <li class="site" data-section="${slug(section)}" data-text="${esc(text)}">
              <a href="${esc(s.url)}">
                <span class="site__thumb">${thumb}</span>
                <span class="site__main">
                  <span class="site__title">${esc(s.title)}</span>
                  <span class="site__line">${esc(line)}</span>
                  <span class="site__foot"><span class="site__host">${esc(s.host)}</span>${s.tag ? `<span class="site__tag">${esc(s.tag)}</span>` : ''}</span>
                </span>
              </a>
            </li>`;
};

const directory = filled.map(([name, list]) => `        <section class="group" id="${slug(name)}" aria-labelledby="g-${slug(name)}">
          <h3 class="group__h" id="g-${slug(name)}">${esc(name)} <span class="num">${list.length}</span></h3>
          <ul class="sites" role="list">
${list.map((s) => row(s, name)).join('\n')}
          </ul>
        </section>`).join('\n');

const filters = filled.map(([name, list]) =>
  `          <button type="button" aria-pressed="false" data-section="${slug(name)}">${esc(name)} <span class="num">${list.length}</span></button>`).join('\n');

// The reel under the intro: a decorative strip of real screenshots, taken round-robin
// across the sections so it shows the range of the registry rather than one section.
const REEL = 14;
const pools = filled.map(([, list]) => list.filter((s) => s.media && s.media.poster && poster(s)));
const reel = [];
for (let i = 0; reel.length < REEL && pools.some((p) => p[i]); i++) {
  for (const p of pools) if (p[i] && reel.length < REEL) reel.push(p[i]);
}
const reelHtml = reel.map((s) =>
  `          <li><img src="${esc(poster(s))}" width="840" height="525" alt="" decoding="async"></li>`).join('\n');

// Related sites under each thread, and the field guide tiles, pulled from the registry by id.
const byId = new Map(live.map((s) => [s.id, s]));
const pick = (ids) => ids.split(',').map((id) => {
  const s = byId.get(id.trim());
  if (!s) throw new Error(`build: no live site with id "${id}"`);
  return s;
});
const letter = (s) => (s.title.match(/[A-Za-z0-9]/) || ['.'])[0].toUpperCase();
const relItem = (s) => {
  const img = poster(s);
  const thumb = img ? `<img src="${esc(img)}" width="120" height="75" alt="" loading="lazy" decoding="async">` : `<span class="site__ph" aria-hidden="true">${esc(letter(s))}</span>`;
  return `              <li><a href="${esc(s.url)}"><span class="rel__thumb">${thumb}</span><span class="rel__main"><span class="rel__title">${esc(s.title)}</span><span class="rel__line">${esc(s.desc && s.desc.line || '')}</span><span class="rel__host">${esc(s.host)}</span></span></a></li>`;
};
const guideItem = (s) => {
  const img = poster(s);
  const thumb = img ? `<img src="${esc(img)}" width="840" height="525" alt="" loading="lazy" decoding="async">` : `<span class="site__ph" aria-hidden="true">${esc(letter(s))}</span>`;
  const text = (s.desc && (s.desc.card || s.desc.line)) || '';
  return `            <li><a href="${esc(s.url)}"><span class="guide__thumb">${thumb}</span><span class="guide__title">${esc(s.title)}</span><span class="guide__line">${esc(text)}</span><span class="guide__host">${esc(s.host)}</span></a></li>`;
};
const fillLists = (html) => html
  .replace(/\{\{RELATED:([^}]+)\}\}/g, (_, ids) => `            <ul class="rel" role="list">\n${pick(ids).map(relItem).join('\n')}\n            </ul>`)
  .replace(/\{\{GUIDES:([^}]+)\}\}/g, (_, ids) => `          <ul class="guides" role="list">\n${pick(ids).map(guideItem).join('\n')}\n          </ul>`);

const render = (tpl) => fillLists(tpl)
  .replaceAll('{{COUNT}}', String(live.length))
  .replace('{{REEL}}', reelHtml)
  .replace('{{FILTERS}}', filters)
  .replace('{{DIRECTORY}}', directory);

mkdirSync(join(root, 'sites'), { recursive: true });
writeFileSync(join(root, 'index.html'), render(readFileSync(join(root, 'src/index.html'), 'utf8')));
// The catalog lives one folder down, so its generated asset paths step up a level.
writeFileSync(join(root, 'sites/index.html'), render(readFileSync(join(root, 'src/sites.html'), 'utf8')).replaceAll('src="assets/', 'src="../assets/'));
console.log(`index.html + sites/index.html: ${live.length} live sites in ${filled.length} sections, ${live.filter(poster).length} with screenshots, ${reel.length} in the reel`);
