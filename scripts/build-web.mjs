// Builds the browser version of the game into dist/, ready for GitHub Pages:
//   node scripts/build-web.mjs /Trinkspiel
// The argument is the folder of the page, leave it out for the root of a domain.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const baseUrl = process.argv[2] ?? '';
const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const appJson = join(root, 'app.json');

// The folder belongs to this build only, the phone apps do without it.
const original = readFileSync(appJson, 'utf8');
const config = JSON.parse(original);
config.expo.experiments = { ...config.expo.experiments, baseUrl };
writeFileSync(appJson, JSON.stringify(config, null, 2));
try {
  const cli = join(root, 'node_modules', 'expo', 'bin', 'cli');
  execFileSync(process.execPath, [cli, 'export', '--platform', 'web', '--clear'], {
    cwd: root,
    stdio: 'inherit',
  });
} finally {
  writeFileSync(appJson, original);
}

// Without this file GitHub Pages leaves out folders that start with an underscore.
writeFileSync(join(dist, '.nojekyll'), '');

// The service worker keeps a copy of all files, so the game also starts without a connection.
const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
  .map((entry) => join(entry.parentPath, entry.name))
  .filter((file) => !file.endsWith('metadata.json'))
  .sort();
const hash = createHash('sha256');
for (const file of files) hash.update(file.slice(dist.length)).update(readFileSync(file));
const urls = files.map((file) => encodeURI(file.slice(dist.length + 1).replaceAll('\\', '/')));

const worker = (prefix, version, paths) => {
  const own = caches.open(prefix + version);
  const saved = (request) => own.then((cache) => cache.match(request));

  self.addEventListener('install', (event) => {
    const requests = paths.map((path) => new Request(path, path === 'index.html' ? { cache: 'reload' } : {}));
    event.waitUntil(own.then((cache) => cache.addAll(requests)));
  });

  // Other pages of the same domain share this storage, so only our own old copies go.
  self.addEventListener('activate', (event) => {
    const isOld = (name) => name.startsWith(prefix) && name !== prefix + version;
    const removeOld = (names) => Promise.all(names.filter(isOld).map((name) => caches.delete(name)));
    event.waitUntil(caches.keys().then(removeOld));
  });

  self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;
    event.respondWith(
      request.mode === 'navigate'
        ? fetch(request).catch(() => saved('index.html'))
        : saved(request).then((copy) => copy ?? fetch(request)),
    );
  });
};
const version = hash.digest('hex').slice(0, 12);
const args = ['chillig-trinken-', version, urls].map((arg) => JSON.stringify(arg, null, 2)).join(', ');
writeFileSync(join(dist, 'sw.js'), `(${worker})(${args});\n`);

const page = join(dist, 'index.html');
const register = `<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');</script>`;
writeFileSync(page, readFileSync(page, 'utf8').replace('</body>', `${register}</body>`));
console.log(`${files.length} files, version ${version}`);
