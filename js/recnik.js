// Rečnik portala: osnovne reči iz data/*.json, pretraga po obliku reči (čitač)
// i pretraga kroz sve teme (tab Vokabular).
// Radi u pretraživaču (window.Recnik) i u Node-u (require), zbog alatki i testova.
(function (root) {
  // član mora biti cela reč: posle „le, la, les, un, une, des, du, de la, se“ ide razmak;
  // posle elidiranog „l', d', s', de l'“ razmak ne ide („le serveur“ ≠ „se“ + „rveur“)
  const CLANOVI = /^(?:(?:le|la|les|un|une|des|du|de la|se)\s+|(?:de l'|l'|d'|s')\s*)/i;

  // mala slova, ujednačen apostrof, bez suvišnih razmaka; akcenti ostaju (razlikuju reči)
  function norm(s) {
    return String(s).toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
  }

  // Osnovne reči jedne stavke: „le quartier“ → quartier, „frais / fraîche“ → frais, fraîche,
  // „végétarien(ne)“ → végétarien, végétarienne. Izrazi od više reči ne daju ključ.
  function kljucevi(fr) {
    const out = new Set();
    for (let deo of norm(fr).split(/\s*\/\s*/)) {
      deo = deo.replace(/[.,;:!?…]+$/, '').trim();
      let prethodno;
      do { prethodno = deo; deo = deo.replace(CLANOVI, ''); } while (deo !== prethodno);
      const m = deo.match(/^([^\s()]+)\(([^)]+)\)$/);
      if (m) { out.add(m[1]); out.add(m[1] + m[2]); continue; }
      if (deo && !/\s/.test(deo)) out.add(deo);
    }
    return [...out];
  }

  // teme: PODACI.teme; oblici: { oblik: [osnovna reč, ...] } iz data/oblici.json
  function napraviIndeks(teme, oblici) {
    const poKljucu = new Map();
    for (const t of teme) {
      for (const s of t.stavke) {
        if (s.tip === 'dijalog') continue; // izrazi od jedne reči (npr. „Cordialement,“) takođe
        for (const k of kljucevi(s.fr)) {
          if (!poKljucu.has(k)) poKljucu.set(k, []);
          const lista = poKljucu.get(k);
          if (!lista.some(x => x.stavka.fr === s.fr && x.stavka.sr === s.sr)) lista.push({ stavka: s, tema: t });
        }
      }
    }
    // Vraća pogotke za kliknutu reč: prvo tačan oblik, pa osnovni oblik iz tabele oblika.
    function nadji(rec) {
      const w = norm(rec).replace(/^'+|'+$/g, '');
      const kandidati = [w, ...((oblici && oblici[w]) || [])];
      const out = [];
      for (const k of kandidati) {
        for (const p of poKljucu.get(k) || []) {
          if (!out.some(x => x.stavka === p.stavka)) out.push({ ...p, osnova: k, oblik: w });
        }
      }
      return out;
    }
    return { nadji, kljucevi: [...poKljucu.keys()].sort() };
  }

  // ── PRETRAGA KROZ SVE TEME (tab Vokabular) ──────────────
  // Za pretragu se akcenti i kvačice zanemaruju: „cafe“ = „café“, „cesto“ = „često“.
  function normPretraga(s) {
    return String(s ?? '').toLowerCase()
      .replace(/[’`]/g, "'").replace(/đ/g, 'd').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .normalize('NFD').replace(/\p{M}/gu, '')
      .replace(/\s+/g, ' ').trim();
  }
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Vraća [{ stavka, tema, rang }] za upit; nivo ('A1'…'B2' ili prazno = svi).
  // Svaka reč upita mora da se pojavi u fr, sr, napomeni ili primeru.
  // Rang: 0 tačan pogodak (cela reč ili izraz, fr ili sr), 1 upit kao početak reči u fr/sr,
  //       2 sve reči upita u fr/sr, 3 pogodak samo u napomeni ili primeru.
  function pretrazi(teme, upit, nivo) {
    const q = normPretraga(upit);
    if (!q) return [];
    const tokeni = q.split(' ');
    const naPocetku = new RegExp("(^|[\\s'(/,-])" + escRe(q));
    const out = [], vidjeno = new Set();
    for (const t of teme) {
      for (const s of t.stavke) {
        if (s.tip === 'dijalog' || (nivo && s.nivo !== nivo)) continue;
        const fr = normPretraga(s.fr), sr = normPretraga(s.sr);
        const glavno = fr + ' | ' + sr;
        const sve = glavno + ' | ' + normPretraga(s.napomena) + ' | ' +
          normPretraga(s.primer && s.primer.fr) + ' | ' + normPretraga(s.primer && s.primer.sr);
        if (!tokeni.every(x => sve.includes(x))) continue;
        const kljuc = t.id + '|' + fr + '|' + sr; // ista stavka u situaciji i u rečniku teme
        if (vidjeno.has(kljuc)) continue;
        vidjeno.add(kljuc);
        const delovi = [...fr.split(/\s*\/\s*/), ...kljucevi(s.fr).map(normPretraga), ...sr.split(/\s*[,;/]\s*/)]
          .map(x => x.replace(/\([^)]*\)/g, ' ').replace(/[.,;:!?…]+$/, '').replace(/\s+/g, ' ').trim())
          .flatMap(x => [x, x.replace(CLANOVI, '')]); // „la carte bancaire“ = „carte bancaire“
        const rang = delovi.includes(q) ? 0
          : naPocetku.test(glavno) ? 1
          : tokeni.every(x => glavno.includes(x)) ? 2 : 3;
        out.push({ stavka: s, tema: t, rang, red: out.length });
      }
    }
    return out.sort((a, b) => a.rang - b.rang || a.red - b.red);
  }

  const api = { norm, kljucevi, napraviIndeks, normPretraga, pretrazi };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Recnik = api;
})(this);
