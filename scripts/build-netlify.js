// Prepare the publish directory and the files bundled with Netlify Server.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const publish = path.join(root, 'public');
const serverPublic = path.join(root, 'netlify', 'server', 'public');

function reset(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copyDir(name, targetRoot) {
  const source = path.join(root, name);
  if (!fs.existsSync(source)) return;
  fs.cpSync(source, path.join(targetRoot, name), { recursive: true });
}

function copyFile(rel, targetRoot) {
  const source = path.join(root, rel);
  if (!fs.existsSync(source)) return;
  const target = path.join(targetRoot, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

reset(publish);
reset(serverPublic);

// Static assets served by Netlify CDN.
for (const dir of ['assets', 'css', 'images', 'js', 'uploads']) copyDir(dir, publish);
copyDir('data', publish);
const publicDb = path.join(publish, 'data', 'db.json');
if (fs.existsSync(publicDb)) fs.rmSync(publicDb);
copyFile('manifest.json', publish);
copyFile('sw.js', publish);

// Files read by the Express app for SSR and admin pages.
for (const file of fs.readdirSync(root)) {
  if (file.endsWith('.html')) copyFile(file, serverPublic);
}
copyFile('admin/index.html', serverPublic);
copyFile('data/products.json', serverPublic);
copyFile('config/seo.json', serverPublic);

console.log('Netlify build files prepared.');
