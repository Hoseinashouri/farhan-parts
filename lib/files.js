// Resolve project files both locally and inside Netlify's bundled server.
const fs = require('fs');
const path = require('path');

const candidates = [
  path.resolve(__dirname, '..'),
  path.resolve(__dirname, '..', '..'),
  path.resolve(__dirname, '..', '..', '..'),
  __dirname,
  process.cwd(),
  path.resolve(process.cwd(), 'netlify', 'server', 'public'),
  path.resolve(__dirname, 'netlify', 'server', 'public'),
  path.resolve(__dirname, 'public')
].filter((v, i, arr) => arr.indexOf(v) === i);

function resolvePath(relPath) {
  const rel = String(relPath || '').replace(/^[/\\]+/, '');
  for (const base of candidates) {
    const full = path.resolve(base, rel);
    try {
      if (fs.existsSync(full)) return full;
    } catch {}
  }
  return path.resolve(candidates[0], rel);
}

function exists(relPath) {
  try {
    return fs.existsSync(resolvePath(relPath));
  } catch {
    return false;
  }
}

function readText(relPath, encoding = 'utf8') {
  return fs.readFileSync(resolvePath(relPath), encoding);
}

function readJSON(relPath) {
  return JSON.parse(readText(relPath));
}

module.exports = { resolvePath, exists, readText, readJSON, candidates };
