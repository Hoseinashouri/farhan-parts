// Lightweight .env loader for local development.
// Netlify injects environment variables directly, so nothing is read there.
const files = require('./files');

let loaded = false;

function loadLocalEnv() {
  if (loaded) return;
  loaded = true;
  if (process.env.NETLIFY === 'true' || process.env.NETLIFY_SERVER === 'true') return;
  if (!files.exists('.env')) return;

  for (const rawLine of files.readText('.env').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

module.exports = { loadLocalEnv };
