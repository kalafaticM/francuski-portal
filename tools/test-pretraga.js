#!/usr/bin/env node
// Test pretrage kroz sve teme (js/recnik.js → pretrazi), na stvarnim podacima iz data/*.json.
// Pokretanje: node tools/test-pretraga.js   (izlazni kod 1 ako neki slučaj ne prođe)

const fs = require('fs');
const path = require('path');
const { pretrazi } = require('../js/recnik.js');

const DATA = path.join(__dirname, '..', 'data');
const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const TEME = read('teme.json').map(id => read(id + '.json'));

let ok = 0, lose = 0;
function slucaj(opis, uslov, detalj) {
  uslov ? ok++ : lose++;
  console.log(`${uslov ? '✓' : '✗'} ${opis}${detalj ? '  →  ' + detalj : ''}`);
}
const prikaz = r => r.slice(0, 3).map(x => `${x.stavka.fr} = ${x.stavka.sr} [${x.tema.naslov}, ${x.stavka.nivo}]`).join(' | ');
const p = (q, nivo) => pretrazi(TEME, q, nivo);
const sadrzi = (r, polje, tekst) => r.some(x => x.stavka[polje].toLowerCase().includes(tekst));

// velika i mala slova
const a = p('Café'), b = p('café');
slucaj('„Café“ daje isto što i „café“', a.length > 0 && JSON.stringify(a.map(x => x.stavka.fr)) === JSON.stringify(b.map(x => x.stavka.fr)), `${a.length} rezultata`);

// bez akcenata i kvačica
for (const [upit, ocekivano, polje] of [['cafe', 'café', 'fr'], ['ecole', 'école', 'fr'], ['francais', 'français', 'fr'], ['cesto', 'često', 'sr']]) {
  const r = p(upit);
  slucaj(`„${upit}“ nalazi „${ocekivano}“`, sadrzi(r, polje, ocekivano), prikaz(r));
}

// pretraga po srpskom
for (const upit of ['kafa', 'pijaca']) {
  const r = p(upit);
  slucaj(`„${upit}“ (srpski) ima rezultate`, r.length > 0 && sadrzi(r, 'sr', upit), prikaz(r));
}

// tačan pogodak ide prvi
const kafa = p('kafa');
slucaj('tačan pogodak je prvi: „kafa“', kafa[0] && kafa[0].rang === 0, prikaz(kafa));

// izraz i više reči
const sil = p("s'il vous");
slucaj('„s\'il vous“ nalazi „s\'il vous plaît“', sadrzi(sil, 'fr', "s'il vous pla"), prikaz(sil));
const sil2 = p('s’il vous'); // tipografski apostrof
slucaj('„s’il vous“ (’) daje isto što i „s\'il vous“', sil2.length === sil.length);
const vise = p('carte bancaire');
slucaj('„carte bancaire“: svaka reč upita je u stavci', vise.length > 0, prikaz(vise));
slucaj('„carte bancaire“: prva je reč „la carte bancaire“ (član se ne računa)', vise[0] && vise[0].stavka.fr === 'la carte bancaire');
const obrnuto = p('bancaire carte');
slucaj('redosled reči nije bitan („bancaire carte“)', obrnuto.length === vise.length);
const nema = p('carte xyzqw');
slucaj('ako jedna reč upita ne postoji, nema rezultata', nema.length === 0);

// prazan upit i „Nema rezultata“
slucaj('prazan upit ne daje rezultate (prikazuju se teme)', p('').length === 0 && p('   ').length === 0);
slucaj('nepostojeća reč daje 0 rezultata („Nema rezultata“)', p('xyzqw').length === 0);

// više tema, sa temom i nivoom
const teme = new Set(p('payer').map(x => x.tema.naslov));
slucaj('„payer“ daje rezultate iz više tema', teme.size > 1, [...teme].join(', '));
const napomena = p('decafeine');
slucaj('pogodak samo u napomeni/primeru dolazi posle pogotka u fr/sr', napomena.every((x, i) => i === 0 || napomena[i - 1].rang <= x.rang), prikaz(napomena));
slucaj('svaki rezultat ima temu i nivo', p('cafe').every(x => x.tema.naslov && /^(A1|A2|B1|B2)$/.test(x.stavka.nivo)));

// filter po nivou
const a1 = p('cafe', 'A1');
slucaj('filter A1: samo stavke nivoa A1', a1.length > 0 && a1.length < p('cafe').length && a1.every(x => x.stavka.nivo === 'A1'), `${a1.length} od ${p('cafe').length}`);

// dijalozi se ne prikazuju
slucaj('redovi dijaloga nisu u rezultatima', p('bonjour').every(x => x.stavka.tip !== 'dijalog'));

console.log(`\n${ok} prošlo, ${lose} palo.`);
process.exit(lose ? 1 : 0);
