import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const htmlFiles = ['index.html', '404.html'];
const html = Object.fromEntries(htmlFiles.map((file) => [file, read(file)]));
const sitemap = read('sitemap.xml');
assert.match(sitemap, /<lastmod>2026-12-06<\/lastmod>/, 'Sitemap lastmod date is not synchronized with the latest page change');

const entrySource = read('app.js');
const engineSource = read('js/scene-engine.js');
const emailSource = read('js/email.js');
const counterSource = read('js/visit-counter.js');
const offlineSource = read('js/offline.js');
const allScriptSource = [entrySource, engineSource, emailSource, counterSource, offlineSource].join('\n');

function localRef(ref) {
  if (!ref || /^(https?:|mailto:|tel:|data:|#|blob:)/.test(ref)) return null;
  const clean = ref.split('?')[0].split('#')[0].replace(/^\.\//, '');
  if (!clean || clean.startsWith('/')) return null;
  return decodeURIComponent(clean);
}

for (const [file, source] of Object.entries(html)) {
  const refs = [...source.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
  for (const ref of refs) {
    const target = localRef(ref);
    if (target) {
      assert.ok(fs.existsSync(path.join(root, target)), `${file} missing resource: ${ref}`);
    }
  }
}

const index = html['index.html'];
for (const selector of [
  'canonical',
  'og:title',
  'og:image',
  'twitter:card',
]) {
  assert.match(index, new RegExp(selector), `Missing SEO metadata: ${selector}`);
}
assert.match(index, /application\/ld\+json/, 'Structured data is missing');
assert.match(index, /"name": "一只落殇"/, 'Structured data author name must remain 一只落殇');
assert.match(index, /"alternateName": "落殇云"/, 'WebSite structured data is missing the alternateName alias');
assert.match(index, /"image": "https:\/\/www\.yizhiluoshang\.cn\/assets\/favicon\.svg"/, 'Person structured data is missing the avatar image field');
assert.match(index, /og:image:type" content="image\/webp"/, 'Dark WebP share cover is missing the image type annotation');

const manifest = JSON.parse(read('manifest.webmanifest'));
const edgeone = JSON.parse(read('edgeone.json'));
const requiredManifestKeys = ['id', 'name', 'short_name', 'start_url', 'display', 'icons', 'share_target', 'shortcuts', 'screenshots'];
for (const key of requiredManifestKeys) {
  assert.ok(Object.prototype.hasOwnProperty.call(manifest, key), `Manifest missing field: ${key}`);
}
for (const icon of manifest.icons) {
  assert.ok(fs.existsSync(path.join(root, icon.src)), `Manifest icon missing: ${icon.src}`);
}
for (const shortcut of manifest.shortcuts) {
  assert.ok(shortcut.url, 'Manifest shortcut is missing a URL');
  for (const icon of shortcut.icons || []) {
    assert.ok(fs.existsSync(path.join(root, icon.src)), `Manifest shortcut icon missing: ${icon.src}`);
  }
}
for (const screenshot of manifest.screenshots) {
  assert.ok(fs.existsSync(path.join(root, screenshot.src)), `Manifest screenshot missing: ${screenshot.src}`);
}
assert.equal(manifest.dir, 'ltr', 'Manifest is missing the text direction configuration');
assert.equal(manifest.orientation, 'portrait-primary', 'Manifest is missing the screen orientation configuration');
assert.equal(manifest.share_target.action, './', 'PWA share entry path is incorrect');
assert.equal(manifest.share_target.method, 'GET', 'PWA share entry method is incorrect');
assert.deepEqual(manifest.share_target.params, { title: 'title', text: 'text', url: 'url' }, 'PWA share parameters are incomplete');

const optimizedImages = ['og-cover.webp', 'icon-192.webp', 'icon-512.webp', 'og-cover-dark.webp'];
for (const file of optimizedImages) {
  assert.ok(fs.existsSync(path.join(root, file)), `Missing optimized image: ${file}`);
}

const swSource = read('sw.js');
const shell = [...swSource.matchAll(/'\.\/([^']+)'/g)].map((match) => match[1]);
for (const file of shell) {
  assert.ok(fs.existsSync(path.join(root, file)), `sw.js missing shell resource: ${file}`);
}
for (const icon of manifest.icons) {
  assert.ok(shell.includes(icon.src), `SW shell does not cache the manifest icon: ${icon.src}`);
}
assert.ok(shell.includes('robots.txt'), 'SW shell does not cache robots.txt');
assert.ok(shell.includes('sitemap.xml'), 'SW shell does not cache sitemap.xml');
for (const file of optimizedImages) {
  assert.ok(shell.includes(file), `SW shell does not cache the optimized image: ${file}`);
}
assert.match(swSource, /caches\.delete\(key\)/, 'SW activation does not clear the old cache');
assert.match(swSource, /caches\.match\(fallback\)/, 'Offline navigation lacks a page fallback cache');
assert.match(swSource, /cacheResponse\(request, response\)/, 'Static resources lack background cache updates');
assert.match(swSource, /Promise\.allSettled/, 'SW shell resources are not cached individually with error tolerance');
assert.match(swSource, /MAX_CACHE_ENTRIES/, 'SW cache lacks an entry limit');
assert.match(swSource, /trimCache/, 'SW cache lacks excess entry eviction logic');
const cacheName = swSource.match(/const CACHE_NAME = '([^']+)'/)[1];
assert.match(cacheName, /^lsyun-shell-v\d+$/, 'Cache name does not follow the version naming convention');
assert.equal(cacheName, 'lsyun-shell-v56', 'SW cache version was not upgraded with this change');

const csp = index.match(/Content-Security-Policy" content="([^"]+)"/)[1];
assert.ok(csp.includes('events.vercount.one'), 'CSP does not include the counter service domain');
assert.ok(csp.includes("object-src 'none'"), 'CSP is missing the object-src restriction');
assert.ok(csp.includes("frame-src 'none'"), 'CSP does not embed frames');
assert.ok(csp.includes("worker-src 'self'"), 'CSP does not restrict Worker origin');
assert.doesNotMatch(csp, /frame-ancestors/, 'The meta CSP should not include browser-ignored frame-ancestors');

const edgeoneHeaders = edgeone.headers.flatMap((group) => group.headers || []);
const hasEdgeoneHeader = (key) => edgeoneHeaders.some((header) => header.key === key);
assert.ok(hasEdgeoneHeader('Referrer-Policy'), 'EdgeOne is missing the Referrer-Policy response header');
assert.ok(hasEdgeoneHeader('Permissions-Policy'), 'EdgeOne is missing the Permissions-Policy response header');
assert.ok(hasEdgeoneHeader('Cache-Control'), 'EdgeOne lacks a static resource cache strategy');
assert.ok(hasEdgeoneHeader('Cross-Origin-Opener-Policy'), 'EdgeOne is missing the cross-origin isolation Opener response header');
assert.ok(hasEdgeoneHeader('Cross-Origin-Resource-Policy'), 'EdgeOne is missing the cross-origin resource isolation response header');

assert.match(index, /<canvas[^>]*aria-hidden="true"/, 'Canvas is missing aria-hidden');
const contactLink = index.match(/<a[^>]*id="contactLink"[^>]*>/)[0];
assert.match(contactLink, /aria-label=/, 'Email contact link is missing an aria-label');
assert.match(contactLink, /data-email-encoded="bHN5dW5AdmlwLnFxLmNvbQ=="/, 'Email contact link is missing the encoded email data attribute');
assert.match(index, /id="email-feedback"[^>]*aria-live="polite"/, 'Email copy feedback lacks an aria-live region');

assert.match(emailSource, /navigator\.clipboard\.writeText/, 'Email copy lacks Clipboard API write logic');
assert.match(emailSource, /document\.execCommand\('copy'\)/, 'Email copy lacks the legacy browser fallback');
assert.match(emailSource, /initEmailCopy\(\)/, 'Email copy interaction is not initialized');
assert.match(emailSource, /window\.location\.href = link\.href/, 'Email copy does not preserve the mail client navigation');
assert.match(engineSource, /motionQuery\.addEventListener\('change', this\.onMotionChange\)/, 'Reduced-motion callback is not bound to the instance method');
assert.match(engineSource, /motionQuery\.removeEventListener\('change', this\.onMotionChange\)/, 'Destroy does not unbind the reduced-motion callback');
assert.match(engineSource, /navigator\.hardwareConcurrency/, 'Particle count is not adjusted by device hardware resources');
assert.match(engineSource, /Number\.isFinite\(navigator\.hardwareConcurrency\)/, 'CPU core count lacks a numeric range fallback');
assert.match(engineSource, /Number\.isFinite\(navigator\.deviceMemory\)/, 'Device memory lacks a numeric range fallback');
assert.match(engineSource, /!this\.rafId/, 'RAF is not null-checked when the page becomes visible, creating a double-loop risk');
assert.match(engineSource, /const touch = event\.touches && event\.touches\[0\];[\s\S]*if \(!touch\) return;/, 'Touch start event lacks an empty-target fallback');
assert.match(engineSource, /dataset\.unavailable = 'true'/, 'Canvas context failure does not write a fallback marker');
assert.match(engineSource, /onTouchMove[\s\S]*const touch = event\.touches && event\.touches\[0\];[\s\S]*if \(!touch\) return;/, 'Touch move event lacks an empty-target fallback');
assert.match(engineSource, /maxEntries/, 'Gradient cache lacks a capacity limit');
assert.match(engineSource, /lastPointerSource/, 'Mouse and touch repeated events are not deduplicated');
assert.match(engineSource, /onUiActivate/, 'Email button lacks a click-effect trigger method');
assert.match(engineSource, /document\.addEventListener\('click', this\.onUiActivate\)/, 'Email button click does not bind a document-level effect listener');
assert.match(engineSource, /onUiActivate[\s\S]*this\.addSplash\(x, y\);/, 'Email button click does not bypass pointer-event cooldown deduplication');
const cssSource = read('styles.css');
assert.match(cssSource, /env\(safe-area-inset-bottom\)/, 'Mobile bottom safe-area style is not included in the stylesheet');
assert.match(cssSource, /\.contact-link:active:focus::before/, 'Pressed black fill does not cover the button focus state');
assert.match(index, /id="offline-status"/, 'The page lacks an offline status element');
assert.match(offlineSource, /initOfflineStatus\(\)/, 'Offline status is not initialized');
assert.match(offlineSource, /addEventListener\('online'/, 'Offline prompt does not listen for network recovery');
assert.match(offlineSource, /addEventListener\('offline'/, 'Offline prompt does not listen for disconnection');

const moduleImports = [...entrySource.matchAll(/from '\.\/js\/([^']+)'/g)].map((match) => match[1]);
for (const moduleFile of ['scene-engine.js', 'email.js', 'visit-counter.js', 'offline.js']) {
  assert.ok(moduleImports.includes(moduleFile), `Entry does not import module: ${moduleFile}`);
}
assert.match(entrySource, /createScene\(\)/, 'Entry does not initialize the scene engine');
assert.match(counterSource, /initVisitCounter\(\)/, 'Visit counter module lacks an initialization entry');

const notFound = html['404.html'];
const notFoundCsp = notFound.match(/Content-Security-Policy" content="([^"]+)"/)[1];
assert.ok(notFoundCsp.includes("frame-src 'none'"), '404 CSP does not forbid embedding frames');
assert.ok(notFoundCsp.includes("worker-src 'self'"), '404 CSP does not restrict Worker origin');
const homeLink = notFound.match(/<a[^>]*class="contact-link"[^>]*>/)[0];
assert.match(homeLink, /href="\.\//, '404 home link path is incorrect');
assert.match(homeLink, /aria-label=/, '404 home link lacks an aria-label');
assert.match(notFound, /theme-color/, '404 page lacks a theme-color metadata');
assert.match(notFound, /Content-Security-Policy/, '404 page lacks a CSP metadata');
assert.match(notFound, /rel="canonical"/, '404 page lacks a canonical link');
assert.match(notFound, /property="og:title"/, '404 page lacks an OG title metadata');
assert.match(notFound, /name="twitter:card"/, '404 page lacks a Twitter card metadata');
assert.match(notFound, /rel="manifest"/, '404 page lacks a Manifest link');
assert.match(notFound, /rel="icon"/, '404 page lacks an icon link');
for (const canvas of [...notFound.matchAll(/<canvas[^>]*>/g)].map((match) => match[0])) {
  assert.match(canvas, /aria-hidden="true"/, '404 animation canvas lacks aria-hidden');
}
assert.match(notFound, /id="offline-status"/, '404 page lacks the offline status area');
assert.match(notFound, /id="email-feedback"[^>]*aria-live="polite"/, '404 page lacks the email feedback accessibility region');
assert.match(notFound, /og-cover-dark\.webp/, '404 page lacks the dark WebP share cover');
assert.match(notFound, /og:image:type" content="image\/webp"/, '404 dark WebP cover lacks the image type annotation');
assert.match(notFound, /app\.js/, '404 page does not load the home animation script');

console.log('test: all static-site checks passed');
