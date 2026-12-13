// Klik-prevod: francuski tekst postaje klikabilan, a klik na reč otvara prozorčić sa prevodom.
// Redosled izvora:
//   1) rečnik portala (data/podaci.js + js/recnik.js), tačan i osnovni oblik reči; ništa se ne šalje;
//   2) spoljni prevod (Google Prevodilac), uz oznaku „⚠ automatski prevod, proveri“.
//      Šalje se samo reč (malim slovima) ili, na zahtev, rečenica; bez kolačića i bez adrese stranice.
// Koriste ga citac.html i biblioteka.html. Stil je u css/klik-prevod.css. Izgovor: js/glas.js (učitati pre ovog fajla).
//
// API (window.KlikPrevod):
//   prikazi(kontejner, tekst)          ceo tekst kao rečenice sa klikabilnim rečima
//   prikaziPasuse(kontejner, pasusi)   svaki pasus kao <p data-i>, unutra rečenice i reči
//   zatvori()                          zatvara prozorčić
//   pozicioniraj()                     ponovo smešta prozorčić (npr. posle promene veličine slova)
(function () {
  // ── PODELA TEKSTA ─────────────────────────────────────
  const L = "A-Za-zÀ-ÖØ-öø-ÿŒœÆæ";
  const WORD_RE = new RegExp(`[${L}]+(?:['’][${L}]+)*(?:-[${L}]+)*`, 'g');
  const ELISION_RE = /^(l|d|j|n|s|c|m|t|qu|jusqu|lorsqu|puisqu)(['’])(.+)$/i;
  const SENT_RE = /[^.!?…]*[.!?…]+["»”)]*\s*|[^.!?…]+$/g;

  function span(cls, txt) {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = txt;
    return s;
  }

  function addWords(parent, str) {
    let last = 0;
    for (const m of str.matchAll(WORD_RE)) {
      if (m.index > last) parent.appendChild(document.createTextNode(str.slice(last, m.index)));
      const el = ELISION_RE.exec(m[0]);
      // „l'homme“ → „l'“ + „homme“, ali „aujourd'hui“ ostaje cela reč
      if (el && !/^aujourd/i.test(m[0])) {
        parent.appendChild(span('w', el[1] + el[2]));
        parent.appendChild(span('w', el[3]));
      } else {
        parent.appendChild(span('w', m[0]));
      }
      last = m.index + m[0].length;
    }
    if (last < str.length) parent.appendChild(document.createTextNode(str.slice(last)));
  }

  function recenice(parent, tekst) {
    for (const m of tekst.matchAll(SENT_RE)) {
      if (!m[0]) continue;
      const s = span('s', '');
      addWords(s, m[0]);
      parent.appendChild(s);
    }
  }

  function povezi(kontejner) {
    if (kontejner.dataset.klikPrevod) return;
    kontejner.dataset.klikPrevod = '1';
    kontejner.addEventListener('click', e => {
      const w = e.target.closest('.w');
      if (w) { e.stopPropagation(); openPop(w); }
    });
  }

  function prikazi(kontejner, tekst) {
    zatvori();
    const frag = document.createDocumentFragment();
    recenice(frag, tekst);
    kontejner.replaceChildren(frag);
    povezi(kontejner);
  }

  function prikaziPasuse(kontejner, pasusi) {
    zatvori();
    const frag = document.createDocumentFragment();
    pasusi.forEach((t, i) => {
      const p = document.createElement('p');
      p.dataset.i = i;
      recenice(p, t);
      frag.appendChild(p);
    });
    kontejner.replaceChildren(frag);
    povezi(kontejner);
  }

  // ── PREVOD ────────────────────────────────────────────
  const CYR = {'а':'a','б':'b','в':'v','г':'g','д':'d','ђ':'đ','е':'e','ж':'ž','з':'z','и':'i','ј':'j','к':'k','л':'l','љ':'lj','м':'m','н':'n','њ':'nj','о':'o','п':'p','р':'r','с':'s','т':'t','ћ':'ć','у':'u','ф':'f','х':'h','ц':'c','ч':'č','џ':'dž','ш':'š'};
  function toLatin(s) {
    return s.replace(/[Ѐ-ӿ]/g, ch => {
      const lo = ch.toLowerCase(), lat = CYR[lo];
      if (lat === undefined) return ch;
      return ch === lo ? lat : lat.charAt(0).toUpperCase() + lat.slice(1);
    });
  }

  // v2: stari keš („citac-prevodi“) je mogao da sačuva pogrešne prevode reči sa velikim slovom
  // (npr. „Quotidien“ → „Daili“), pa se više ne koristi.
  const CACHE_KEY = 'citac-prevodi-v2';
  let cache = {};
  try { localStorage.removeItem('citac-prevodi'); } catch (e) { /* blokiran */ }
  try { cache = JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; } catch (e) { cache = {}; }
  function saveCache() {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (e) { /* pun ili blokiran */ }
  }

  // Rečnik portala; pravi se pri prvom kliku. Ako se nije učitao, ostaje samo spoljni prevod.
  let indeks;
  function INDEKS() {
    if (indeks === undefined) {
      indeks = (window.PODACI && window.Recnik)
        ? window.Recnik.napraviIndeks(window.PODACI.teme, window.PODACI.oblici) : null;
    }
    return indeks;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const AUTO = '<span class="src src-auto">⚠ automatski prevod, proveri</span>';

  async function translate(q) {
    const key = q.toLowerCase();
    if (cache[key]) return cache[key];
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=fr&tl=sr&dt=t&q=' + encodeURIComponent(q);
    // bez kolačića i bez adrese stranice (Referer)
    const res = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const out = toLatin((data[0] || []).map(p => p[0]).join('').trim());
    if (!out) throw new Error('prazan odgovor');
    cache[key] = out;
    saveCache();
    return out;
  }

  // ── POPUP ─────────────────────────────────────────────
  let pop, popWord, popTr, popSentBtn, popSent;
  let current = null; // { word, sentence, wEl, sEl }

  function napraviPopup() {
    if (pop) return;
    pop = document.getElementById('pop');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'pop';
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('aria-label', 'Prevod');
      pop.innerHTML =
        '<div class="pop-head"><div id="pop-word" lang="fr"></div><div class="pop-btns">' +
        '<button class="ibtn" type="button" id="pop-say" title="Izgovor" aria-label="Izgovor">🔊</button>' +
        '<button class="ibtn" type="button" id="pop-close" title="Zatvori" aria-label="Zatvori">✕</button>' +
        '</div></div><div id="pop-tr"></div>' +
        '<button class="btn" type="button" id="pop-sent-btn">Prevedi celu rečenicu</button><div id="pop-sent"></div>';
      document.body.appendChild(pop);
    }
    popWord = document.getElementById('pop-word');
    popTr = document.getElementById('pop-tr');
    popSentBtn = document.getElementById('pop-sent-btn');
    popSent = document.getElementById('pop-sent');

    popSentBtn.addEventListener('click', prevediRecenicu);
    document.getElementById('pop-say').addEventListener('click', izgovori);
    document.getElementById('pop-close').addEventListener('click', zatvori);
    pop.addEventListener('click', e => e.stopPropagation());
  }

  function placePop(target) {
    const r = target.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight, m = 8;
    const left = Math.min(Math.max(m, r.left), window.innerWidth - pw - m);
    let top = r.bottom + m;
    if (top + ph > window.innerHeight - m) top = Math.max(m, r.top - ph - m);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function clearSel() {
    if (!current) return;
    current.wEl.classList.remove('sel');
    if (current.sEl) current.sEl.classList.remove('sel');
  }

  function zatvori() {
    clearSel();
    current = null;
    if (pop) pop.classList.remove('open');
  }

  function pozicioniraj() {
    if (current) placePop(current.wEl);
  }

  async function openPop(wEl) {
    napraviPopup();
    clearSel();
    const sEl = wEl.closest('.s');
    const word = wEl.textContent.replace(/['’]$/, '');
    current = { word, sentence: (sEl ? sEl.textContent : word).trim().replace(/\s+/g, ' '), wEl, sEl };
    wEl.classList.add('sel');

    popWord.textContent = wEl.textContent;
    popTr.textContent = 'Prevodim…';
    popTr.className = 'muted';
    popSent.className = '';
    popSent.textContent = '';
    popSentBtn.disabled = false;
    pop.classList.add('open');
    placePop(wEl);

    // 1) rečnik portala (tačan oblik, pa osnovni oblik iz tabele oblika)
    const idx = INDEKS();
    const hits = idx ? idx.nadji(word) : [];
    if (hits.length) {
      popTr.className = '';
      popTr.innerHTML = '<span class="src src-rec">📘 Rečnik portala</span>' + hits.slice(0, 3).map(h =>
        `<div class="hit"><div>${esc(h.stavka.sr)}</div>` +
        `<div class="hit-meta"><i>${esc(h.stavka.fr)}</i> · ${esc(h.tema.naslov)} · ${esc(h.stavka.nivo)}</div>` +
        (h.stavka.napomena ? `<div class="hit-note">${esc(h.stavka.napomena)}</div>` : '') + '</div>').join('');
      placePop(wEl);
      return;
    }

    // 2) spoljni prevod; reč se šalje malim slovima, jer Google samostalnu reč
    //    sa velikim slovom tumači kao ime („Quotidien“ → „Daili“)
    const mine = current;
    try {
      const tr = await translate(word.toLowerCase());
      if (current !== mine) return;
      popTr.innerHTML = AUTO + `<div>${esc(tr)}</div>`;
      popTr.className = '';
    } catch (err) {
      if (current !== mine) return;
      popTr.textContent = 'Prevod trenutno nije dostupan (proveri internet vezu).';
    }
    placePop(wEl);
  }

  async function prevediRecenicu() {
    if (!current) return;
    const mine = current;
    if (current.sEl) current.sEl.classList.add('sel');
    popSentBtn.disabled = true;
    popSent.textContent = 'Prevodim rečenicu…';
    popSent.className = 'show';
    placePop(current.wEl);
    try {
      const tr = await translate(current.sentence);
      if (current !== mine) return;
      popSent.innerHTML = AUTO + `<div>${esc(tr)}</div>`;
    } catch (err) {
      if (current !== mine) return;
      popSent.textContent = 'Prevod rečenice trenutno nije dostupan.';
      popSentBtn.disabled = false;
    }
    placePop(current.wEl);
  }

  // isti glas i ista provera kao u portalu (js/glas.js); bez francuskog glasa 🔊 je sakriven (css)
  function izgovori() {
    if (current && window.Glas) Glas.izgovori(current.word);
  }

  document.addEventListener('click', zatvori);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') zatvori(); });
  window.addEventListener('resize', pozicioniraj);
  window.addEventListener('scroll', pozicioniraj, { passive: true });

  window.KlikPrevod = { prikazi, prikaziPasuse, zatvori, pozicioniraj };
})();
