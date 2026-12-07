#!/usr/bin/env node
// Priprema knjiga za Biblioteku: Project Gutenberg (plain text) → poglavlja data/knjige/<id>/NN.js
// i izračunata polja u data/knjige/katalog.json.
//
// Spisak knjiga i ručna polja (naslov, autor, nivo, napomena…) su u data/knjige/katalog.json.
// „stih“: true čuva prelome redova; „proza“: [naslovi] su izuzeci u takvoj knjizi (npr. „Préface“).
// Alatka upisuje: izvor, licenca, poglavlja, naslovi, reci, lakoUdeo, velicinaKB.
//
// Tekstovi se preuzimaju sa gutenberg.org u tools/.knjige/pgN.txt (nije u repozitorijumu).
// Uklanja se zaglavlje i licenca PG (PG to dozvoljava za tekstove u javnom vlasništvu),
// pa u poglavljima ne sme ostati pominjanje „Project Gutenberg“.
//
// Pokretanje: node tools/knjige.js   (posle toga: node tools/build.js)

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const KNJIGE_DIR = path.join(ROOT, 'data', 'knjige');
const KATALOG = path.join(KNJIGE_DIR, 'katalog.json');
const KES = path.join(__dirname, '.knjige');
const LEX = path.join(__dirname, '.lexique', 'Lexique383.tsv');

// ── PREUZIMANJE ─────────────────────────────────────────
async function izvorniTekst(pg) {
  const f = path.join(KES, `pg${pg}.txt`);
  if (!fs.existsSync(f)) {
    const url = `https://www.gutenberg.org/ebooks/${pg}.txt.utf-8`;
    console.log(`Preuzimam ${url} …`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`PG #${pg}: preuzimanje nije uspelo (HTTP ${res.status})`);
    fs.mkdirSync(KES, { recursive: true });
    fs.writeFileSync(f, Buffer.from(await res.arrayBuffer()));
  }
  return fs.readFileSync(f, 'utf8');
}

// ── ZAJEDNIČKO ČIŠĆENJE ─────────────────────────────────
// samo telo knjige, između oznaka *** START OF … i *** END OF …
function telo(txt) {
  const s = txt.search(/\*\*\* ?START OF/), e = txt.search(/\*\*\* ?END OF/);
  if (s < 0 || e < 0) throw new Error('nema oznaka START/END');
  return txt.slice(txt.indexOf('\n', s) + 1, e).replace(/\r/g, '');
}
function ocisti(t) {
  return t
    .replace(/\[Illustration[^\]]*\]/gs, '')
    .split('\n').filter(l => !/project gutenberg|gutenberg\.org/i.test(l)).join('\n')
    .replace(/_/g, ''); // _kurziv_ oznake
}
// pasusi: prazan red razdvaja; proza spaja redove, stih ih čuva; „--“ u dijalogu postaje „—“
function pasusi(t, stih) {
  return t.split(/\n\s*\n/).map(b => {
    const redovi = b.split('\n').map(l => l.trim()).filter(Boolean);
    return (stih ? redovi.join('\n') : redovi.join(' '))
      .replace(/\s*--\s*/g, ' — ').replace(/^ — /, '— ').replace(/[ \t]{2,}/g, ' ').trim();
  }).filter(Boolean);
}
const brojReci = s => (s.match(/[\p{L}]+(?:['’-][\p{L}]+)*/gu) || []).length;
const recenicaVelikoSlovo = s => { const x = s.toLowerCase().replace(/\.$/, ''); return x.charAt(0).toUpperCase() + x.slice(1); };

// ── PODELA PO KNJIGAMA ──────────────────────────────────
// Svaka vraća { delovi: [{naslov, tekst | pasusi}], ukupno }, gde je „ukupno“ deo teksta koji je
// ušao u poglavlja (bez naslova poglavlja), za proveru da se nijedna reč ne gubi.
const PODELA = {
  'segur-sophie'(t) {
    const linije = t.split('\n');
    const nas = [];
    linije.forEach((l, i) => { const m = l.match(/^([IVXL]+)--(.+)$/); if (m) nas.push({ i, rim: m[1], ime: m[2].replace(/\.$/, '') }); });
    const poglavlja = nas.slice(nas.length / 2); // drugo pojavljivanje (prvo je sadržaj)
    const posveta = linije.findIndex(l => /^À ma petite-fille/.test(l));
    const out = [{ naslov: 'À ma petite-fille (posveta)', tekst: linije.slice(posveta + 1, poglavlja[0].i).join('\n') }];
    poglavlja.forEach((p, k) => out.push({ naslov: `${p.rim} — ${p.ime}`,
      tekst: linije.slice(p.i + 1, k + 1 < poglavlja.length ? poglavlja[k + 1].i : linije.length).join('\n') }));
    return { delovi: out, ukupno: linije.slice(posveta + 1).filter((l, i) => !poglavlja.some(p => p.i === posveta + 1 + i)).join('\n') };
  },
  'grimm-contes'(t) {
    const linije = t.split('\n');
    const start = linije.findIndex(l => /^LE LOUP ET L'HOMME\.$/.test(l.trim()));
    const kraj = linije.findIndex(l => l.trim() === 'TABLE');
    const nas = [];
    for (let i = start; i < kraj; i++) if (/^[A-ZÀ-ÝÆŒ'’ ,.\-]{4,}$/.test(linije[i].trim())) nas.push(i);
    const out = nas.map((i, k) => ({ naslov: recenicaVelikoSlovo(linije[i].trim()), tekst: linije.slice(i + 1, k + 1 < nas.length ? nas[k + 1] : kraj).join('\n') }));
    return { delovi: out, ukupno: linije.slice(start, kraj).filter((l, i) => !nas.includes(start + i)).join('\n') };
  },
  'perrault-riquet'(t) {
    const a = t.indexOf('Il était une fois'), b = t.indexOf('Paris.--Imprimerie');
    const tekst = t.slice(a, b);
    const ps = pasusi(tekst, false);
    // tri dela približno iste dužine, na granici pasusa
    const ukupno = ps.join('').length, delovi = [[], [], []];
    let zbir = 0;
    ps.forEach(p => { delovi[Math.min(2, Math.floor(zbir / (ukupno / 3)))].push(p); zbir += p.length; });
    return { delovi: delovi.map((d, k) => ({ naslov: `Riquet à la Houppe (${k + 1}/3)`, pasusi: d })), ukupno: tekst };
  },
  'lafontaine-fables-1'(t) {
    const linije = t.split('\n');
    const tm = linije.findIndex(l => /^Table des matières/.test(l.trim()));
    const pr2 = linije.findIndex((l, i) => i > tm && l.trim() === 'Préface' && linije.slice(tm, i).some(x => x.trim() === 'Le chêne et le roseau'));
    const naslovi = linije.slice(tm + 1, pr2).map(l => l.trim()).filter(Boolean);
    // naslov u telu: red bez uvlačenja od 4 razmaka, jednak naslovu iz sadržaja, redom
    const poz = []; let od = pr2;
    for (const n of naslovi) {
      const i = linije.findIndex((l, j) => j >= od && l.trim() === n && !/^ {4}/.test(l));
      if (i < 0) throw new Error('La Fontaine: nije nađen naslov „' + n + '“');
      poz.push(i); od = i + 1;
    }
    const out = naslovi.map((n, k) => ({ naslov: n, tekst: linije.slice(poz[k] + 1, k + 1 < poz.length ? poz[k + 1] : linije.length).join('\n') }));
    return { delovi: out, ukupno: linije.slice(pr2).filter((l, i) => !poz.includes(pr2 + i)).join('\n') };
  },
};

// ── POMOĆ ZA PROCENU NIVOA (Lexique 3.83, CC BY-SA 4.0) ──
// lakoUdeo = % reči teksta (bez najčešćih funkcionalnih) čija je lema česta u filmskim titlovima
// (≥ 20 na milion reči, opseg A1–A2). Ovo je samo pomoć; nivo u katalogu određuje se ručno,
// jer stih i stari jezik broj ne vidi.
function napraviProcenu() {
  if (!fs.existsSync(LEX)) return null;
  const oblici = new Map(), uces = new Map();
  const lines = fs.readFileSync(LEX, 'utf8').split('\n');
  const H = lines[0].split('\t');
  const iO = H.indexOf('ortho'), iL = H.indexOf('lemme'), iC = H.indexOf('cgram'), iF = H.indexOf('freqlemfilms2');
  for (let i = 1; i < lines.length; i++) {
    const c = lines[i].split('\t');
    if (c.length < 8) continue;
    const f = parseFloat(c[iF]) || 0;
    if (!oblici.has(c[iO])) oblici.set(c[iO], []);
    oblici.get(c[iO]).push({ lema: c[iL], vlastito: c[iC] === 'NOM PROPRE', f });
    if ((uces.get(c[iL]) || 0) < f) uces.set(c[iL], f);
  }
  const STOP = new Set(`le la les l un une des du de d au aux à a et ou mais donc or ni car ce cet cette ces c ça cela
je j tu il elle on nous vous ils elles me m te t se s lui leur leurs y en ne n pas que qu qui quoi dont où
mon ma mes ton ta tes son sa ses notre nos votre vos est sont être avoir ai as avons avez ont suis es sommes êtes
par pour sur sous dans avec sans chez entre vers plus moins très si oui non tout tous toute toutes`.split(/\s+/));
  return tekst => {
    let lako = 0, sve = 0;
    const tokeni = tekst.toLowerCase().replace(/’/g, "'").match(/[a-zàâäæçéèêëîïôœùûüÿ]+(?:-[a-zàâäæçéèêëîïôœùûüÿ]+)*/g) || [];
    for (const t of tokeni) {
      if (STOP.has(t) || t.length < 2) continue;
      const c = oblici.get(t.replace(/œ/g, 'oe').replace(/æ/g, 'ae'));
      if (!c) continue;
      const lema = (c.filter(x => !x.vlastito).sort((a, b) => b.f - a.f)[0] || c[0]).lema;
      sve++;
      if ((uces.get(lema) || 0) >= 20) lako++;
    }
    return sve ? Math.round(lako / sve * 100) : null;
  };
}

// ── GLAVNI DEO ──────────────────────────────────────────
(async () => {
  const katalog = JSON.parse(fs.readFileSync(KATALOG, 'utf8'));
  const procena = napraviProcenu();
  if (!procena) console.warn('UPOZORENJE: nema tools/.lexique/Lexique383.tsv (pokreni node tools/oblici.js); lakoUdeo se ne računa.');
  let ukupnoB = 0, greske = 0;

  for (const k of katalog) {
    if (!PODELA[k.id]) { console.log(`GREŠKA ${k.id}: nema pravila podele u tools/knjige.js`); greske++; continue; }
    const t = ocisti(telo(await izvorniTekst(k.pg)));
    const { delovi, ukupno } = PODELA[k.id](t);
    // u knjizi u stihu, poglavlja iz „proza“ (npr. predgovor) spajaju redove kao proza
    const proza = k.proza || [];
    const nepoznata = proza.filter(n => !delovi.some(d => d.naslov === n));
    if (nepoznata.length) { console.log(`GREŠKA ${k.id}: „proza“ navodi nepostojeća poglavlja: ${nepoznata.join(', ')}`); greske++; continue; }
    const poglavlja = delovi.map(d => ({ naslov: d.naslov, pasusi: d.pasusi || pasusi(d.tekst, k.stih && !proza.includes(d.naslov)) }));

    // bez gubitka: reči u poglavljima = reči u delu teksta koji je ušao
    const uPogl = poglavlja.reduce((s, p) => s + brojReci(p.pasusi.join(' ')), 0);
    const uTekstu = brojReci(ukupno.replace(/--/g, ' '));
    const pg = poglavlja.some(p => /gutenberg/i.test(p.naslov + p.pasusi.join(' ')));
    if (uPogl !== uTekstu || pg || poglavlja.some(p => !p.pasusi.length)) {
      console.log(`GREŠKA ${k.id}: reči ${uPogl} ≠ ${uTekstu}, PG u tekstu: ${pg}`);
      greske++;
      continue;
    }

    const dir = path.join(KNJIGE_DIR, k.id);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    let bajtova = 0;
    poglavlja.forEach((p, i) => {
      const sadrzaj = '// GENERISANO pomoću tools/knjige.js — ne menjati ručno. Tekst je u javnom vlasništvu.\n' +
        'window.__poglavlje(' + JSON.stringify({ knjiga: k.id, br: i + 1, naslov: p.naslov, pasusi: p.pasusi }) + ');\n';
      fs.writeFileSync(path.join(dir, String(i + 1).padStart(2, '0') + '.js'), sadrzaj);
      bajtova += Buffer.byteLength(sadrzaj);
    });
    ukupnoB += bajtova;

    Object.assign(k, {
      izvor: `https://www.gutenberg.org/ebooks/${k.pg}`,
      licenca: `Javno vlasništvo: autor je umro pre više od 70 godina. Tekst je preuzet sa Project Gutenberga (eBook #${k.pg}); uklonjeni su zaglavlje i licenca PG, kako PG dozvoljava za tekstove u javnom vlasništvu. Ova kopija nije zvanično izdanje Project Gutenberga.`,
      poglavlja: poglavlja.length,
      naslovi: poglavlja.map(p => p.naslov),
      reci: uPogl,
      lakoUdeo: procena ? procena(poglavlja.map(p => p.pasusi.join(' ')).join(' ')) : (k.lakoUdeo ?? null),
      velicinaKB: Math.round(bajtova / 1024),
    });
    console.log(`${k.id.padEnd(20)} ${String(k.poglavlja).padStart(3)} pogl. ${String(uPogl).padStart(7)} reči ${String(k.velicinaKB).padStart(5)} KB   lake reči ${k.lakoUdeo}%   nivo ${k.nivo}`);
  }

  fs.writeFileSync(KATALOG, JSON.stringify(katalog, null, 2) + '\n');
  console.log(`UKUPNO ${Math.round(ukupnoB / 1024)} KB u ${katalog.length} knjiga.`);
  if (greske) { console.log(`${greske} grešaka.`); process.exit(1); }
})().catch(e => { console.error('GREŠKA:', e.message); process.exit(1); });
