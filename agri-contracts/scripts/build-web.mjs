#!/usr/bin/env node
// يبني «النسخة الأونلاين»: مجلد web-dist جاهز للرفع على أي استضافة ثابتة
// (GitHub Pages أو Netlify). نفس ملفات www، ومعها عامل خدمة (sw.js) يحفظ
// كل الملفات على الجهاز فيفتح التطبيق بلا إنترنت بعد أول زيارة.

import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const www = join(root, 'www');
const out = process.argv[2] ? resolve(process.argv[2]) : join(root, 'web-dist');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(www, out, { recursive: true });

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const files = walk(out).map((p) => relative(out, p).split('\\').join('/')).sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(out, f)));
const version = hash.digest('hex').slice(0, 12);

const sw = `// يُولَّد من scripts/build-web.mjs — لا تعدّله يدوياً.
const CACHE = 'uqud-${version}';
const FILES = ${JSON.stringify(['./', ...files], null, 0)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// من المخزن أولاً (يعمل بلا إنترنت)، وإن لم يوجد فمن الشبكة.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit
    || fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
`;
writeFileSync(join(out, 'sw.js'), sw);
writeFileSync(join(out, '.nojekyll'), '');
console.log(`بُنيت النسخة الأونلاين: ${out} (${files.length} ملفاً، الإصدار ${version})`);
