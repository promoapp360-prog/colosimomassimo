'use strict';
// Controllo di pulizia: il progetto non deve contenere nomi, contatti o dati di altri saloni.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Le parole vietate sono scritte spezzate per non far scattare il controllo sul file stesso.
const FORBIDDEN = [
  ['mi', 'rage'], ['gru', 'mo ne', 'vano'], ['gen', 'naro'], ['ad', 'rian'], ['lui', 'sa'], ['za', 'ira'], ['turn', 'over'],
  ['tam', 'maro'], ['505', ' 3568'], ['mirage', 'team06'],
].map(parts => new RegExp(parts.join('').replace(/\s/g, '\\s*'), 'i'));

function* files(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'screenshots', 'backups'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* files(full);
    else yield full;
  }
}

test('nessun riferimento ad altri saloni nel codice, nei dati e nei documenti', () => {
  const root = path.join(__dirname, '..');
  const self = path.join(__dirname, 'no-leftovers.test.js');
  const hits = [];
  for (const file of files(root)) {
    if (file === self || /\.(png|webp|jpg|jpeg|ico|woff2?)$/i.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const re of FORBIDDEN) if (re.test(text) || re.test(path.relative(root, file))) hits.push(`${path.relative(root, file)} ~ ${re}`);
  }
  assert.deepEqual(hits, []);
});
