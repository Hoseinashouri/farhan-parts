// Mobile menu + image loading hardening for Iranian mobile networks.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'public', 'netlify', 'admin'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.html')) files.push(full);
  }
})(root);

let menuAdded = 0;
let lazyAdded = 0;
for (const file of files) {
  let html = fs.readFileSync(file, 'utf8');
  const before = html;

  if (!html.includes('js/menu-toggle.js')) {
    html = html.replace(/<\/body>/i, '  <script src="js/menu-toggle.js"></script>\n</body>');
    if (html !== before) menuAdded++;
  }

  let imgIndex = 0;
  html = html.replace(/<img\b([^>]*)>/gi, (tag, attrs) => {
    imgIndex++;
    // Keep the first image eager (hero/LCP), lazy-load the rest.
    if (imgIndex === 1 || /\bloading\s*=/.test(attrs)) return tag;
    return `<img${attrs} loading="lazy" decoding="async">`;
  });

  if (html !== before) fs.writeFileSync(file, html);
}

const indexPath = path.join(root, 'index.html');
let index = fs.readFileSync(indexPath, 'utf8');
if (!index.includes('rel="preload" as="image"')) {
  index = index.replace(
    /(<link rel="manifest" href="manifest\.json">)/,
    `$1\n  <link rel="preload" as="image" href="images/hero-compressed/brake.jpg" fetchpriority="high">\n  <link rel="preload" as="font" href="css/fonts/vazirmatn-arabic.woff2" type="font/woff2" crossorigin>`
  );
  fs.writeFileSync(indexPath, index);
}

console.log(`Menu added to ${menuAdded} pages; lazy loading applied.`);
