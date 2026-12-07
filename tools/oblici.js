#!/usr/bin/env node
// Pravi data/oblici.json: za svaku osnovnu reč iz rečnika (data/*.json) njene oblike
// (množina, ženski rod, glagolski oblici), da čitač na klik na „habite“ nađe „habiter“.
//
// Oblici dolaze iz baze Lexique 3.83 (www.lexique.org), licenca CC BY-SA 4.0.
// Baza (~25 MB) se pri prvom pokretanju preuzima u tools/.lexique/ (nije u repozitorijumu).
//
// Pokretanje: node tools/oblici.js   (build.js ga pokreće sam)

const fs = require('fs');
const path = require('path');
const { kljucevi } = require('../js/recnik.js');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const LEX_DIR = path.join(__dirname, '.lexique');
const LEX = path.join(LEX_DIR, 'Lexique383.tsv');
const LEX_URL = 'http://www.lexique.org/databases/Lexique383/Lexique383.tsv';
const IZLAZ = path.join(DATA, 'oblici.json');

function trenutniKljucevi() {
  const ids = JSON.parse(fs.readFileSync(path.join(DATA, 'teme.json'), 'utf8'));
  const set = new Set();
  for (const id of ids) {
    const t = JSON.parse(fs.readFileSync(path.join(DATA, id + '.json'), 'utf8'));
    t.stavke.filter(s => s.tip !== 'dijalog').forEach(s => kljucevi(s.fr).forEach(k => set.add(k)));
  }
  return [...set].sort();
}

// true ako data/oblici.json pokriva tačno trenutne reči iz rečnika
function azurno() {
  try {
    const o = JSON.parse(fs.readFileSync(IZLAZ, 'utf8'));
    return JSON.stringify(o.reci) === JSON.stringify(trenutniKljucevi());
  } catch (e) { return false; }
}

async function obezbediLexique() {
  if (fs.existsSync(LEX)) return;
  console.log('Preuzimam Lexique 3.83 (~25 MB) u tools/.lexique/ …');
  const res = await fetch(LEX_URL);
  if (!res.ok) throw new Error(`preuzimanje nije uspelo (HTTP ${res.status})`);
  fs.mkdirSync(LEX_DIR, { recursive: true });
  fs.writeFileSync(LEX, Buffer.from(await res.arrayBuffer()));
}

async function generisi() {
  await obezbediLexique();
  const lines = fs.readFileSync(LEX, 'utf8').split('\n');
  const H = lines[0].split('\t');
  const iO = H.indexOf('ortho'), iL = H.indexOf('lemme'), iC = H.indexOf('cgram');
  const oblikLeme = new Map(); // lema -> Set(oblik)
  const lemeOblika = new Map(); // oblik -> Set(lema)
  for (let i = 1; i < lines.length; i++) {
    const c = lines[i].split('\t');
    if (c.length < 4 || c[iC] === 'NOM PROPRE') continue;
    const o = c[iO], l = c[iL];
    if (!oblikLeme.has(l)) oblikLeme.set(l, new Set());
    oblikLeme.get(l).add(o);
    if (!lemeOblika.has(o)) lemeOblika.set(o, new Set());
    lemeOblika.get(o).add(l);
  }

  const reci = trenutniKljucevi();
  const oblici = {};
  let bezLeme = 0;
  for (const k of reci) {
    // Ako je reč sama lema, uzimaju se samo njeni oblici (da „marché“ ne povuče oblike glagola „marcher“).
    // Inače (npr. „fraîche“) koristi se lema čiji je to oblik.
    const leme = oblikLeme.has(k) ? [k] : [...(lemeOblika.get(k) || [])];
    if (!leme.length) { bezLeme++; continue; }
    for (const l of leme) {
      for (const f of oblikLeme.get(l) || []) {
        if (f === k) continue;
        (oblici[f] = oblici[f] || []);
        if (!oblici[f].includes(k)) oblici[f].push(k);
      }
    }
  }
  const sortirano = Object.fromEntries(Object.keys(oblici).sort().map(f => [f, oblici[f].sort()]));
  const out = {
    izvor: 'Lexique 3.83, www.lexique.org (B. New, C. Pallier i saradnici)',
    licenca: 'CC BY-SA 4.0 — https://creativecommons.org/licenses/by-sa/4.0/',
    napomena: 'GENERISANO pomoću tools/oblici.js — ne menjati ručno.',
    reci,
    oblici: sortirano,
  };
  fs.writeFileSync(IZLAZ, JSON.stringify(out, null, 1) + '\n');
  return { reci: reci.length, oblika: Object.keys(sortirano).length, bezLeme };
}

module.exports = { generisi, azurno, trenutniKljucevi };

if (require.main === module) {
  generisi().then(r => console.log(`data/oblici.json: ${r.reci} osnovnih reči, ${r.oblika} oblika (${r.bezLeme} reči nisu u Lexique-u)`))
    .catch(e => { console.error('GREŠKA:', e.message); process.exit(1); });
}
