// Generates assets/screens-*.svg: real screenshots with a cover/reveal transition between them.
// Every loop starts covered, so the first thing a visitor sees is the reveal.
//   npm i --no-save sharp && node scripts/build-shots.mjs <folder with the screenshots>
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sharp = createRequire(join(process.cwd(), 'noop.js'))('sharp');
const SRC = process.argv[2];
const OUT = join(import.meta.dirname, '..', 'assets');

const W = 1200, H = 576;
const MOMO = ['#a50064', '#e0308f'], NEXUS = ['#2060f0', '#0c2a78', '#5486f5'], BAE = ['#e8636b', '#f7b0a8'];
const P = 4.2, IN = 1; // seconds per screenshot, seconds from closing to the next reveal
const n = (v) => +v.toFixed(3);
const kf = (name, T, steps) => `@keyframes ${name}{${steps.map(([t, css]) => `${n((t / T) * 100)}%{${css}}`).join('')}}`;

/** Screenshot at panel width; anything taller than the panel is scrolled through. */
async function shot(file, crop) {
  const { data, info } = await (crop ? sharp(join(SRC, file)).extract(crop) : sharp(join(SRC, file))).resize({ width: W }).webp({ quality: 76 }).toBuffer({ resolveWithObject: true });
  return { uri: `data:image/webp;base64,${data.toString('base64')}`, h: info.height };
}
/** Phone screenshots standing side by side on a flat panel. */
async function phones(files) {
  const pw = 330, gap = 48, x0 = (W - files.length * pw - (files.length - 1) * gap) / 2, h = 800;
  const layers = await Promise.all(files.map(async (f, i) => ({ input: await sharp(join(SRC, f)).resize({ width: pw }).toBuffer(), left: x0 + i * (pw + gap), top: 42 })));
  const { data } = await sharp({ create: { width: W, height: h, channels: 3, background: MOMO[1] } }).composite(layers).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  return { uri: `data:image/webp;base64,${data.toString('base64')}`, h };
}

/** Moving covers. Each piece rests hidden, closes over the panel, then opens again. */
const piece = (i, attrs, hidden, delay) => {
  const open = [[0, 'transform:none'], [delay, 'transform:none;animation-timing-function:cubic-bezier(.75,0,.2,1)'], [delay + 0.5, hidden]];
  const close = [[P - IN + delay, `${hidden};animation-timing-function:cubic-bezier(.75,0,.2,1)`], [P - IN + delay + 0.5, 'transform:none'], [P, 'transform:none']];
  return [`.c${i}{transform-box:fill-box;transform:${hidden.split(':')[1]};animation:c${i} ${P}s infinite}` + kf(`c${i}`, P, [...open, ...close]), `<rect class="c${i}" ${attrs}/>`];
};
const covers = {
  // MIRA: a gate shuts from above and below
  gate: () => [
    piece(0, `width="${W}" height="${H / 2 + 1}" fill="${MOMO[1]}"`, 'transform:translateY(-101%)', 0.1),
    piece(1, `y="${H / 2}" width="${W}" height="${H / 2}" fill="${MOMO[1]}"`, 'transform:translateY(101%)', 0.1),
    piece(2, `width="${W}" height="${H / 2 + 1}" fill="${MOMO[0]}"`, 'transform:translateY(-101%)', 0),
    piece(3, `y="${H / 2}" width="${W}" height="${H / 2}" fill="${MOMO[0]}"`, 'transform:translateY(101%)', 0),
  ],
  // Nexus: booking slots fill up, then free up
  slots: () => Array.from({ length: 18 }, (_, i) => {
    const q = i % 6, r = Math.floor(i / 6);
    return piece(i, `x="${q * 200}" y="${r * 192}" width="201" height="193" fill="${NEXUS[[0, 0, 1, 0, 2][(q * 2 + r * 3) % 5]]}" style="transform-origin:${r % 2 ? 'right' : 'left'}"`, 'transform:scaleX(0)', n((q + r) * 0.035));
  }),
  // GoWithBae: two halves meet in the middle
  doors: () => [
    piece(0, `width="${W / 2 + 1}" height="${H}" fill="${BAE[0]}"`, 'transform:translateX(-101%)', 0.05),
    piece(1, `x="${W / 2}" width="${W / 2}" height="${H}" fill="${BAE[1]}"`, 'transform:translateX(101%)', 0.05),
  ],
  // Van Gogh: broad strokes painted across
  strokes: () => ['#1d3b7a', '#e0a526', '#12264f', '#2f5fa8', '#e0a526', '#1d3b7a'].map((f, i) =>
    piece(i, `y="${i * 96}" width="${W}" height="97" fill="${f}"`, `transform:translateX(${i % 2 ? '' : '-'}101%)`, i * 0.045)),
};

async function build(name, title, bg, cover, shots) {
  const T = P * shots.length;
  let css = '', body = `<rect width="${W}" height="${H}" fill="${bg}"/>`;
  shots.forEach((s, i) => {
    const t = i * P, dy = Math.min(0, H - s.h);
    const still = dy > -12;
    const a = still ? 'transform:scale(1)' : 'transform:translateY(0)';
    const b = still ? 'transform:scale(1.05)' : `transform:translateY(${dy}px)`;
    // a hard cut, hidden behind the closed cover
    const vis = i === 0 ? [[0, 'opacity:1'], [P - 0.001, 'opacity:1'], [P, 'opacity:0'], [T - 0.001, 'opacity:0'], [T, 'opacity:1']]
      : [[0, 'opacity:0'], [t - 0.001, 'opacity:0'], [t, 'opacity:1'], [t + P - 0.001, 'opacity:1'], ...(t + P < T ? [[t + P, 'opacity:0']] : []), [T, 'opacity:0']];
    css += `.v${i}{opacity:${i ? 0 : 1};animation:v${i} ${T}s linear infinite}.m${i}{transform-origin:${W / 2}px 0;animation:m${i} ${T}s infinite}` +
      kf(`v${i}`, T, vis) +
      kf(`m${i}`, T, [...(t ? [[0, a]] : []), [t + (still ? 0 : 0.9), `${a};animation-timing-function:cubic-bezier(.5,0,.2,1)`], [t + P - (still ? 0 : 0.9), b], [T, b]]);
    body += `<g class="v${i}"><image class="m${i}" width="${W}" height="${s.h}" href="${s.uri}"/></g>`;
  });
  const parts = cover();
  css += parts.map(([c]) => c).join('');
  body += parts.map(([, r]) => r).join('');
  const file = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}"><title>${title}</title><style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${body}</svg>\n`;
  writeFileSync(join(OUT, `screens-${name}.svg`), file);
  console.log(name, Math.round(file.length / 1024) + ' KB');
}

await Promise.all([
  build('mira', 'MoMo MIRA screenshots', MOMO[0], covers.gate, await Promise.all([shot('momo-landing.jpg'), phones(['momo-confirm-safe.jpg', 'momo-confirm-police.jpg', 'momo-cooling.jpg']), shot('momo-admin.jpg')])),
  build('nexus', 'Nexus Sports Center screenshots', NEXUS[0], covers.slots, await Promise.all(['sports-hero.jpg', 'sports-ai-rag.jpg', 'sports-checkin.jpg'].map((f) => shot(f, { left: 0, top: 6, width: 1010, height: 485 })))),
  build('gowithbae', 'GoWithBae screenshots', BAE[0], covers.doors, await Promise.all(['gowithbae-home.jpg', 'gowithbae-trending.jpg'].map((f) => shot(f)))),
  build('vangogh', 'Van Gogh: Starry Night screenshots', '#12264f', covers.strokes, await Promise.all(['vangogh-hero.jpg', 'vangogh-gallery.jpg'].map((f) => shot(f)))),
]);
