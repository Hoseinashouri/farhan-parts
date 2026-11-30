// Replace render-blocking external CSS/JS with local copies.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'public', 'netlify'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.html')) files.push(full);
  }
})(root);

let changed = 0;
for (const file of files) {
  const isAdmin = path.relative(root, file).startsWith('admin' + path.sep);
  const prefix = isAdmin ? '../' : '';
  let html = fs.readFileSync(file, 'utf8');
  const before = html;

  // Swiper CSS: drop preload line, convert noscript/preload fallback to local stylesheet.
  html = html.replace(/^[ \t]*<link rel="preload"[^>]*cdn\.jsdelivr\.net[^\n]*\n/gim, '');
  html = html.replace(/^[ \t]*<noscript><link rel="stylesheet" href="https:\/\/cdn\.jsdelivr\.net[^>]*><\/noscript>[ \t]*$/gim,
    `  <link rel="stylesheet" href="${prefix}css/swiper-bundle.min.css">`);
  html = html.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/swiper@11\/swiper-bundle\.min\.js/g, `${prefix}js/swiper-bundle.min.js`);

  // Vazirmatn font: drop preload line, convert noscript/direct link to local stylesheet.
  html = html.replace(/^[ \t]*<link rel="preload"[^>]*fonts\.googleapis\.com[^\n]*\n/gim, '');
  html = html.replace(/^[ \t]*<noscript><link href="https:\/\/fonts\.googleapis\.com[^>]*><\/noscript>[ \t]*$/gim,
    `  <link rel="stylesheet" href="${prefix}css/vazirmatn.css">`);
  html = html.replace(/^[ \t]*<link href="https:\/\/fonts\.googleapis\.com[^>]*rel="stylesheet">[ \t]*$/gim,
    `  <link href="${prefix}css/vazirmatn.css" rel="stylesheet">`);

  if (html !== before) {
    fs.writeFileSync(file, html);
    changed++;
  }
}
console.log(`Self-hosted assets applied to ${changed} HTML files.`);
