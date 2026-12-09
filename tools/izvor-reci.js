#!/usr/bin/env node
// Pravi tools/izvor-reci.json: koje se leme (osnovni oblici reči) javljaju u izvorima tekstova
// i koliko puta. U fajl ne ulazi nijedna rečenica ni deo teksta iz izvora, samo lema, vrsta reči
// i broj pojavljivanja po izvoru.
//
// Tekstovi se NE čuvaju u repozitorijumu. Pokretanje sa folderom u kome su .txt fajlovi, po izvoru:
//   node tools/izvor-reci.js <folder>
//     <folder>/lingua/*.txt      Lingua.com, besplatni tekstovi A1 i A2 (PDF → pdftotext)
//     <folder>/gutenberg/*.txt   Project Gutenberg #48011 „Le Premier Livre“ (Plain Text UTF-8)
//     <folder>/infobooks/**/*.txt  InfoBooks, „French for beginners“ (PDF → pdftotext)
// Izvor bez foldera se preskače (i to se upisuje u izveštaj).
//
// Leme dolaze iz Lexique 3.83 (CC BY-SA 4.0), pa se tools/izvor-reci.json deli pod istom licencom.

const fs = require('fs');
const path = require('path');

const IZVORI = {
  lingua: { opis: 'Lingua.com, besplatni tekstovi za čitanje A1 (7) i A2 (14), https://lingua.com/french/reading/' },
  gutenberg: { opis: 'Project Gutenberg #48011, „Le Premier Livre“ (udžbenik na engleskom; broje se samo francuski redovi i reči)' },
  infobooks: { opis: 'InfoBooks, „French for beginners“, knjige čiji PDF može da se preuzme, https://infobooks.org/free-pdf-books/french-books/french-for-beginners/' },
};

const FOLDER = process.argv[2];
if (!FOLDER) { console.error('Upotreba: node tools/izvor-reci.js <folder sa podfolderima lingua, gutenberg, infobooks>'); process.exit(1); }
const L = require('./lema.js')();

function txtFajlovi(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? txtFajlovi(path.join(dir, e.name)) : e.name.endsWith('.txt') ? [path.join(dir, e.name)] : []).sort();
}

// Red na engleskom ili španskom (npr. objašnjenja u „Le Premier Livre“, propratni tekst izdanja) se ne broji.
const MARKERI = {
  fr: /\b(le|la|les|des|est|et|une|dans|pour|avec|qui|il|elle|je|vous|nous|du|au|ce|pas|sur|ne|sont|mais)\b/gi,
  en: /\b(the|and|of|is|to|you|with|which|that|this|are|was|he|she|it|in|for|have|from|his|her|they|not|be|by)\b/gi,
  es: /\b(el|los|las|del|por|para|con|una|es|y|como|pero|este|esta|sus|más|muy)\b/gi,
};
const broj = (s, re) => (s.match(re) || []).length;
function francuskiRedovi(tekst) {
  return tekst.split('\n').filter(red => {
    const fr = broj(red, MARKERI.fr), en = broj(red, MARKERI.en), es = broj(red, MARKERI.es);
    return fr >= en && fr >= es || (fr === 0 && en === 0 && es === 0);
  }).join('\n');
}

// „Le Premier Livre“ (PG #48011) je udžbenik na engleskom. Broje se samo lekcije (bez uvoda o izgovoru
// i rečnika na kraju), bez vežbi prevođenja na francuski („V. THÈME“, tekst je na engleskom).
// Oznake izdanja: ·podebljano·, \kurziv\, [oe] = œ, [_u] = vezivanje, ~ = ponovljen deo reči.
// U redu sa oznakama ostaju samo francuski delovi („·le mari·, \m.\, the husband.“ → „le mari“).
function premierLivre(tekst) {
  const p = tekst.search(/^PREMIÈRE LEÇON\s*$/m), k = tekst.search(/^ABRÉVIATIONS\s*$/m);
  if (p >= 0) tekst = tekst.slice(p, k > p ? k : undefined);
  const EN2 = /\b(i|am|my|we|should|shall|will|would|has|had|does|did|one|our|your|their|them|him|let|us|thou|thee|thy)\b/gi;
  const engl = d => broj(d, MARKERI.en) + broj(d, EN2) > 0;
  const redovi = []; let tema = false, prethodniSaOznakom = false;
  for (const red of tekst.split('\n')) {
    if (/^\s*V\. THÈME\s*$/.test(red)) { tema = true; continue; }
    if (/^[A-ZÉÈÀ -]+LEÇON\s*$|^APPENDICE\s*$/.test(red)) tema = false;
    if (tema) continue;
    let r = red.replace(/\[oe\]/g, 'œ').replace(/\[_u\]/g, ' ').replace(/\[Illustration[^\]]*\]/g, ' ')
      .replace(/\\(m|f|pl|adj|adv)\.\\/g, ' ').replace(/~/g, '');
    const saOznakom = /[·\\]/.test(r);
    if (saOznakom) {
      // delovi naizmenično: van oznaka (paran indeks) i unutar oznaka (neparan). Deo van oznaka ostaje
      // samo ako ima francuske, a nema engleske reči (glosa „, good.“ otpada); deo unutar oznaka
      // ostaje ako nema engleske reči („·bonne·“ ostaje, „\I am French\“ otpada).
      r = r.split(/[·\\]/).filter((d, i) => !engl(d) && (i % 2 ? true : broj(d, MARKERI.fr) > 0)).join(' ');
    } else if (prethodniSaOznakom && broj(r, MARKERI.fr) === 0) {
      r = ''; // nastavak engleskog objašnjenja iz prethodnog reda („has two windows;“)
    } else if (engl(r) && broj(r, MARKERI.fr) === 0) {
      r = ''; // naslovi u tabelama konjugacije („I should perceive  I should render“)
    }
    if (r.trim()) prethodniSaOznakom = saOznakom;
    redovi.push(r);
  }
  return redovi.join('\n');
}

function ocisti(izvor, tekst) {
  tekst = tekst.replace(/\r/g, '');
  if (izvor === 'gutenberg') {
    const s = tekst.search(/\*\*\* ?START OF/), e = tekst.search(/\*\*\* ?END OF/);
    if (s >= 0 && e > s) tekst = tekst.slice(tekst.indexOf('\n', s) + 1, e);
    if (/Le Premier Livre/i.test(tekst.slice(0, 3000)) || /^PREMIÈRE LEÇON\s*$/m.test(tekst)) tekst = premierLivre(tekst);
  }
  if (izvor === 'lingua') {
    // radni list: naslov vežbe, rešenja, izvor i autorska prava nisu deo teksta; PDF ima dve kolone,
    // pa se uklanja samo taj deo reda, ne ceo red
    tekst = tekst
      .replace(/Questions de compréhension\s*:?/gi, ' ')
      .replace(/Solutions?\s*:.*$/gim, ' ')
      .replace(/Source\s*:\s*\S+/gi, ' ')
      .replace(/©.*$/gm, ' ');
  }
  // oznake pitanja i odgovora: „1)“, „a)“
  tekst = tekst.replace(/(^|[\s(])(\d{1,2}|[a-dA-D])\)/g, '$1 ');
  // linije sa imenom izdavača, autorskim pravima i adresama sajtova
  tekst = tekst.split('\n').filter(l => !/lingua\.com|droits sont réservés|gutenberg|infobooks|infolivres|https?:\/\/|www\./i.test(l)).join('\n');
  return francuskiRedovi(tekst);
}

const leme = new Map(); // lema → { k, lingua, gutenberg, infobooks }
const meta = {};
for (const [izvor, opis] of Object.entries(IZVORI)) {
  const fajlovi = txtFajlovi(path.join(FOLDER, izvor));
  meta[izvor] = { ...opis, tekstova: fajlovi.length };
  const stat = {};
  if (!fajlovi.length) { meta[izvor].napomena = 'nije obrađen: nema tekstova'; console.log(`${izvor}: nema tekstova, preskačem`); continue; }
  for (const f of fajlovi) {
    const tekst = ocisti(izvor, fs.readFileSync(f, 'utf8'));
    for (const { lema, k } of L.leme(tekst, stat)) {
      const e = leme.get(lema) || { k };
      e[izvor] = (e[izvor] || 0) + 1;
      leme.set(lema, e);
    }
  }
  const razl = [...leme.values()].filter(e => e[izvor]).length;
  Object.assign(meta[izvor], { reci: stat.reci, prepoznato: stat.reci - stat.nepoznate, nepoznate: stat.nepoznate, imena: stat.imena, razlicitihLema: razl });
  console.log(`${izvor.padEnd(10)} ${String(fajlovi.length).padStart(3)} tekstova ${String(meta[izvor].reci).padStart(8)} reči, prepoznato ${String(meta[izvor].prepoznato).padStart(8)} (${Math.round(meta[izvor].prepoznato / meta[izvor].reci * 100)}%), ${razl} različitih lema`);
}

// jedan red po lemi, sortirano po ukupnom broju pojavljivanja
const sortirano = [...leme].sort((a, b) => {
  const z = e => (e.lingua || 0) + (e.gutenberg || 0) + (e.infobooks || 0);
  return z(b[1]) - z(a[1]) || a[0].localeCompare(b[0], 'fr');
});
const out = '{\n' +
  '"napomena": "GENERISANO pomoću tools/izvor-reci.js. Samo leme, vrsta reči (k, cgram iz Lexique-a) i broj pojavljivanja po izvoru; nijedna rečenica iz izvora.",\n' +
  '"licenca": "Leme i vrste reči: Lexique 3.83, www.lexique.org (B. New, C. Pallier i saradnici), CC BY-SA 4.0 — https://creativecommons.org/licenses/by-sa/4.0/",\n' +
  `"datum": "${new Date().toISOString().slice(0, 10)}",\n` +
  `"izvori": ${JSON.stringify(meta, null, 1)},\n` +
  '"leme": {\n' + sortirano.map(([l, e]) => `${JSON.stringify(l)}: ${JSON.stringify(e)}`).join(',\n') + '\n}\n}\n';
fs.writeFileSync(path.join(__dirname, 'izvor-reci.json'), out);
console.log(`tools/izvor-reci.json: ${leme.size} lema, ${(Buffer.byteLength(out) / 1024).toFixed(0)} KB`);
