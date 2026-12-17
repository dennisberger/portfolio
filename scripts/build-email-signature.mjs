// Builds the email-signature mark: the site's two-colour sun beside the nav
// signature, as SVG masters (docs/email-signature/) and the PNGs
// recipients actually see (public/sig/).
//
// Same artwork as the mail server's "Dennis Berger" brand
// (mail-server/stalwart/branding/build_personal_logo.py): sun from
// public/favicon.svg, wordmark from Nav.astro's .nav__signature, the
// "paper" highlight paths turned into an SVG mask so the knockouts stay
// transparent. Three PNGs, one shown at a time by signature.html:
//   pink  — ink in brand pink #e10074, sun #0075ff / #ff0091. The default:
//           reads on light AND dark, so it is what every client shows unless
//           it tells us its colour scheme (Gmail, classic Outlook, iOS-sent
//           mail without the <style> block).
//   black — ink #15110d. Shown under prefers-color-scheme: light.
//   white — ink #f5f3ef, sun #009bff / #ff4c9e. Under prefers-color-scheme: dark.
// Only a client that evaluates prefers-color-scheme can match either rule,
// and such a client also knows when it is dark, so black never lands on a
// dark background. (Gmail's apps darken mail without telling CSS; they get
// pink.)
//
// The PNG names carry a version. They are served with a year-long immutable
// cache and sent mail points at them forever, so a changed mark gets a new
// name (bump VERSION) and the old files stay in public/sig/.
//
// Run: node scripts/build-email-signature.mjs   (sharp ships with Astro)

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const VERSION = 'v1';
const PNG_WIDTH = 640; // shown at 214 CSS px (signature.html), so 3x

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_OUT = resolve(root, 'docs', 'email-signature');
const PNG_OUT = resolve(root, 'public', 'sig');

const fav = await readFile(resolve(root, 'public', 'favicon.svg'), 'utf8');
const nav = await readFile(resolve(root, 'src', 'components', 'Nav.astro'), 'utf8');

const sig = nav.match(/<svg\s+class="nav__signature"[\s\S]*?<\/svg>/)?.[0];
if (!sig) throw new Error('nav__signature svg not found in Nav.astro');

const rays = [...fav.matchAll(/<polygon class="cls-1"[^>]*\/>/g)].map(m => m[0].replace(' class="cls-1"', '')).join('');
const flames = [...fav.matchAll(/<path class="cls-2"[^>]*\/>/g)].map(m => m[0].replace(' class="cls-2"', '')).join('');
const paths = [...sig.matchAll(/<path[^>]*\/>/g)].map(m => m[0]);
const ink = paths.filter(p => !p.includes('highlight')).join('');
const holes = paths.filter(p => p.includes('highlight')).map(p => p.replace(/\s*class="[^"]*"/, '')).join('');
if (!rays || !flames || !ink || !holes) throw new Error('artwork extraction came back empty');

// Geometry matches the mail-server logo: 432 sun, wordmark at 62% of its height.
const SUN = 432, SIG_W = 487.44, SIG_H = 114.72, GAP = 60;
const s = (SUN * 0.62) / SIG_H;
const W = SUN + GAP + SIG_W * s;
const H = SUN;
const PNG_HEIGHT = Math.round((PNG_WIDTH * H) / W);

const svg = ({ cobalt, fuchsia, inkColour }, size = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(1)} ${H}"${size} role="img" aria-label="Dennis Berger">` +
  `<g fill-rule="evenodd"><g fill="${cobalt}">${rays}</g><g fill="${fuchsia}">${flames}</g></g>` +
  `<g transform="translate(${SUN + GAP} ${((H - SIG_H * s) / 2).toFixed(1)}) scale(${s.toFixed(4)})">` +
  `<mask id="k" maskUnits="userSpaceOnUse" x="0" y="0" width="${SIG_W}" height="${SIG_H}">` +
  `<rect width="${SIG_W}" height="${SIG_H}" fill="#fff"/><g fill="#000">${holes}</g></mask>` +
  `<g fill="${inkColour}" mask="url(#k)">${ink}</g></g></svg>\n`;

const variants = {
  pink: { cobalt: '#0075ff', fuchsia: '#ff0091', inkColour: '#e10074' },
  black: { cobalt: '#0075ff', fuchsia: '#ff0091', inkColour: '#15110d' },
  white: { cobalt: '#009bff', fuchsia: '#ff4c9e', inkColour: '#f5f3ef' },
};

await mkdir(SRC_OUT, { recursive: true });
await mkdir(PNG_OUT, { recursive: true });

for (const [name, colours] of Object.entries(variants)) {
  await writeFile(resolve(SRC_OUT, `signature-${name}.svg`), svg(colours));
  const sized = svg(colours, ` width="${PNG_WIDTH}" height="${PNG_HEIGHT}"`);
  const file = resolve(PNG_OUT, `dennis-berger-${name}-${VERSION}.png`);
  const info = await sharp(Buffer.from(sized))
    .png({ compressionLevel: 9, palette: true, quality: 100, effort: 10 })
    .toFile(file);
  console.log(`${name}: ${info.width}x${info.height}, ${(info.size / 1024).toFixed(1)} KB → public/sig/${file.split('/').pop()}`);
}

// preview.html: signature.html (the file you paste) in four mail panes.
// Images are inlined as data: URIs so it works from disk before deploy.
// "Reports its scheme" panes force the matching rule on (@media all), which is
// what prefers-color-scheme does in Apple Mail; "everyone else" panes drop the
// <style> block, as Gmail and classic Outlook effectively do.
let html = await readFile(resolve(SRC_OUT, 'signature.html'), 'utf8');
for (const name of Object.keys(variants)) {
  const png = await readFile(resolve(PNG_OUT, `dennis-berger-${name}-${VERSION}.png`));
  html = html.replaceAll(`https://dennisberger.me/sig/dennis-berger-${name}-${VERSION}.png`, `data:image/png;base64,${png.toString('base64')}`);
}
const styleBlock = /<style>[\s\S]*?<\/style>/;
const rule = scheme => html.match(new RegExp(`@media \\(prefers-color-scheme: ${scheme}\\) \\{[\\s\\S]*?\\n\\}`))[0];
// Scoped to its own pane: a <style> in the page applies to every pane.
const forced = (scheme, cls) =>
  `<div class="${cls}">${html.replace(styleBlock, `<style>${rule(scheme).replace(/^@media [^{]*\{/, '@media all {').replaceAll('  .db-sig ', `  .${cls} .db-sig `)}</style>`)}</div>`;
const plain = html.replace(styleBlock, '');
const pane = (caption, bg, body) =>
  `<figure><figcaption>${caption}</figcaption><div class="mail" style="background:${bg};color:${bg === '#fff' ? '#1d1d1f' : '#f5f5f7'}">${body}</div></figure>`;
await writeFile(
  resolve(SRC_OUT, 'preview.html'),
  `<!doctype html><meta charset="utf-8"><title>Email signature preview</title>
<style>body{margin:32px;font:14px -apple-system,sans-serif;background:#f2f2f2;color:#333}
h2{font-size:14px;margin:28px 0 10px}.row{display:flex;gap:24px}
figure{margin:0}figcaption{margin-bottom:6px;font-size:12px;opacity:.7}
.mail{width:384px;padding:24px 28px;border:1px solid #ccc;border-radius:8px}</style>
<h1 style="font-size:18px">Email signature (generated by scripts/build-email-signature.mjs)</h1>
<h2>Apple Mail, Bulwark, Outlook for Mac/iOS (clients that report light/dark)</h2>
<div class="row">${pane('Light', '#fff', forced('light', 'force-light'))}${pane('Dark', '#1e1e1e', forced('dark', 'force-dark'))}</div>
<h2>Everyone else: Gmail, classic Outlook, mail sent from the iPhone</h2>
<div class="row">${pane('Light', '#fff', plain)}${pane('Dark', '#1e1e1e', plain)}</div>
`,
);
console.log('preview → docs/email-signature/preview.html');
