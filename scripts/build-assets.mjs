// Generates the animated SVGs in assets/ (text is outlined, so no web fonts are needed).
//   npm i --no-save opentype.js@1.3.4 @fontsource/archivo simple-icons@11 && node scripts/build-assets.mjs
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(join(process.cwd(), 'noop.js'));
const opentype = require('opentype.js');
const font = (w) => opentype.loadSync(require.resolve(`@fontsource/archivo/files/archivo-latin-${w}-normal.woff`));
const black = font(800);
const bold = font(700);

const OUT = join(import.meta.dirname, '..', 'assets');
mkdirSync(OUT, { recursive: true });

const ORANGE = '#ff4f00';
const INK = '#121212';
const n = (v) => +v.toFixed(2);

/** Outlined glyphs, one <path> per letter. */
function letters(f, text, size, x, y, tracking = 0) {
  const s = size / f.unitsPerEm;
  const glyphs = f.stringToGlyphs(text);
  const out = [];
  glyphs.forEach((g, i) => {
    const d = g.getPath(x, y, size).toPathData(1);
    if (d) out.push(d);
    x += g.advanceWidth * s + tracking * size;
    if (glyphs[i + 1]) x += f.getKerningValue(g, glyphs[i + 1]) * s;
  });
  return { paths: out, end: x - tracking * size };
}
const width = (f, text, size, tr = 0) => letters(f, text, size, 0, 0, tr).end;

/** Keyframes from [seconds, css] pairs over a loop of T seconds. */
const kf = (name, T, steps) =>
  `@keyframes ${name}{${steps.map(([t, css]) => `${n((t / T) * 100)}%{${css}}`).join('')}}`;

const svg = (w, h, title, css, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}"><title>${title}</title><style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${body}</svg>\n`;

/* ---------------------------------------------------------------- hero -- */
{
  const W = 1200, H = 588, PAD = 48, RAIL = 472, DOT = 46;
  const stack = ['React', 'TypeScript', 'Spring Boot', 'Java', 'PostgreSQL'];
  const cw = W / stack.length;
  const homeX = cw * 4.5; // the full stop rests exactly above the last cell
  const TR = -0.045;
  const size = 100 * ((homeX - DOT / 2 - 14 - PAD) / width(black, 'Xuân Sinh', 100, TR));
  const base = 302;
  const hi = letters(bold, "Hi there, I'm", 52, PAD + 4, 92, -0.015);
  const name = letters(black, 'Xuân Sinh', size, PAD, base, TR);
  const sub = letters(bold, 'Java Full-Stack Developer', 52, PAD + 4, 382, -0.015);

  const T = 11;
  const drop = RAIL - base; // full stop -> top edge of the rail
  const at = (i, dy = 0, r = 0) => `transform:translate(${n(cw * (i + 0.5) - homeX)}px,${n(dy)}px) rotate(${r}deg)`;
  const ease = (b) => `;animation-timing-function:cubic-bezier(${b})`;
  const START = 3.4, HOP = 0.5, STAY = 0.42;
  const arrive = stack.map((_, i) => START + i * (HOP + STAY));
  const steps = [
    [0, at(4)],
    [2.2, at(4) + ease('.6,0,.9,.4')],
    [2.5, at(4, drop) + ease('.7,0,.2,1')],
    [START, at(0, drop)],
  ];
  arrive.forEach((t, i) => {
    if (i) {
      steps.push([t - HOP / 2, at(i - 0.5, drop - 22, (i - 0.5) * 90) + ease('.4,0,.8,.6')]);
      steps.push([t, at(i, drop, i * 90)]);
    }
    if (i < 4) steps.push([t + STAY, at(i, drop, i * 90) + ease('.2,.4,.6,1')]);
  });
  const up = arrive[4] + STAY;
  steps.push([up, at(4, drop, 360) + ease('.2,.7,.3,1')], [up + 0.45, at(4, -26, 360) + ease('.5,0,.8,.5')], [up + 0.65, at(4, 0, 360)], [T, at(4, 0, 360)]);

  let css =
    `.l{animation:rise .8s cubic-bezier(.2,.8,.2,1) backwards}@keyframes rise{from{transform:translateY(${n(size)}px)}}` +
    `.s{animation:wipe .7s .55s cubic-bezier(.7,0,.2,1) backwards}@keyframes wipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}` +
    `.h{animation:wipe .6s .1s cubic-bezier(.7,0,.2,1) backwards}` +
    `.in{animation:land .5s .9s cubic-bezier(.5,0,.8,.5) backwards}@keyframes land{from{transform:translateY(-300px)}}` +
    `.dot{transform-box:fill-box;transform-origin:center;animation:run ${T}s infinite}` +
    `.b{transform:scaleY(0);transform-box:fill-box;transform-origin:top}` +
    kf('run', T, steps);
  let cells = '';
  stack.forEach((label, i) => {
    const s = 35, lw = width(bold, label, s, -0.02);
    const p = letters(bold, label, s, cw * (i + 0.5) - lw / 2, RAIL + 71, -0.02).paths.join('');
    const a = arrive[i], z = a + STAY + 0.12;
    css +=
      `.b${i}{animation:b${i} ${T}s infinite}.t${i}{animation:t${i} ${T}s infinite}` +
      kf(`b${i}`, T, [[0, 'transform:scaleY(0)'], [a - 0.04, 'transform:scaleY(0)'], [a + 0.14, 'transform:scaleY(1)'], [z, 'transform:scaleY(1)'], [z + 0.35, 'transform:scaleY(0)'], [T, 'transform:scaleY(0)']]) +
      kf(`t${i}`, T, [[0, `fill:${INK}`], [a, `fill:${INK}`], [a + 0.12, `fill:${ORANGE}`], [z + 0.05, `fill:${ORANGE}`], [z + 0.3, `fill:${INK}`], [T, `fill:${INK}`]]);
    cells +=
      (i ? `<path d="M${n(cw * i)} ${RAIL}V${H}" stroke="${INK}" stroke-width="3"/>` : '') +
      `<rect class="b b${i}" x="${n(cw * i)}" y="${RAIL}" width="${n(cw)}" height="${H - RAIL}" fill="${INK}"/>` +
      `<path class="t${i}" d="${p}" fill="${INK}"/>`;
  });
  const body =
    `<clipPath id="c"><rect y="104" width="${W}" height="${base - 100}"/></clipPath>` +
    `<rect width="${W}" height="${H}" fill="${ORANGE}"/>` +
    `<g clip-path="url(#c)" fill="${INK}">${name.paths.map((d, i) => `<path class="l" style="animation-delay:${n(i * 0.05)}s" d="${d}"/>`).join('')}</g>` +
    `<path class="h" d="${hi.paths.join('')}" fill="${INK}"/>` +
    `<path class="s" d="${sub.paths.join('')}" fill="${INK}"/>` +
    `<path d="M0 ${RAIL}H${W}" stroke="${INK}" stroke-width="3"/>${cells}` +
    `<g class="in"><rect class="dot" x="${n(homeX - DOT / 2)}" y="${base - DOT}" width="${DOT}" height="${DOT}" fill="#f3f1ec"/></g>`;
  writeFileSync(join(OUT, 'intro.svg'), svg(W, H, 'Hi there, I&apos;m Xuân Sinh, Java Full-Stack Developer. Core stack: React, TypeScript, Spring Boot, Java, PostgreSQL', css, body));
}

/* ------------------------------------------------------ project scenes -- */
// Each project keeps its own brand colour, so one file works on light and dark pages.
const colors = {
  mira: { bg: '#a50064', ink: '#ffffff', line: '#c9468f', soft: '#bf2f80', hot: '#1d0012' },
  nexus: { bg: '#2060f0', ink: '#0c2a78', line: '#5b8bf6', soft: '#5486f5', hot: '#ffffff' },
  gowithbae: { bg: '#e8636b', ink: '#ffffff', line: '#f5a3a6', soft: '#f08080', hot: '#6d1420' },
  radar: { bg: '#0f6b4c', ink: '#ffffff', line: '#3d8a70', soft: '#2a7e61', hot: '#ffc93c' },
};
const W = 600, H = 280;
const tx = (x, y = 0) => `transform:translate(${n(x)}px,${n(y)}px)`;

/** Transfers pass a checkpoint; the suspicious one is stopped before it goes through. */
function mira(c) {
  const T = 9, Y = 140, S = 44, GATE = 380, v = 210;
  const from = -S - 6, to = W + 6;
  const go = (t0) => [[0, tx(from)], [t0, tx(from)], [t0 + (to - from) / v, tx(to)], [T, tx(to)]];
  const stopX = GATE - S - 12, t0 = 2.5, hit = t0 + (stopX - from) / v;
  const bad = [[0, tx(from)], [t0, tx(from)], [hit, tx(stopX)]];
  [-9, 7, -5, 3, 0].forEach((dx, i) => bad.push([hit + 0.08 * (i + 1), tx(stopX + dx)]));
  bad.push([hit + 1.3, tx(stopX) + ';opacity:1;animation-timing-function:cubic-bezier(.6,0,.9,.4)'], [hit + 1.8, tx(stopX, 170) + ';opacity:1'], [T, tx(stopX, 170)]);
  const shut = hit - 0.35, open = hit + 1.75;
  const gate = (d) => [[0, tx(0)], [shut, tx(0)], [shut + 0.18, tx(0, d)], [open, tx(0, d)], [open + 0.25, tx(0)], [T, tx(0)]];
  const flash = [[0, `fill:${c.ink}`], [shut + 0.1, `fill:${c.ink}`], [shut + 0.2, `fill:${c.hot}`], [open, `fill:${c.hot}`], [open + 0.2, `fill:${c.ink}`], [T, `fill:${c.ink}`]];
  const good = [0, 1.15, 5.6];
  const css =
    good.map((t, i) => `.g${i}{animation:g${i} ${T}s linear infinite}` + kf(`g${i}`, T, go(t))).join('') +
    `.bad{animation:bad ${T}s linear infinite}.up{animation:up ${T}s infinite}.dn{animation:dn ${T}s infinite}.fl{animation:fl ${T}s infinite}` +
    kf('bad', T, bad) + kf('up', T, gate(32)) + kf('dn', T, gate(-32)) + kf('fl', T, flash);
  const rest = [60, 160, 470];
  return [css,
    `<path d="M0 ${Y}H${W}" stroke="${c.line}" stroke-width="2"/>` +
    good.map((_, i) => `<rect class="g${i}" y="${Y - S / 2}" width="${S}" height="${S}" fill="${c.ink}" style="transform:translate(${rest[i]}px)"/>`).join('') +
    `<rect class="bad" y="${Y - S / 2}" width="${S}" height="${S}" fill="${c.hot}" style="transform:translate(${stopX}px)"/>` +
    `<g class="fl" fill="${c.ink}"><rect class="up" x="${GATE}" y="-40" width="14" height="${Y - 32 + 40}"/><rect class="dn" x="${GATE}" y="${Y + 32}" width="14" height="${H - Y}"/></g>`];
}

/** A coach/room/member lock tries each slot and only settles where all three are free. */
function nexus(c) {
  const T = 7.5, CW = 80, CH = 60, X = 60, Y0 = 50, G = 8;
  const busy = [[0, 0], [0, 2], [1, 1], [2, 0], [4, 2], [5, 1], [5, 0]];
  const FREE = 3;
  const steps = [[0, tx(0)]];
  let t = 0.5;
  for (let i = 0; i < FREE; i++) {
    const x = i * CW;
    [-7, 6, -4, 0].forEach((dx, k) => steps.push([t + 0.09 * (k + 1), tx(x + dx)]));
    t += 0.75;
    steps.push([t, tx(x) + ';animation-timing-function:cubic-bezier(.7,0,.2,1)']);
    t += 0.4;
    steps.push([t, tx(x + CW)]);
  }
  const lock = t + 0.15;
  steps.push([6.9, tx(FREE * CW) + ';opacity:1'], [7.15, tx(FREE * CW) + ';opacity:0'], [7.2, tx(0) + ';opacity:0'], [T, tx(0) + ';opacity:1']);
  let css = `.k{animation:k ${T}s infinite}` + kf('k', T, steps);
  let grid = '';
  for (let r = 0; r < 3; r++)
    for (let q = 0; q < 6; q++) {
      const on = busy.some(([a, b]) => a === q && b === r);
      grid += `<rect x="${X + q * CW + G / 2}" y="${Y0 + r * CH + G / 2}" width="${CW - G}" height="${CH - G}" fill="${on ? c.ink : c.soft}"/>`;
    }
  for (let r = 0; r < 3; r++) {
    const a = lock + r * 0.16;
    css += `.f${r}{transform-box:fill-box;transform-origin:left;animation:f${r} ${T}s infinite}` +
      kf(`f${r}`, T, [[0, 'transform:scaleX(0)'], [a, 'transform:scaleX(0);animation-timing-function:cubic-bezier(.2,.8,.2,1)'], [a + 0.35, 'transform:scaleX(1);opacity:1'], [6.9, 'transform:scaleX(1);opacity:1'], [7.15, 'transform:scaleX(1);opacity:0'], [T, 'transform:scaleX(0);opacity:0']]);
    grid += `<rect class="f${r}" x="${X + FREE * CW + G / 2}" y="${Y0 + r * CH + G / 2}" width="${CW - G}" height="${CH - G}" fill="${c.hot}"/>`;
  }
  return [css, grid + `<rect class="k" x="${X}" y="${Y0}" width="${CW}" height="${CH * 3}" fill="none" stroke="${c.hot}" stroke-width="6" style="transform:translate(${FREE * CW}px)"/>`];
}

/** One contract in the middle writes the same line into both codebases. */
function bae(c) {
  const T = 7, bw = 140, bh = 168, y = 56;
  const cols = [30, 230, 430];
  const lens = [84, 104, 64, 92];
  let css = `.w{transform-box:fill-box}.p{opacity:0}`;
  let out = `<path d="M${cols[0] + bw} 140H${cols[1]}M${cols[1] + bw} 140H${cols[2]}" stroke="${c.line}" stroke-width="2"/>`;
  cols.forEach((x, i) => {
    out += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${i === 1 ? c.ink : c.bg}" stroke="${c.ink}" stroke-width="3"/>`;
  });
  lens.forEach((len, i) => {
    const ly = y + 30 + i * 32, t = 0.4 + i * 1.05;
    css += `.m${i}{animation:m${i} ${T}s infinite}.w${i}{animation:w${i} ${T}s infinite}.pl${i}{animation:pl${i} ${T}s infinite}.pr${i}{animation:pr${i} ${T}s infinite}` +
      kf(`m${i}`, T, [[0, `fill:${c.bg}`], [t, `fill:${c.bg}`], [t + 0.12, `fill:${c.hot}`], [T - 0.4, `fill:${c.hot}`], [T, `fill:${c.bg}`]]) +
      kf(`w${i}`, T, [[0, 'transform:scaleX(0)'], [t + 0.55, 'transform:scaleX(0);animation-timing-function:cubic-bezier(.2,.8,.2,1)'], [t + 0.95, 'transform:scaleX(1);opacity:1'], [T - 0.4, 'transform:scaleX(1);opacity:1'], [T - 0.05, 'transform:scaleX(1);opacity:0'], [T, 'transform:scaleX(0);opacity:0']]) +
      ['l', 'r'].map((s) => {
        const d = s === 'l' ? -78 : 78;
        return kf(`p${s}${i}`, T, [[0, `opacity:0;${tx(0)}`], [t + 0.14, `opacity:0;${tx(0)}`], [t + 0.15, `opacity:1;${tx(0)};animation-timing-function:cubic-bezier(.6,0,.3,1)`], [t + 0.6, `opacity:1;${tx(d)}`], [t + 0.61, `opacity:0;${tx(d)}`], [T, `opacity:0;${tx(0)}`]]);
      }).join('');
    out += `<rect class="m${i}" x="${cols[1] + 18}" y="${ly}" width="${len}" height="12" fill="${c.hot}"/>`;
    [cols[0], cols[2]].forEach((x) => (out += `<rect class="w w${i}" x="${x + 18}" y="${ly}" width="${len}" height="12" fill="${c.ink}"/>`));
    out += `<rect class="p pl${i}" x="${cols[1] - 18}" y="131" width="18" height="18" fill="${c.hot}"/><rect class="p pr${i}" x="${cols[1] + bw}" y="131" width="18" height="18" fill="${c.hot}"/>`;
  });
  return [css, out];
}

/** The sweep finds four sources; each hit becomes a line of the digest. */
function radar(c) {
  const T = 6, cx = 170, cy = 140, R = 112;
  const hits = [[50, 82], [130, 58], [215, 88], [300, 66]];
  const lens = [190, 150, 176, 120];
  const rad = (a) => ((a - 90) * Math.PI) / 180;
  const pt = (a, r) => [n(cx + r * Math.cos(rad(a))), n(cy + r * Math.sin(rad(a)))];
  let css = `.sw{transform-origin:${cx}px ${cy}px;animation:sw ${T}s linear infinite}@keyframes sw{to{transform:rotate(360deg)}}.d,.li{transform-box:fill-box}.d{transform-origin:center}`;
  let out = [R, R * 0.66, R * 0.33].map((r) => `<circle cx="${cx}" cy="${cy}" r="${n(r)}" fill="none" stroke="${c.line}" stroke-width="2"/>`).join('');
  const [ax, ay] = pt(-46, R), [bx, by] = pt(0, R);
  out += `<g class="sw"><path d="M${cx} ${cy}L${ax} ${ay}A${R} ${R} 0 0 1 ${bx} ${by}Z" fill="${c.hot}" opacity=".16"/><path d="M${cx} ${cy}L${bx} ${by}" stroke="${c.hot}" stroke-width="4"/></g>`;
  hits.forEach(([a, r], i) => {
    const [x, y] = pt(a, r), t = (a / 360) * T, ly = 62 + i * 44;
    css += `.d${i}{animation:d${i} ${T}s infinite}.l${i}{animation:l${i} ${T}s infinite}` +
      kf(`d${i}`, T, [[0, `fill:${c.ink};transform:scale(1)`], [t, `fill:${c.ink};transform:scale(1)`], [t + 0.12, `fill:${c.hot};transform:scale(1.7)`], [t + 0.5, `fill:${c.hot};transform:scale(1)`], [T - 0.3, `fill:${c.hot};transform:scale(1)`], [T, `fill:${c.ink};transform:scale(1)`]]) +
      kf(`l${i}`, T, [[0, 'transform:scaleX(0);opacity:1'], [t + 0.15, 'transform:scaleX(0);animation-timing-function:cubic-bezier(.2,.8,.2,1)'], [t + 0.7, 'transform:scaleX(1);opacity:1'], [T - 0.35, 'transform:scaleX(1);opacity:1'], [T - 0.05, 'transform:scaleX(1);opacity:0'], [T, 'transform:scaleX(0);opacity:0']]);
    out += `<rect class="d d${i}" x="${n(x - 8)}" y="${n(y - 8)}" width="16" height="16" fill="${c.hot}"/>` +
      `<rect x="350" y="${ly}" width="24" height="24" fill="${c.soft}"/><rect class="li l${i}" x="350" y="${ly}" width="24" height="24" fill="${c.hot}"/>` +
      `<rect class="li l${i}" x="386" y="${ly + 5}" width="${lens[i]}" height="14" fill="${c.ink}"/>`;
  });
  return [css, out];
}

const scenes = {
  mira: [mira, 'Animation: transfers pass a checkpoint and the suspicious one is stopped'],
  nexus: [nexus, 'Animation: a booking skips busy slots and locks the first free one'],
  gowithbae: [bae, 'Animation: one contract writes matching code on both sides'],
  radar: [radar, 'Animation: a radar sweep turns four sources into a digest'],
};
for (const [file, [draw, title]] of Object.entries(scenes)) {
  const c = colors[file];
  const [css, body] = draw(c);
  writeFileSync(join(OUT, `${file}.svg`), svg(W, H, title, css, `<rect width="${W}" height="${H}" fill="${c.bg}"/>${body}`));
}

/* --------------------------------------------------------- tech stack -- */
{
  const icons = require('simple-icons');
  const groups = [
    ['Backend', 1, 'Java:Openjdk:c96f00', 'Spring Boot:Springboot', 'Spring Security:Springsecurity', 'Hibernate:Hibernate', 'Node.js:Nodedotjs', 'Express:Express', 'OpenAPI:Openapiinitiative'],
    ['Frontend', 1, 'TypeScript:Typescript', 'JavaScript:Javascript', 'React:React', 'Next.js:Nextdotjs', 'Redux:Redux', 'Tailwind CSS:Tailwindcss', 'Three.js:Threedotjs'],
    ['Data & AI', 2, 'PostgreSQL:Postgresql', 'MySQL:Mysql', 'SQL Server:Microsoftsqlserver', 'Supabase:Supabase', 'Flyway:Flyway', 'Gemini:Googlegemini'],
    ['Test & DevOps', 1, 'JUnit 5:Junit5', 'Vitest:Vitest', 'Playwright:Playwright', 'SonarQube:Sonarqube', 'Docker:Docker', 'GitHub Actions:Githubactions', 'Git:Git'],
  ];
  const W = 1200, CW = 300, CH = 88, T = 10, I = 38;
  const lum = (h) => { const [r, g, b] = [0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const pages = { light: { bg: 'f3f1ec', ink: '121212', line: 'cfcbc2' }, dark: { bg: '17181a', ink: 'ede9e1', line: '3b3c3e' } };
  for (const [theme, c] of Object.entries(pages)) {
    // every cell starts in its brand colour, then opens to the plain cell
    const css =
      `.f{transform-box:fill-box;transform-origin:right;transform:scaleX(0);animation:f ${T}s var(--d) infinite both}.i,.t{animation:i ${T}s var(--d) infinite both}.i{fill:var(--c)}.t{fill:#${c.ink};animation-name:t}` +
      kf('f', T, [[0, 'transform:scaleX(1)'], [0.35, 'transform:scaleX(1);animation-timing-function:cubic-bezier(.75,0,.2,1)'], [0.9, 'transform:scaleX(0)'], [8.4, 'transform:scaleX(0);animation-timing-function:cubic-bezier(.75,0,.2,1)'], [8.95, 'transform:scaleX(1)'], [T, 'transform:scaleX(1)']]) +
      kf('i', T, [[0, 'fill:var(--w)'], [0.5, 'fill:var(--w)'], [0.75, 'fill:var(--c)'], [8.55, 'fill:var(--c)'], [8.8, 'fill:var(--w)'], [T, 'fill:var(--w)']]) +
      kf('t', T, [[0, 'fill:var(--w)'], [0.5, 'fill:var(--w)'], [0.75, `fill:#${c.ink}`], [8.55, `fill:#${c.ink}`], [8.8, 'fill:var(--w)'], [T, 'fill:var(--w)']]);
    let body = '', labels = '', cell = 0;
    for (const [label, span, ...items] of groups) {
      const lx = (cell % 4) * CW, ly = Math.floor(cell / 4) * CH;
      labels += `<rect x="${lx}" y="${ly}" width="${CW * span}" height="${CH}" fill="${ORANGE}"/><path d="${letters(black, label, 36, lx + 24, ly + 57, -0.025).paths.join('')}" fill="${INK}"/>`;
      cell += span;
      for (const item of items) {
        const [name, key, hex] = item.split(':');
        const icon = icons['si' + key];
        if (!icon) throw new Error('no icon for ' + name);
        const brand = (hex ?? icon.hex).toLowerCase();
        const x = (cell % 4) * CW, row = Math.floor(cell / 4), y = row * CH;
        const logo = contrast(brand, c.bg) < 1.9 ? c.ink : brand; // near-invisible logos fall back to the text colour
        const on = contrast(brand, 'ffffff') < 2 ? '121212' : 'ffffff';
        const size = Math.min(29, (29 * (CW - 24 - I - 14 - 14)) / width(bold, name, 29, -0.015));
        body +=
          `<g style="--c:#${logo};--w:#${on};--d:${n((cell % 4) * 0.09 + row * 0.07)}s"><rect class="f" x="${x}" y="${y}" width="${CW}" height="${CH}" fill="#${brand}"/>` +
          `<path class="i" transform="translate(${x + 24} ${y + (CH - I) / 2}) scale(${n(I / 24)})" d="${icon.path}"/>` +
          `<path class="t" d="${letters(bold, name, size, x + 24 + I + 14, y + CH / 2 + size * 0.35, -0.015).paths.join('')}"/></g>`;
        cell++;
      }
    }
    const H = (cell / 4) * CH;
    const grid = [1, 2, 3].map((q) => `M${q * CW} 0V${H}`).join('') + Array.from({ length: cell / 4 - 1 }, (_, q) => `M0 ${(q + 1) * CH}H${W}`).join('');
    const title = 'Tech stack. ' + groups.map(([l, , ...it]) => `${l}: ${it.map((i) => i.split(':')[0]).join(', ')}`).join('. ').replaceAll('&', '&amp;');
    writeFileSync(join(OUT, `stack-${theme}.svg`), svg(W, H, title, css, `<rect width="${W}" height="${H}" fill="#${c.bg}"/>${body}<path d="${grid}" stroke="#${c.line}" stroke-width="2" fill="none"/>${labels}`));
  }
}
