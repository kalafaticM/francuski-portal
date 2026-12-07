#!/usr/bin/env node
// Provera podataka u data/*.json: šema, dozvoljene vrednosti, duplikati,
// sumnjivi ijekavski oblici i da li je data/podaci.js ažuran.
//
// Pokretanje: node tools/provera.js
// Izlazni kod 1 ako postoji ijedna GREŠKA (upozorenja ne prekidaju).

const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '..', 'data');
const TIPOVI = ['reč', 'izraz', 'dijalog'];
const NIVOI = ['A1', 'A2', 'B1', 'B2'];
const IZVORI = ['portal', 'autor', 'lingua', 'gutenberg', 'infobooks'];
const POLJA_STAVKE = ['fr', 'sr', 'tip', 'nivo', 'napomena', 'primer', 'situacija', 'odeljak', 'govornik', 'strana', 'proveri', 'izvor'];
const POLJA_TEME = ['id', 'naslov', 'ikona', 'opis', 'stavke', 'situacije'];
// Česti ijekavski oblici; tekst mora biti na ekavici.
const IJEKAVICA = /\b(lijep|mlijek|bijel|vrijem|mjest|gdje|dje[cl]|dijete|cvijet|rijek|rječ|riječ|vjer|svijet|snijeg|poslije|prije|osjeć|sjed|cijen|cijel|mjesec|mjer|pjes|vjet|nijem|hljeb|sjever|sjen|tijel|bijeg|uvijek|nedjelj|djevoj|zvijezd|vijest|tješ|bolje?sni?k|pjeva|lijek)/i;

const greske = [], upozorenja = [];
const G = (m) => greske.push(m), U = (m) => upozorenja.push(m);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’]/g, "'").replace(/\s+/g, ' ').trim();

let redosled;
try { redosled = JSON.parse(fs.readFileSync(path.join(DATA, 'teme.json'), 'utf8')); }
catch (e) { G('teme.json: ' + e.message); redosled = []; }

const poFr = new Map(); // norm(fr) -> [tema]
let ukupno = 0, zaProveru = 0;

for (const id of redosled) {
  const f = id + '.json';
  let t;
  try { t = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); }
  catch (e) { G(`${f}: ne može da se pročita (${e.message})`); continue; }

  if (t.id !== id) G(`${f}: id „${t.id}“ ne odgovara imenu fajla`);
  for (const k of ['naslov', 'ikona', 'opis']) if (typeof t[k] !== 'string' || !t[k]) G(`${f}: nedostaje „${k}“`);
  for (const k of Object.keys(t)) if (!POLJA_TEME.includes(k)) G(`${f}: nepoznato polje teme „${k}“`);
  if (!Array.isArray(t.stavke)) { G(`${f}: „stavke“ nije niz`); continue; }

  const sit = t.situacije || {};
  const odeljci = {};
  for (const [sid, s] of Object.entries(sit)) {
    odeljci[sid] = new Set();
    for (const k of ['naslov', 'ikona', 'opis']) if (!s[k]) G(`${f}: situacija ${sid} nema „${k}“`);
    if (!Array.isArray(s.raspored)) { G(`${f}: situacija ${sid} nema raspored`); continue; }
    s.raspored.flatMap(r => r.red || [r]).forEach(k => {
      odeljci[sid].add(k.odeljak);
      if (!['dijalog', 'fraze', 'pojmovi', 'zasto', 'greske'].includes(k.vrsta)) G(`${f}: ${sid}/${k.odeljak} nepoznata vrsta „${k.vrsta}“`);
      if (k.vrsta === 'zasto' && !(s.zasto && s.zasto[k.odeljak])) G(`${f}: ${sid}/${k.odeljak} nema sadržaj „zasto“`);
      if (k.vrsta === 'greske' && !(s.greske && s.greske[k.odeljak])) G(`${f}: ${sid}/${k.odeljak} nema sadržaj „greske“`);
    });
    for (const z of Object.values(s.zasto || {}).flat()) if (IJEKAVICA.test(z.replace(/<[^>]+>/g, ''))) U(`${f}: ${sid} „zasto“ — moguća ijekavica: ${z.slice(0, 60)}`);
    for (const g of Object.values(s.greske || {}).flat()) if (IJEKAVICA.test(g.objasnjenje.replace(/<[^>]+>/g, ''))) U(`${f}: ${sid} greška — moguća ijekavica: ${g.objasnjenje.slice(0, 60)}`);
  }

  const lokalno = new Map();
  t.stavke.forEach((s, i) => {
    const gde = `${f} #${i + 1} (${s.fr || '?'})`;
    ukupno++;
    for (const k of Object.keys(s)) if (!POLJA_STAVKE.includes(k)) G(`${gde}: nepoznato polje „${k}“`);
    if (typeof s.fr !== 'string' || !s.fr.trim()) G(`${gde}: prazno „fr“`);
    if (typeof s.sr !== 'string' || !s.sr.trim()) G(`${gde}: prazno „sr“`);
    if (!TIPOVI.includes(s.tip)) G(`${gde}: tip mora biti ${TIPOVI.join('/')}`);
    if (!NIVOI.includes(s.nivo)) G(`${gde}: nivo mora biti ${NIVOI.join('/')}`);
    if (s.napomena !== undefined && typeof s.napomena !== 'string') G(`${gde}: „napomena“ mora biti tekst`);
    if (s.primer !== undefined && (typeof s.primer !== 'object' || typeof s.primer.fr !== 'string')) G(`${gde}: „primer“ mora imati „fr“`);
    if (s.proveri !== undefined && s.proveri !== true) G(`${gde}: „proveri“ može biti samo true`);
    if (s.proveri) zaProveru++;
    if (s.izvor !== undefined && (!Array.isArray(s.izvor) || s.izvor.some(x => !IZVORI.includes(x)))) G(`${gde}: izvor mora biti niz od ${IZVORI.join('/')}`);
    if (s.situacija !== undefined) {
      if (!sit[s.situacija]) G(`${gde}: situacija „${s.situacija}“ ne postoji u ovoj temi`);
      else if (!odeljci[s.situacija].has(s.odeljak)) G(`${gde}: odeljak „${s.odeljak}“ ne postoji u rasporedu`);
    }
    if (s.tip === 'dijalog' && !(s.situacija && s.govornik)) G(`${gde}: dijalog mora imati „situacija“ i „govornik“`);
    for (const tekst of [s.sr, s.napomena, s.primer && s.primer.sr]) if (tekst && IJEKAVICA.test(tekst)) U(`${gde}: moguća ijekavica u „${tekst}“`);
    if (/[Ѐ-ӿ]/.test(JSON.stringify(s))) U(`${gde}: ćirilično slovo u tekstu`);

    if (s.tip !== 'dijalog' && s.fr) {
      const key = norm(s.fr);
      // isto u istoj temi: dozvoljeno samo ako je jedna u situaciji, a druga u rečniku teme
      const prev = lokalno.get(key);
      if (prev && !!prev.situacija === !!s.situacija) U(`${gde}: duplikat u temi (isto kao #${prev.i})`);
      lokalno.set(key, { i: i + 1, situacija: s.situacija });
      if (!poFr.has(key)) poFr.set(key, new Set());
      poFr.get(key).add(id);
    }
  });
}

const vise = [...poFr].filter(([, s]) => s.size > 1);

// da li su oblici.json i podaci.js ažurni
const oblici = require('./oblici.js');
if (!oblici.azurno()) U('data/oblici.json nije ažuran sa rečnikom: pokreni „node tools/build.js“');
try {
  const sad = fs.readFileSync(path.join(DATA, 'podaci.js'), 'utf8');
  const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
  let obl = {};
  try { obl = read('oblici.json').oblici; } catch (e) { /* nema */ }
  const ocekivano = 'window.PODACI = ' + JSON.stringify({ teme: redosled.map(id => read(id + '.json')),
    gramatika: read('gramatika.json'), kviz: read('kviz.json'), oblici: obl }) + ';';
  if (!sad.includes(ocekivano)) U('data/podaci.js nije ažuran: pokreni „node tools/build.js“');
} catch (e) { U('data/podaci.js ne postoji: pokreni „node tools/build.js“'); }

// ── BIBLIOTEKA: data/knjige/katalog.json i poglavlja ──
const vm = require('vm');
const KNJ = path.join(DATA, 'knjige');
const NIVO_KNJIGE = /^(A1|A2|B1|B2)(–(A1|A2|B1|B2))?$/;
const POLJA_KNJIGE = ['id', 'naslov', 'autor', 'autorZivot', 'nivo', 'nivoObrazlozenje', 'pg', 'napomena',
  'izvor', 'licenca', 'poglavlja', 'naslovi', 'reci', 'velicinaKB'];
let knjiga = 0, poglavlja = 0;
if (fs.existsSync(path.join(KNJ, 'katalog.json'))) {
  let katalog = [];
  try { katalog = JSON.parse(fs.readFileSync(path.join(KNJ, 'katalog.json'), 'utf8')); }
  catch (e) { G('knjige/katalog.json: ' + e.message); }
  const ids = new Set();
  for (const k of katalog) {
    const gde = `knjige/katalog.json (${k.id || '?'})`;
    knjiga++;
    for (const p of POLJA_KNJIGE) if (k[p] === undefined || k[p] === null || k[p] === '') G(`${gde}: nedostaje „${p}“ (pokreni node tools/knjige.js)`);
    if (ids.has(k.id)) G(`${gde}: id se ponavlja`);
    ids.add(k.id);
    if (k.nivo && !NIVO_KNJIGE.test(k.nivo)) G(`${gde}: nivo mora biti npr. A2 ili A2–B1`);
    if (typeof k.stih !== 'boolean') G(`${gde}: „stih“ mora biti true/false`);
    if (k.proza !== undefined && (!Array.isArray(k.proza) || k.proza.some(n => !(k.naslovi || []).includes(n)))) G(`${gde}: „proza“ mora biti niz postojećih naslova poglavlja`);
    for (const tekst of [k.nivoObrazlozenje, k.napomena, k.licenca]) if (tekst && IJEKAVICA.test(tekst)) U(`${gde}: moguća ijekavica u „${tekst}“`);
    if (!Number.isInteger(k.poglavlja)) continue;
    if (!Array.isArray(k.naslovi) || k.naslovi.length !== k.poglavlja) G(`${gde}: broj naslova ≠ poglavlja`);

    const dir = path.join(KNJ, k.id);
    const fajlovi = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort() : [];
    const ocekivano = Array.from({ length: k.poglavlja }, (_, i) => String(i + 1).padStart(2, '0') + '.js');
    if (JSON.stringify(fajlovi) !== JSON.stringify(ocekivano)) {
      G(`${gde}: očekivano ${k.poglavlja} fajlova poglavlja (01.js…), nađeno ${fajlovi.length}`);
      continue;
    }
    fajlovi.forEach((f, i) => {
      poglavlja++;
      const g = `knjige/${k.id}/${f}`;
      let p = null;
      try {
        vm.runInNewContext(fs.readFileSync(path.join(dir, f), 'utf8'), { window: { __poglavlje: x => { p = x; } } }, { timeout: 1000 });
      } catch (e) { G(`${g}: neispravan JS (${e.message})`); return; }
      if (!p) { G(`${g}: ne poziva window.__poglavlje`); return; }
      if (p.knjiga !== k.id || p.br !== i + 1) G(`${g}: knjiga/br ne odgovaraju (${p.knjiga}/${p.br})`);
      if (p.naslov !== k.naslovi[i]) G(`${g}: naslov ne odgovara katalogu`);
      if (!Array.isArray(p.pasusi) || !p.pasusi.length || p.pasusi.some(x => typeof x !== 'string' || !x.trim())) G(`${g}: „pasusi“ moraju biti neprazan niz teksta`);
      if (/gutenberg/i.test(JSON.stringify(p))) G(`${g}: tekst pominje Project Gutenberg`);
    });
  }
  try {
    const sad = fs.readFileSync(path.join(KNJ, 'katalog.js'), 'utf8');
    if (!sad.includes('window.KATALOG = ' + JSON.stringify(katalog) + ';')) U('data/knjige/katalog.js nije ažuran: pokreni „node tools/build.js“');
  } catch (e) { U('data/knjige/katalog.js ne postoji: pokreni „node tools/build.js“'); }
}

console.log(`Stavki: ${ukupno}, označeno „proveri“: ${zaProveru}, iste reči u više tema: ${vise.length}`);
console.log(`Knjiga: ${knjiga}, poglavlja: ${poglavlja}`);
upozorenja.forEach(m => console.log('UPOZORENJE', m));
greske.forEach(m => console.log('GREŠKA     ', m));
console.log(greske.length ? `\n${greske.length} grešaka.` : '\nNema grešaka.');
process.exit(greske.length ? 1 : 0);
