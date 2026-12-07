#!/usr/bin/env node
// Spaja data/*.json u data/podaci.js, koji učitavaju index.html, citac.html i biblioteka.html,
// i data/knjige/katalog.json u data/knjige/katalog.js.
// Zašto: pretraživač ne dozvoljava fetch() lokalnih JSON fajlova kad se
// stranica otvori dvoklikom (file://), a <script src> radi.
//
// Pre spajanja osvežava data/oblici.json (tools/oblici.js) ako se rečnik promenio,
// da se oblici reči ne zaborave posle dodavanja novih reči.
//
// Pokretanje: node tools/build.js

const fs = require('fs');
const path = require('path');
const oblici = require('./oblici.js');

const DATA = path.join(__dirname, '..', 'data');
const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));

(async () => {
  if (oblici.azurno()) {
    console.log('data/oblici.json: ažuran');
  } else {
    try {
      const r = await oblici.generisi();
      console.log(`data/oblici.json: osvežen (${r.reci} osnovnih reči, ${r.oblika} oblika, ${r.bezLeme} nisu u Lexique-u)`);
    } catch (e) {
      console.warn(`UPOZORENJE: data/oblici.json nije osvežen (${e.message}). Koristi se postojeći; provera.js će to prijaviti.`);
    }
  }

  const redosled = read('teme.json');
  const teme = redosled.map(id => read(id + '.json'));
  let obl = {};
  try { obl = read('oblici.json').oblici; } catch (e) { /* nema fajla: čitač radi samo sa tačnim oblicima */ }
  const podaci = { teme, gramatika: read('gramatika.json'), kviz: read('kviz.json'), oblici: obl };

  const out = '// GENERISANO iz data/*.json pomoću tools/build.js — ne menjati ručno.\n' +
    '// Oblici reči: Lexique 3.83 (www.lexique.org), licenca CC BY-SA 4.0.\n' +
    'window.PODACI = ' + JSON.stringify(podaci) + ';\n';
  fs.writeFileSync(path.join(DATA, 'podaci.js'), out);

  const n = teme.reduce((s, t) => s + t.stavke.length, 0);
  console.log(`data/podaci.js: ${teme.length} tema, ${n} stavki, ${(out.length / 1024).toFixed(0)} KB`);

  // Katalog Biblioteke: data/knjige/katalog.json → katalog.js (poglavlja pravi tools/knjige.js)
  const KAT = path.join(DATA, 'knjige', 'katalog.json');
  if (fs.existsSync(KAT)) {
    const katalog = JSON.parse(fs.readFileSync(KAT, 'utf8'));
    fs.writeFileSync(path.join(DATA, 'knjige', 'katalog.js'),
      '// GENERISANO iz data/knjige/katalog.json pomoću tools/build.js — ne menjati ručno.\n' +
      'window.KATALOG = ' + JSON.stringify(katalog) + ';\n');
    console.log(`data/knjige/katalog.js: ${katalog.length} knjiga`);
  }
})();
