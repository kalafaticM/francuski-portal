// Lematizacija francuskog teksta pomoću Lexique 3.83 (www.lexique.org, CC BY-SA 4.0).
// Koriste je tools/izvor-reci.js i tools/pokrivenost.js.
//
//   const L = require('./lema.js')();     // učitava tools/.lexique/Lexique383.tsv (~25 MB)
//   L.leme(tekst, stat) → [{ lema, k }]  lema i vrsta reči (cgram) za svaku prepoznatu reč; stat: brojači
//   L.lema(rec)    → { lema, k } | null
//   L.funkcijska(k) → true za članove, zamenice, predloge, veznike i sl.
//
// Pravila:
// - elizija se deli: „l'homme“ → le + homme; „aujourd'hui“ ostaje cela reč;
// - reč sa crticom ostaje cela ako je u Lexique-u („grand-mère“), inače se deli („dit-il“);
// - reč sa velikim slovom usred rečenice smatra se imenom i preskače se („Paris“, „Jessica“);
//   reč pisana SAMO VELIKIM SLOVIMA (naslovi) i reč na početku rečenice se broje;
// - od više mogućih lema bira se ona čiji je oblik najčešći u filmskim titlovima (freqfilms2),
//   bez vlastitih imena; reči kojih nema u Lexique-u se ne broje (strane reči, greške OCR-a).

const fs = require('fs');
const path = require('path');

const LEX = path.join(__dirname, '.lexique', 'Lexique383.tsv');
// funkcijske reči: članovi, zamenice, predlozi, veznici, prisvojni/pokazni/upitni/neodređeni pridevi
// („être“ i „avoir“ se broje kao punoznačni glagoli, iako ih Lexique vodi i kao pomoćne)
const FUNKCIJSKE = /^(ART|PRO|PRE|CON|ADJ:(pos|dem|int|ind))/;
// Lexique vodi oblike člana, ličnih zamenica i prisvojnih/pokaznih prideva kao posebne leme;
// ovde se svode na osnovni oblik („les“ → le, „ils“ → il, „ses“ → son, „cette“ → ce)
const CLAN = { la: 'le', les: 'le', une: 'un' };
const FUNK_OSNOVA = { ils: 'il', elles: 'elle', sa: 'son', ses: 'son', ma: 'mon', mes: 'mon', ta: 'ton', tes: 'ton',
  nos: 'notre', vos: 'votre', leurs: 'leur', cette: 'ce', ces: 'ce', cet: 'ce' };
const ELIZIJA = /^(l|d|j|m|t|s|c|n|qu|jusqu|lorsqu|puisqu|quoiqu)'(.+)$/;
const SLOVO = 'a-zàâäæçéèêëîïôœùûüÿ';
const REC = new RegExp(`[${SLOVO}${SLOVO.toUpperCase()}]+(?:['’][${SLOVO}${SLOVO.toUpperCase()}]+)*(?:-[${SLOVO}${SLOVO.toUpperCase()}]+)*`, 'g');

module.exports = function napravi() {
  if (!fs.existsSync(LEX)) throw new Error('nema tools/.lexique/Lexique383.tsv (pokreni: node tools/oblici.js)');
  const oblik = new Map();   // ortho → { lema, k } (najčešći unos, bez vlastitih imena)
  const vrstaLeme = new Map(); // lema → { cgram → zbir freqfilms2 }
  const lines = fs.readFileSync(LEX, 'utf8').split('\n');
  const H = lines[0].split('\t');
  const iO = H.indexOf('ortho'), iL = H.indexOf('lemme'), iC = H.indexOf('cgram'), iF = H.indexOf('freqfilms2'), iB = H.indexOf('freqlivres');
  const najbolji = new Map(); // ortho → { lema, k, f }
  for (let i = 1; i < lines.length; i++) {
    const c = lines[i].split('\t');
    if (c.length < 8 || c[iC] === 'NOM PROPRE') continue;
    const f = (parseFloat(c[iF]) || 0) + (parseFloat(c[iB]) || 0) / 1000; // freqlivres samo kao razrešenje nerešenog
    const b = najbolji.get(c[iO]);
    if (!b || f > b.f) najbolji.set(c[iO], { lema: c[iL], k: c[iC], f });
    const v = vrstaLeme.get(c[iL]) || {};
    v[c[iC]] = (v[c[iC]] || 0) + f;
    vrstaLeme.set(c[iL], v);
  }
  for (const [o, b] of najbolji) oblik.set(o, { lema: b.lema, k: b.k });
  // vrsta leme = najčešća vrsta među njenim oblicima (npr. „être“ → AUX)
  const kLeme = new Map([...vrstaLeme].map(([l, v]) => [l, Object.entries(v).sort((a, b) => b[1] - a[1])[0][0]]));

  const norm = s => s.toLowerCase().replace(/’/g, "'").replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  function lema(rec) {
    const r = oblik.get(norm(rec));
    if (!r) return null;
    if (r.k.startsWith('ART') && CLAN[r.lema]) return { lema: CLAN[r.lema], k: r.k };
    if (/^(PRO:per|ADJ:(pos|dem))/.test(r.k) && FUNK_OSNOVA[r.lema]) return { lema: FUNK_OSNOVA[r.lema], k: r.k };
    const k = kLeme.get(r.lema) || r.k;
    return { lema: r.lema, k: k === 'AUX' ? 'VER' : k };
  }

  // delovi jedne reči iz teksta (elizija, crtica)
  function delovi(rec) {
    const w = norm(rec);
    if (oblik.has(w)) return [w];
    const e = w.match(ELIZIJA);
    if (e) {
      // l' → le, d' → de, qu' → que, c' → ce; s' pred „il/ils“ je „si“ („s'il“), inače „se“
      const pun = e[1] === 's' && /^ils?$/.test(e[2]) ? 'si' : e[1] === 'c' ? 'ce' : e[1] + 'e';
      return [pun, ...delovi(e[2])];
    }
    if (w.includes('-')) return w.split('-').filter(x => x && x !== 't').flatMap(delovi);
    return [w];
  }

  // stat (neobavezno) dobija: reci (posle deljenja elizije i crtica), imena (preskočena), nepoznate
  function leme(tekst, stat = {}) {
    stat.reci = stat.reci || 0; stat.imena = stat.imena || 0; stat.nepoznate = stat.nepoznate || 0;
    const out = [];
    const reci = [...tekst.matchAll(REC)].map(m => {
      const rec = m[0];
      const veliko = /^[A-ZÀ-ÖØ-Þ]/.test(rec) && rec !== rec.toUpperCase();
      // početak rečenice: pre reči (preko razmaka, navodnika, crtica) je . ! ? … : ili početak teksta
      const pre = veliko ? tekst.slice(Math.max(0, m.index - 12), m.index).replace(/[\s«»"“”'’()\[\]—–-]+$/, '') : '';
      return { rec, veliko, pocetak: veliko && (!pre || /[.!?…:]$/.test(pre)) };
    });
    // imena u ovom tekstu: reči sa velikim slovom usred rečenice („Pierre“ ⇒ i „Pierre“ na početku rečenice je ime)
    const imena = new Set(reci.filter(r => r.veliko && !r.pocetak).map(r => r.rec));
    for (const { rec, veliko, pocetak } of reci) {
      if (veliko && (!pocetak || imena.has(rec))) { stat.imena++; continue; }
      for (const d of delovi(rec)) {
        stat.reci++;
        // pojedinačno slovo („M.“ za Monsieur, inicijali) nije reč, osim à, a, y, ô
        const r = d.length === 1 && !/^[aàyô]$/.test(d) ? null : lema(d);
        if (r) out.push(r); else stat.nepoznate++;
      }
    }
    return out;
  }

  return { lema, leme, funkcijska: k => FUNKCIJSKE.test(k || '') };
};
