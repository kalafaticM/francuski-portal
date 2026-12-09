#!/usr/bin/env node
// Koliko rečnik portala (data/*.json) pokriva reči iz izvora tekstova (tools/izvor-reci.json).
// Ispisuje izveštaj i upisuje ga u tools/pokrivenost-izvestaj.txt.
//
// Lema je pokrivena ako je glavna reč neke stavke („la chambre“ → chambre) ili se javlja
// u nekom izrazu ili redu dijaloga („Je voudrais un café“ → vouloir, café…). Primeri rečenica se ne računaju.
// Funkcijske reči (članovi, zamenice, predlozi, veznici…) računaju se posebno, jer ih rečnik ne nabraja.
// Zbirna učestalost leme = prosek njenih relativnih učestalosti (na milion reči) u izvorima koji
// imaju tekstove, da veliki izvor (InfoBooks) ne nadjača male (Lingua).
//
// Pokretanje: node tools/pokrivenost.js   (posle node tools/izvor-reci.js <folder>)

const fs = require('fs');
const path = require('path');
const { kljucevi } = require('../js/recnik.js');
const L = require('./lema.js')();

const DATA = path.join(__dirname, '..', 'data');
const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const IZ = JSON.parse(fs.readFileSync(path.join(__dirname, 'izvor-reci.json'), 'utf8'));
const IZVORI = Object.keys(IZ.izvori).filter(i => IZ.izvori[i].tekstova > 0);
const NEMA = Object.keys(IZ.izvori).filter(i => !IZ.izvori[i].tekstova);
const LEME = Object.entries(IZ.leme).map(([lema, e]) => ({ lema, ...e }));

// ── šta rečnik portala pokriva ──
const teme = read('teme.json').map(id => read(id + '.json'));
const glavne = new Set(), uIzrazu = new Set();
const brojTip = {};
for (const t of teme) {
  for (const s of t.stavke) {
    brojTip[s.tip] = (brojTip[s.tip] || 0) + 1;
    if (s.tip !== 'dijalog') for (const k of kljucevi(s.fr)) { const r = L.lema(k); if (r) glavne.add(r.lema); }
    for (const r of L.leme(s.fr)) uIzrazu.add(r.lema);
  }
}
const pokrivene = new Set([...glavne, ...uIzrazu]);

// ── zbirna učestalost ──
const ukupnoPrep = Object.fromEntries(IZVORI.map(i => [i, LEME.reduce((s, e) => s + (e[i] || 0), 0)]));
for (const e of LEME) e.zbir = IZVORI.reduce((s, i) => s + (e[i] || 0) / ukupnoPrep[i] * 1e6, 0) / IZVORI.length;
LEME.sort((a, b) => b.zbir - a.zbir || a.lema.localeCompare(b.lema, 'fr'));
const funk = e => L.funkcijska(e.k);

// ── izveštaj ──
const linije = [];
const p = (...a) => linije.push(a.join(''));
const pct = (a, b) => b ? (a / b * 100).toFixed(1).padStart(5) + '%' : '    –';
const pad = (s, n) => String(s).padEnd(n), lpad = (s, n) => String(s).padStart(n);

p('POKRIVENOST REČNIKA PORTALA — tools/pokrivenost.js');
p(`Izvori reči: tools/izvor-reci.json (${IZ.datum}). Leme: Lexique 3.83, CC BY-SA 4.0.`);
p('');
p('IZVORI');
for (const i of Object.keys(IZ.izvori)) {
  const m = IZ.izvori[i];
  p(`  ${pad(i, 10)} ${m.tekstova ? `${lpad(m.tekstova, 3)} tekstova, ${lpad(m.reci, 7)} reči, prepoznato ${pct(m.prepoznato, m.reci)}, ${lpad(m.razlicitihLema, 5)} različitih lema` : 'NIJE OBRAĐEN (nema tekstova)'}`);
  p(`             ${m.opis}`);
}
p('');
p(`REČNIK PORTALA: ${Object.values(brojTip).reduce((a, b) => a + b, 0)} stavki (${Object.entries(brojTip).map(([k, v]) => `${k} ${v}`).join(', ')})`);
p(`  pokrivenih lema: ${pokrivene.size} (kao glavna reč stavke: ${glavne.size}, samo u izrazu ili dijalogu: ${[...uIzrazu].filter(l => !glavne.has(l)).length})`);
p('');

p('1) POKRIVENOST LEMA PO IZVORU');
p('   izvor       |  sve leme: pokriveno       | bez funkcijskih: pokriveno | udeo pokrivenih reči u tekstu');
for (const i of [...IZVORI, 'ukupno']) {
  const sve = i === 'ukupno' ? LEME : LEME.filter(e => e[i]);
  const pun = sve.filter(e => !funk(e));
  const n = e => i === 'ukupno' ? IZVORI.reduce((s, x) => s + (e[x] || 0), 0) : e[i];
  const tok = sve.reduce((s, e) => s + n(e), 0), tokPok = sve.filter(e => pokrivene.has(e.lema)).reduce((s, e) => s + n(e), 0);
  p(`   ${pad(i, 11)} | ${lpad(sve.filter(e => pokrivene.has(e.lema)).length, 5)} / ${lpad(sve.length, 5)} ${pct(sve.filter(e => pokrivene.has(e.lema)).length, sve.length)} | ${lpad(pun.filter(e => pokrivene.has(e.lema)).length, 5)} / ${lpad(pun.length, 5)} ${pct(pun.filter(e => pokrivene.has(e.lema)).length, pun.length)} | ${pct(tokPok, tok)}`);
}
p('   (udeo pokrivenih reči u tekstu: koliki deo svih reči u tekstu ima lemu koja je u rečniku portala)');
p('');

p('2) NAJČEŠĆE LEME (po zbirnoj učestalosti)');
for (const [opis, spisak] of [['sve leme', LEME], ['bez funkcijskih', LEME.filter(e => !funk(e))]]) {
  for (const n of [100, 500, 1000]) {
    const vrh = spisak.slice(0, n);
    p(`   ${pad(opis, 16)} prvih ${lpad(n, 4)}: pokriveno ${lpad(vrh.filter(e => pokrivene.has(e.lema)).length, 4)} ${pct(vrh.filter(e => pokrivene.has(e.lema)).length, vrh.length)}`);
  }
}
for (const i of IZVORI) {
  const vrh = LEME.filter(e => e[i] && !funk(e)).sort((a, b) => b[i] - a[i]).slice(0, 500);
  p(`   ${pad(i, 16)} prvih  500 punoznačnih u tom izvoru: pokriveno ${lpad(vrh.filter(e => pokrivene.has(e.lema)).length, 4)} ${pct(vrh.filter(e => pokrivene.has(e.lema)).length, vrh.length)}`);
}
p('');

const nedostaju = LEME.filter(e => !pokrivene.has(e.lema));
const nedPun = nedostaju.filter(e => !funk(e)), nedFunk = nedostaju.filter(funk);
const MAX = 300;
p(`3) PUNOZNAČNE LEME KOJE NEDOSTAJU, po zbirnoj učestalosti (prvih ${MAX} od ${nedPun.length})`);
p(`   ${pad('rang', 5)} ${pad('lema', 22)} ${pad('vrsta', 8)} ${IZVORI.map(i => lpad(i, 10)).join(' ')}`);
nedPun.slice(0, MAX).forEach((e, k) => p(`   ${lpad(k + 1, 4)}. ${pad(e.lema, 22)} ${pad(e.k, 8)} ${IZVORI.map(i => lpad(e[i] || '', 10)).join(' ')}`));
p('');
p(`4) FUNKCIJSKE LEME KOJE NEDOSTAJU (${nedFunk.length}), po zbirnoj učestalosti`);
p('   ' + nedFunk.slice(0, 80).map(e => `${e.lema} (${e.k})`).join(', ') + (nedFunk.length > 80 ? ', …' : ''));
p('');
p('NAPOMENE');
p('  - Lema se bira prema učestalosti oblika (Lexique, filmski titlovi), bez konteksta: „nouvelle“ može biti');
p('    i „nouveau“ i „la nouvelle“, „suis“ je „être“. Pojedinačne greške u lemama su moguće.');
p('  - Imena se prepoznaju po velikom slovu usred rečenice; reč sa velikim slovom samo na početku rečenice broji se.');
if (NEMA.length) p(`  - Nije obrađeno (nema tekstova): ${NEMA.join(', ')}. Brojke bi se promenile kad se ti izvori dodaju.`);

const izvestaj = linije.join('\n') + '\n';
fs.writeFileSync(path.join(__dirname, 'pokrivenost-izvestaj.txt'), izvestaj);
console.log(linije.slice(0, linije.findIndex(l => l.startsWith('3)')) + 25).join('\n'));
console.log(`   …\n(ceo izveštaj: tools/pokrivenost-izvestaj.txt)`);
