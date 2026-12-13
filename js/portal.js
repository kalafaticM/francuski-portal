// Prikaz portala iz window.PODACI (data/podaci.js, generisan iz data/*.json).
// Situacije, Vokabular, Gramatika i Kviz se crtaju ovde; izgled je u index.html (CSS).

const PODACI = window.PODACI;
const TEME = PODACI.teme;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ── SITUACIJE ───────────────────────────────────────────
// Polja opis, zasto i objasnjenje su HTML (sadrže <em>, <strong>); ostalo je običan tekst.
// Kartice „fraze“ sa više od PRAG stavki prikazuju prvih VIDLJIVO (skriva se bar 3); ostale su u
// stranici, ali sakrivene (klasa tr-vise) dok se ne klikne „Prikaži još (N)“. Do PRAG stavki: cela kartica.
const VIDLJIVO = 8, PRAG = 10;

function renderKartica(k, sit, stavke, cls, sid) {
  const st = stavke.filter(s => s.odeljak === k.odeljak);
  let body = '';
  if (k.vrsta === 'dijalog') {
    body = `<div class="dialogue">${st.map(s =>
      `<div class="dl-line"><span class="dl-who${s.strana === 'b' ? ' b' : ''}">${esc(s.govornik)}</span><div class="dl-content"><div class="dl-fr" lang="fr">${dugmeGovor(s.fr)}${esc(s.fr)}</div><div class="dl-sr">${esc(s.sr)}</div></div></div>`).join('')}</div>`;
  } else if (k.vrsta === 'fraze') {
    const skriveno = st.length > PRAG ? st.length - VIDLJIVO : 0;
    const id = `fraze-${sid}-${k.odeljak}`;
    body = `<table class="phrase-table"${skriveno ? ` id="${esc(id)}"` : ''}>${st.map((s, i) =>
      `<tr${skriveno && i >= VIDLJIVO ? ' class="tr-vise"' : ''}><td class="fr-cell" lang="fr">${dugmeGovor(s.fr)}${esc(s.fr)}</td><td class="sr-cell">${esc(s.sr)}</td></tr>`).join('')}</table>`;
    if (skriveno) {
      body += `<button type="button" class="vbtn vise-btn" aria-expanded="false" aria-controls="${esc(id)}" data-skriveno="${skriveno}">Prikaži još (${skriveno})</button>`;
      cls += ' skraceno';
    }
  } else if (k.vrsta === 'pojmovi') {
    body = `<div class="vocab-grid">${st.map(s =>
      `<div class="vocab-item"><div class="vocab-fr" lang="fr">${dugmeGovor(s.fr)}${esc(s.fr)}</div><div class="vocab-sr">${esc(s.sr)}</div></div>`).join('')}</div>`;
  } else if (k.vrsta === 'zasto') {
    body = `<ul class="why-list">${(sit.zasto[k.odeljak] || []).map(h => `<li>${h}</li>`).join('')}</ul>`;
  } else if (k.vrsta === 'greske') {
    body = `<div class="error-list">${(sit.greske[k.odeljak] || []).map(g =>
      `<div class="error-item"><div class="error-wrong"><span class="tag-wrong">✗</span> ${esc(g.pogresno)}</div><div class="error-right"><span class="tag-right">✓</span> ${dugmeGovor(samoFr(g.ispravno))}<span lang="fr">${esc(g.ispravno)}</span></div><div class="error-note">${g.objasnjenje}</div></div>`).join('')}</div>`;
  }
  return `<div class="${cls}"><h3>${esc(k.naslov)}</h3>${body}</div>`;
}

function renderSituacije() {
  let html = '', prva = true;
  for (const t of TEME) {
    for (const [sid, sit] of Object.entries(t.situacije || {})) {
      const stavke = t.stavke.filter(s => s.situacija === sid);
      const delovi = sit.raspored.map(r => r.red
        ? `<div class="grid-2">${r.red.map(k => renderKartica(k, sit, stavke, 'card', sid)).join('')}</div>`
        : renderKartica(r, sit, stavke, 'card-full', sid)).join('');
      html += `<div class="situation${prva ? ' active' : ''}" id="${esc(sid)}"><div class="sit-header"><div class="sit-icon">${esc(sit.ikona)}</div><div><h2>${esc(sit.naslov)}</h2><p>${sit.opis}</p></div></div>${delovi}</div>`;
      prva = false;
    }
  }
  document.getElementById('vokabular').insertAdjacentHTML('beforebegin', html);
}
renderSituacije();

// „Prikaži još (N)“ / „Prikaži manje“: isto za sve situacije
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.vise-btn');
  if (!b) return;
  const kartica = b.closest('.skraceno');
  const otvori = b.getAttribute('aria-expanded') !== 'true';
  kartica.classList.toggle('prosireno', otvori);
  b.setAttribute('aria-expanded', String(otvori));
  b.textContent = otvori ? 'Prikaži manje' : `Prikaži još (${b.dataset.skriveno})`;
  // u redu sa dve kartice: proširena raste, druga ostaje gore u svojoj visini
  const red = kartica.parentElement;
  if (red.classList.contains('grid-2')) red.classList.toggle('ima-prosireno', !!red.querySelector('.prosireno'));
  // posle „Prikaži manje“ vrati pogled na karticu ako je njen vrh iznad ekrana
  if (!otvori && kartica.getBoundingClientRect().top < 0 && kartica.scrollIntoView) kartica.scrollIntoView({ block: 'start' });
});

// ── NAVIGATION ──────────────────────────────────────────
function show(id, btn) {
  document.querySelectorAll('.situation').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  btn.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  updateProgress(btn);
  osveziMeni();
}
function showSec(id, btn) { show(id, btn); }

// ── MOBILNI MENI (≤720px) ───────────────────────────────
// Panel se puni iz istih .nav-btn dugmadi; izbor stavke klikne originalno dugme.
function osveziMeni() {
  const akt = document.querySelector('#navInner .nav-btn.active');
  const t = document.getElementById('navTrenutno');
  if (t) t.textContent = akt ? akt.textContent.trim() : '';
  document.querySelectorAll('.meni-stavka').forEach(s => {
    const a = s._izvor === akt;
    s.classList.toggle('aktivna', a);
    if (a) s.setAttribute('aria-current', 'page'); else s.removeAttribute('aria-current');
  });
}
(function () {
  const dugme = document.getElementById('meniDugme'), panel = document.getElementById('meniPanel');
  const lista = document.getElementById('meniLista'), zatvoriBtn = document.getElementById('meniZatvori');
  if (!dugme || !panel || !lista || !zatvoriBtn) return;
  const izvori = Array.from(document.querySelectorAll('#navInner .nav-btn'));
  const jeSekcija = b => /^showSec\(/.test(b.getAttribute('onclick') || '');
  [['Situacije', b => !jeSekcija(b)], ['Učenje i čitanje', jeSekcija]].forEach(([naslov, uslov]) => {
    const deo = izvori.filter(uslov);
    if (!deo.length) return;
    const g = document.createElement('div');
    g.className = 'meni-grupa'; g.textContent = naslov;
    lista.appendChild(g);
    deo.forEach(izvor => {
      const s = document.createElement('button');
      s.type = 'button'; s.className = 'meni-stavka'; s._izvor = izvor;
      izvor.childNodes.forEach(n => s.appendChild(n.cloneNode(true)));
      s.addEventListener('click', () => { izvor.click(); zatvori(); });
      lista.appendChild(s);
    });
  });
  function otvori() {
    panel.hidden = false;
    dugme.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('meni-otvoren');
    (lista.querySelector('.meni-stavka.aktivna') || zatvoriBtn).focus();
  }
  function zatvori() {
    if (panel.hidden) return;
    panel.hidden = true;
    dugme.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('meni-otvoren');
    dugme.focus();
  }
  dugme.addEventListener('click', () => (panel.hidden ? otvori() : zatvori()));
  zatvoriBtn.addEventListener('click', zatvori);
  document.addEventListener('keydown', e => {
    if (panel.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); zatvori(); return; }
    if (e.key !== 'Tab') return;               // fokus ostaje u panelu
    const f = [zatvoriBtn, ...lista.querySelectorAll('.meni-stavka')];
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
  });
  // ako se prozor raširi preko 720px dok je panel otvoren, zatvori ga (i odblokiraj skrol)
  if (window.matchMedia) {
    const mq = window.matchMedia('(max-width: 720px)');
    const f = () => { if (!mq.matches) zatvori(); };
    if (mq.addEventListener) mq.addEventListener('change', f); else if (mq.addListener) mq.addListener(f);
  }
  osveziMeni();
})();

function updateProgress(btn) {
  const btns = Array.from(document.querySelectorAll('.nav-btn'));
  const idx = btns.indexOf(btn);
  const pct = ((idx + 1) / btns.length) * 100;
  document.getElementById('pbar').style.width = pct + '%';
}
updateProgress(document.querySelector('.nav-btn.active'));

// ── VOCABULARY ──────────────────────────────────────────
const recnik = t => t.stavke.filter(s => s.tip !== 'dijalog');
// 1 pojam, 2–4 pojma, 5+ pojmova (11–14 uvek „pojmova“)
function pojmova(n) {
  const d = n % 10, s = n % 100;
  if (d === 1 && s !== 11) return n + ' pojam';
  if (d >= 2 && d <= 4 && (s < 12 || s > 14)) return n + ' pojma';
  return n + ' pojmova';
}

// 1 rezultat, 2+ rezultata (11 rezultata)
const rezultata = n => n + (n % 10 === 1 && n % 100 !== 11 ? ' rezultat' : ' rezultata');

// ── NIVO: važi za kartice tema, pretragu, prozor teme i vežbanje ──
const NIVOI = ['A1', 'A2', 'B1', 'B2'];
let nivo = '';
try { const n = localStorage.getItem('vokabular-nivo'); if (NIVOI.includes(n)) nivo = n; } catch (e) { /* blokiran */ }
const uNivou = s => !nivo || s.nivo === nivo;
let otvorenaTema = null;

function postaviNivo(n) {
  nivo = NIVOI.includes(n) ? n : '';
  try { localStorage.setItem('vokabular-nivo', nivo); } catch (e) { /* blokiran */ }
  document.querySelectorAll('.nfil').forEach(b => b.classList.toggle('active', b.dataset.nivo === nivo));
  const sel = document.getElementById('vz-nivo');
  if (sel) sel.value = nivo;
  renderTeme();
  renderPretraga();
  if (otvorenaTema && document.getElementById('vmodal').classList.contains('open')) openVocab(otvorenaTema);
}

// ── IZGOVOR: provera glasa i govor su u js/glas.js; dugme 🔊 se vidi samo uz body.ima-glas ──
// function (ne const): renderKartica ga poziva pre ove linije, pri prvom crtanju situacija
function dugmeGovor(fr) {
  return `<button class="say" type="button" data-say="${esc(fr)}" title="Izgovor" aria-label="Izgovori na francuskom">🔊</button>`;
}
// Tekst za 🔊 kad isti element meša francuski i srpski (menja se samo ono što se izgovara, ne i prikaz):
// „fr = sr; fr = sr“ → „fr, fr“ (greške), srpske napomene u zagradi „(završeno)“ se izostavljaju (gramatika).
function samoFr(t) {
  return String(t).replace(/<[^>]*>/g, '').replace(/\s*\([^)]*\)/g, '')
    .split(';').map(d => d.split('=')[0].trim()).filter(Boolean).join(', ');
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.say');
  if (b && window.Glas) Glas.izgovori(b.dataset.say);
});

// ── ZAGLAVLJE: broj tema i stavki računa se iz podataka (teme bez reči se ne prikazuju) ──
(function() {
  const brojevi = TEME.map(t => recnik(t).length).filter(n => n);
  const n = brojevi.reduce((a, b) => a + b, 0);
  const el = id => document.getElementById(id);
  if (el('v-broj-tema')) el('v-broj-tema').textContent = brojevi.length + (brojevi.length % 10 >= 2 && brojevi.length % 10 <= 4 && (brojevi.length % 100 < 12 || brojevi.length % 100 > 14) ? ' teme' : ' tema');
  if (el('v-broj-stavki')) el('v-broj-stavki').textContent = n + (n % 10 === 1 && n % 100 !== 11 ? ' reč ili izraz' : ' reči i izraza');
})();

// ── KARTICE TEMA ──
function renderTeme() {
  const grid = document.getElementById('topic-grid');
  if (!grid) return;
  grid.replaceChildren();
  TEME.forEach(t => {
    const n = recnik(t).filter(uNivou).length;
    if (!n) return;
    const d = document.createElement('div');
    d.className = 'topic-card';
    d.onclick = () => openVocab(t.id);
    d.innerHTML = `<div class="tc-icon">${esc(t.ikona)}</div><h3>${esc(t.naslov)}</h3><div class="tc-sub">${esc(t.opis)} &nbsp;·&nbsp; ${pojmova(n)}${nivo ? ' (' + nivo + ')' : ''}</div>`;
    grid.appendChild(d);
  });
  if (!grid.children.length) grid.innerHTML = `<p class="vempty">Nema reči nivoa ${esc(nivo)}.</p>`;
}

// ── PRETRAGA KROZ SVE TEME (js/recnik.js) ──
const MAX_REZ = 100;
function renderPretraga() {
  const inp = document.getElementById('vq'), box = document.getElementById('vrez'), grid = document.getElementById('topic-grid');
  if (!inp || !box || !window.Recnik) return;
  const q = inp.value;
  if (!Recnik.normPretraga(q)) {
    box.hidden = true;
    box.innerHTML = '';
    grid.hidden = false;
    return;
  }
  const r = Recnik.pretrazi(TEME, q, nivo);
  grid.hidden = true;
  box.hidden = false;
  const uNivouTxt = nivo ? ` (nivo ${nivo})` : '';
  if (!r.length) {
    box.innerHTML = `<div class="vempty">Nema rezultata za „${esc(q.trim())}“${uNivouTxt}.</div>`;
    return;
  }
  box.innerHTML = `<div class="vres-info">${rezultata(r.length)}${uNivouTxt}${r.length > MAX_REZ ? ` · prikazano prvih ${MAX_REZ}` : ''}</div>` +
    '<table class="word-table"><thead><tr><th>Français</th><th>Srpski</th><th>Tema · nivo</th></tr></thead><tbody>' +
    r.slice(0, MAX_REZ).map(x => `<tr><td lang="fr">${dugmeGovor(x.stavka.fr)}${esc(x.stavka.fr)}</td>` +
      `<td>${esc(x.stavka.sr)}${x.stavka.napomena ? `<div class="vnote">${esc(x.stavka.napomena)}</div>` : ''}</td>` +
      `<td><a href="#" class="vtema" data-tema="${esc(x.tema.id)}">${esc(x.tema.ikona)} ${esc(x.tema.naslov)}</a> · ${esc(x.stavka.nivo)}</td></tr>`).join('') +
    '</tbody></table>';
}
(function() {
  const box = document.getElementById('vrez');
  if (box) box.addEventListener('click', e => {
    const a = e.target.closest('.vtema');
    if (a) { e.preventDefault(); openVocab(a.dataset.tema); }
  });
})();

// ── PROZOR TEME ──
function openVocab(id) {
  const t = TEME.find(x => x.id === id);
  otvorenaTema = id;
  document.getElementById('vmodal-title').textContent = t.ikona + ' ' + t.naslov + (nivo ? ' · ' + nivo : '');
  document.querySelector('#vmodal .vsearch').value = '';
  const st = recnik(t).filter(uNivou);
  document.getElementById('vtbody').innerHTML = st.length
    ? st.map(s => `<tr><td lang="fr">${dugmeGovor(s.fr)}${esc(s.fr)}<span class="ntag">${esc(s.nivo)}</span></td><td>${esc(s.sr)}</td><td lang="fr">${s.primer && s.primer.fr ? dugmeGovor(s.primer.fr) + esc(s.primer.fr) : ''}</td></tr>`).join('')
    : `<tr><td colspan="3" class="vempty">Nema reči nivoa ${esc(nivo)} u ovoj temi.</td></tr>`;
  document.getElementById('vmodal').classList.add('open');
}
function filterV(val) {
  document.querySelectorAll('#vtbody tr').forEach(r => {
    r.classList.toggle('wh', val.length > 0 && !r.textContent.toLowerCase().includes(val.toLowerCase()));
  });
}
function closeVMo(e) { if (e.target.id === 'vmodal') closeVM(); }
function closeVM() { document.getElementById('vmodal').classList.remove('open'); }

// ── VEŽBANJE: kartice za temu (ili sve teme) i nivo ──
// Klik na „Otkrij prevod“ pokazuje srpski; „Ne znam“ vraća karticu posle još 3 kartice u istoj rundi.
const RUNDA = 20;
let vz = null; // { izbor, red, ukupno, gotovo, znam, promaseno: Set, otkriveno }
const kljucStavke = s => s.fr + '|' + s.sr;

function otvoriVezbu(temaId) {
  closeVM();
  const sel = document.getElementById('vz-tema');
  if (!sel.options.length) {
    sel.innerHTML = '<option value="">Sve teme</option>' + TEME.filter(t => recnik(t).length)
      .map(t => `<option value="${esc(t.id)}">${esc(t.ikona)} ${esc(t.naslov)}</option>`).join('');
  }
  sel.value = temaId || '';
  document.getElementById('vz-nivo').value = nivo;
  document.getElementById('vezba').classList.add('open');
  novaRunda();
}
function zatvoriVezbu() { document.getElementById('vezba').classList.remove('open'); }
function zatvoriVezbuO(e) { if (e.target.id === 'vezba') zatvoriVezbu(); }

function novaRunda() {
  const tid = document.getElementById('vz-tema').value;
  const vidjeno = new Set(), sve = [];
  for (const t of TEME.filter(x => !tid || x.id === tid)) {
    for (const s of recnik(t).filter(uNivou)) {
      if (vidjeno.has(kljucStavke(s))) continue;
      vidjeno.add(kljucStavke(s));
      sve.push({ s, t });
    }
  }
  const izbor = shuffle(sve).slice(0, RUNDA);
  vz = { izbor, red: [...izbor], ukupno: izbor.length, gotovo: 0, znam: 0, promaseno: new Set(), otkriveno: false };
  renderVezba();
}

function otkrij() { vz.otkriveno = true; renderVezba(); }

function odgovor(znam) {
  const k = vz.red.shift();
  if (znam) {
    vz.gotovo++;
    if (!vz.promaseno.has(kljucStavke(k.s))) vz.znam++;
  } else {
    vz.promaseno.add(kljucStavke(k.s));
    vz.red.splice(Math.min(3, vz.red.length), 0, k);
  }
  vz.otkriveno = false;
  renderVezba();
}

function renderVezba() {
  const el = document.getElementById('vz-sadrzaj');
  if (!vz.ukupno) {
    el.innerHTML = `<div class="vempty">Nema reči za izabranu temu${nivo ? ' i nivo ' + esc(nivo) : ''}.</div>`;
    return;
  }
  if (!vz.red.length) {
    const ponovi = vz.izbor.filter(k => vz.promaseno.has(kljucStavke(k.s)));
    el.innerHTML = `<div class="qresult show vz-rez"><div class="rnum">${vz.znam}/${vz.ukupno}</div>` +
      `<div class="rmsg">${vz.znam === vz.ukupno ? '🎉 Sve reči iz prvog pokušaja!' : 'reči si znao/la iz prvog pokušaja.'}</div>` +
      (ponovi.length ? `<div class="tc-sub">Ove reči ponovi:</div><ul>${ponovi.map(k =>
        `<li><span lang="fr">${dugmeGovor(k.s.fr)}<i>${esc(k.s.fr)}</i></span> — ${esc(k.s.sr)}</li>`).join('')}</ul>` : '') +
      '<div class="vz-dugmad"><button class="rbtn" type="button" onclick="novaRunda()">Nova runda</button></div></div>';
    return;
  }
  const { s, t } = vz.red[0];
  const ponovo = vz.promaseno.has(kljucStavke(s));
  const otkriveno = vz.otkriveno
    ? `<div class="vz-sr">${esc(s.sr)}</div>` +
      (s.primer && s.primer.fr ? `<div class="vz-primer">${dugmeGovor(s.primer.fr)}<i lang="fr">${esc(s.primer.fr)}</i>${s.primer.sr ? '<br>' + esc(s.primer.sr) : ''}</div>` : '') +
      (s.napomena ? `<div class="vz-primer">💡 ${esc(s.napomena)}</div>` : '')
    : '';
  el.innerHTML =
    `<div class="qtop"><span class="qnum">Naučeno ${vz.gotovo}/${vz.ukupno}${ponovo ? ' · ↻ ponovo' : ''}</span><span class="qscore">✓ ${vz.znam} iz prvog pokušaja</span></div>` +
    `<div class="qprogress"><div class="qpbar" style="width:${vz.gotovo / vz.ukupno * 100}%"></div></div>` +
    `<div class="vz-kartica"><div class="vz-fr" lang="fr">${dugmeGovor(s.fr)}<span>${esc(s.fr)}</span></div>` +
    `<div class="tc-sub vz-tema">${esc(t.ikona)} ${esc(t.naslov)} · ${esc(s.nivo)}</div>${otkriveno}` +
    '<div class="vz-dugmad">' + (vz.otkriveno
      ? '<button class="vbtn vz-znam" type="button" onclick="odgovor(true)">✓ Znam</button><button class="vbtn vz-neznam" type="button" onclick="odgovor(false)">✗ Ne znam</button>'
      : '<button class="vbtn" type="button" onclick="otkrij()">Otkrij prevod</button>') +
    '</div></div>';
}

postaviNivo(nivo); // prvi prikaz kartica tema (i dugmadi nivoa)

// ── GRAMMAR ─────────────────────────────────────────────
const GRAM = PODACI.gramatika;

(function() {
  const tabs = document.getElementById('gram-tabs');
  const panels = document.getElementById('gram-panels');
  if (!tabs || !panels) return;
  GRAM.forEach((g, i) => {
    const btn = document.createElement('button');
    btn.className = 'gtab' + (i === 0 ? ' active' : '');
    btn.textContent = g.tab;
    btn.onclick = () => {
      document.querySelectorAll('.gtab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('#gram-panels > div').forEach(p => p.classList.remove('active'));
      document.getElementById('gp-' + g.id).classList.add('active');
    };
    tabs.appendChild(btn);
    const panel = document.createElement('div');
    panel.id = 'gp-' + g.id;
    if (i === 0) panel.classList.add('active');
    panel.innerHTML = `<div class="gram-grid">${g.cards.map(c => `
      <div class="gram-card">
        <div class="gram-head"><h3>${c.h}</h3><p>${c.s}</p></div>
        <div class="gram-body">${c.body}
          <div class="gram-examples">${c.ex.map(([fr,sr]) => `<div class="gram-ex"><div class="gfr" lang="fr">${dugmeGovor(samoFr(fr))}${fr}</div><div class="gsr">${sr}</div></div>`).join('')}</div>
        </div>
      </div>`).join('')}</div>`;
    panels.appendChild(panel);
  });
})();

// ── QUIZ ────────────────────────────────────────────────
const QD = PODACI.kviz;
const KVIZ_RUNDA = 20;
// Opis kviza računa se iz podataka: broj kategorija, veličina runde i seta pitanja.
(function() {
  const el = document.getElementById('q-opis');
  if (!el) return;
  const kat = Object.keys(QD).length, d = kat % 10, s = kat % 100;
  const duz = Object.values(QD).map(l => l.length), min = Math.min(...duz), max = Math.max(...duz);
  el.textContent = kat + (d >= 2 && d <= 4 && (s < 12 || s > 14) ? ' kategorije' : ' kategorija') +
    ' · ' + Math.min(KVIZ_RUNDA, min) + ' nasumičnih pitanja iz seta od ' + (min === max ? min : min + '–' + max) + ' · nov izbor svaki put.';
})();

let qCat='vocab', qIdx=0, qScore=0, qAnswered=false, qShuf=[];
function shuffle(a){const x=[...a];for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;}
function setQuiz(cat,el){qCat=cat;document.querySelectorAll('.qcat').forEach(b=>b.classList.remove('active'));el.classList.add('active');restartQuiz();}
function restartQuiz(){qIdx=0;qScore=0;qAnswered=false;qShuf=shuffle(QD[qCat]).slice(0,KVIZ_RUNDA);document.getElementById('quiz-main').style.display='block';document.getElementById('qresult').classList.remove('show');renderQ();}
function renderQ(){
  const q=qShuf[qIdx],n=qShuf.length;qAnswered=false;
  document.getElementById('qnum').textContent=`Pitanje ${qIdx+1}/${n}`;
  document.getElementById('qscore').textContent=`✓ ${qScore} tačnih`;
  document.getElementById('qpbar').style.width=`${((qIdx+1)/n)*100}%`;
  document.getElementById('qtext').textContent=q.q;
  const L=['A','B','C','D'];
  document.getElementById('qopts').innerHTML=q.opts.map((o,i)=>`<button class="qopt" onclick="checkA(${i})"><span class="qltr">${L[i]}</span>${o}</button>`).join('');
  const fb=document.getElementById('qfb');fb.className='qfb';fb.textContent='';
  document.getElementById('qnext').className='qnext';
}
function checkA(idx){
  if(qAnswered)return;qAnswered=true;
  const q=qShuf[qIdx];
  document.querySelectorAll('.qopt').forEach(b=>b.disabled=true);
  const fb=document.getElementById('qfb');
  if(idx===q.ans){qScore++;document.querySelectorAll('.qopt')[idx].classList.add('ok');fb.textContent='✓ Tačno! Très bien!';fb.className='qfb ok show';}
  else{document.querySelectorAll('.qopt')[idx].classList.add('ko');document.querySelectorAll('.qopt')[q.ans].classList.add('ok');fb.textContent=`✗ Netačno. Tačan: ${q.opts[q.ans]}`;fb.className='qfb ko show';}
  document.getElementById('qscore').textContent=`✓ ${qScore} tačnih`;
  document.getElementById('qnext').className='qnext show';
}
function nextQ(){qIdx++;if(qIdx>=qShuf.length)showRes();else renderQ();}
function showRes(){
  document.getElementById('quiz-main').style.display='none';
  const res=document.getElementById('qresult');res.classList.add('show');
  const n=qShuf.length,p=(qScore/n)*100;
  document.getElementById('rmsg').textContent=p===100?'🎉 Parfait! Savršen rezultat!':p>=80?'👏 Très bien! Odlično vladanje gradivom.':p>=60?'👍 Bien! Još malo vežbe.':p>=40?'📚 Pas mal! Vrati se na lekcije.':'💪 Continue! Ponovi gradivo.';
  document.getElementById('rnum').textContent=`${qScore}/${n}`;
}
restartQuiz();

// ── BIBLIOTEKA ──────────────────────────────────────────
// Kartice knjiga iz window.KATALOG (data/knjige/katalog.js); čitanje je u biblioteka.html.
// „Nastavi čitanje“ čita poziciju koju biblioteka.html čuva u localStorage („biblioteka-stanje“).
(function() {
  const grid = document.getElementById('biblioteka-grid');
  if (!grid) return;
  const KATALOG = window.KATALOG || [];
  if (!KATALOG.length) {
    grid.innerHTML = '<p class="tc-sub">Katalog knjiga nije učitan (nedostaje data/knjige/katalog.js).</p>';
    return;
  }
  let knjige = {};
  try { knjige = (JSON.parse(localStorage.getItem('biblioteka-stanje')) || {}).knjige || {}; } catch (e) { /* nema */ }
  KATALOG.forEach(k => {
    const s = knjige[k.id];
    const nastavi = s && Number.isInteger(s.p) && s.p >= 1 && s.p <= k.poglavlja;
    const a = document.createElement('a');
    a.className = 'topic-card';
    a.href = `biblioteka.html#${encodeURIComponent(k.id)}${nastavi ? '/' + s.p : ''}`;
    a.innerHTML = `<div class="tc-icon">📖</div><h3>${esc(k.naslov)}</h3>` +
      `<div class="tc-sub">${esc(k.autor)} &nbsp;·&nbsp; ${esc(k.nivo)} &nbsp;·&nbsp; ${esc(k.poglavlja)} pogl.</div>` +
      (nastavi ? `<div class="tc-nastavi">▶ Nastavi čitanje: ${esc(k.naslovi[s.p - 1])}</div>` : '');
    grid.appendChild(a);
  });
})();

// index.html#biblioteka (povratak iz biblioteka.html) otvara tab Biblioteka
if (location.hash === '#biblioteka') {
  const b = document.getElementById('nav-biblioteka');
  if (b) show('biblioteka', b);
}
