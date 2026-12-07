// Rečnik portala: osnovne reči iz data/*.json i pretraga po obliku reči.
// Radi u pretraživaču (window.Recnik) i u Node-u (require), zbog alatki i testova.
(function (root) {
  const CLANOVI = /^(le|la|les|un|une|des|du|de la|de l'|l'|d'|se|s')\s*/i;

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

  const api = { norm, kljucevi, napraviIndeks };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Recnik = api;
})(this);
