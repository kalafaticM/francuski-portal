// Prikaz portala iz window.PODACI (data/podaci.js, generisan iz data/*.json).
// Situacije, Vokabular, Gramatika i Kviz se crtaju ovde; izgled je u index.html (CSS).

const PODACI = window.PODACI;
const TEME = PODACI.teme;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ── SITUACIJE ───────────────────────────────────────────
// Polja opis, zasto i objasnjenje su HTML (sadrže <em>, <strong>); ostalo je običan tekst.
function renderKartica(k, sit, stavke, cls) {
  const st = stavke.filter(s => s.odeljak === k.odeljak);
  let body = '';
  if (k.vrsta === 'dijalog') {
    body = `<div class="dialogue">${st.map(s =>
      `<div class="dl-line"><span class="dl-who${s.strana === 'b' ? ' b' : ''}">${esc(s.govornik)}</span><div class="dl-content"><div class="dl-fr">${esc(s.fr)}</div><div class="dl-sr">${esc(s.sr)}</div></div></div>`).join('')}</div>`;
  } else if (k.vrsta === 'fraze') {
    body = `<table class="phrase-table">${st.map(s =>
      `<tr><td class="fr-cell">${esc(s.fr)}</td><td class="sr-cell">${esc(s.sr)}</td></tr>`).join('')}</table>`;
  } else if (k.vrsta === 'pojmovi') {
    body = `<div class="vocab-grid">${st.map(s =>
      `<div class="vocab-item"><div class="vocab-fr">${esc(s.fr)}</div><div class="vocab-sr">${esc(s.sr)}</div></div>`).join('')}</div>`;
  } else if (k.vrsta === 'zasto') {
    body = `<ul class="why-list">${(sit.zasto[k.odeljak] || []).map(h => `<li>${h}</li>`).join('')}</ul>`;
  } else if (k.vrsta === 'greske') {
    body = `<div class="error-list">${(sit.greske[k.odeljak] || []).map(g =>
      `<div class="error-item"><div class="error-wrong"><span class="tag-wrong">✗</span> ${esc(g.pogresno)}</div><div class="error-right"><span class="tag-right">✓</span> ${esc(g.ispravno)}</div><div class="error-note">${g.objasnjenje}</div></div>`).join('')}</div>`;
  }
  return `<div class="${cls}"><h3>${esc(k.naslov)}</h3>${body}</div>`;
}

function renderSituacije() {
  let html = '', prva = true;
  for (const t of TEME) {
    for (const [sid, sit] of Object.entries(t.situacije || {})) {
      const stavke = t.stavke.filter(s => s.situacija === sid);
      const delovi = sit.raspored.map(r => r.red
        ? `<div class="grid-2">${r.red.map(k => renderKartica(k, sit, stavke, 'card')).join('')}</div>`
        : renderKartica(r, sit, stavke, 'card-full')).join('');
      html += `<div class="situation${prva ? ' active' : ''}" id="${esc(sid)}"><div class="sit-header"><div class="sit-icon">${esc(sit.ikona)}</div><div><h2>${esc(sit.naslov)}</h2><p>${sit.opis}</p></div></div>${delovi}</div>`;
      prva = false;
    }
  }
  document.getElementById('vokabular').insertAdjacentHTML('beforebegin', html);
}
renderSituacije();

// ── NAVIGATION ──────────────────────────────────────────
function show(id, btn) {
  document.querySelectorAll('.situation').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  btn.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  updateProgress(btn);
}
function showSec(id, btn) { show(id, btn); }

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

(function() {
  const grid = document.getElementById('topic-grid');
  if (!grid) return;
  TEME.forEach(t => {
    const n = recnik(t).length;
    if (!n) return;
    const d = document.createElement('div');
    d.className = 'topic-card';
    d.onclick = () => openVocab(t.id);
    d.innerHTML = `<div class="tc-icon">${esc(t.ikona)}</div><h3>${esc(t.naslov)}</h3><div class="tc-sub">${esc(t.opis)} &nbsp;·&nbsp; ${pojmova(n)}</div>`;
    grid.appendChild(d);
  });
})();

function openVocab(id) {
  const t = TEME.find(x => x.id === id);
  document.getElementById('vmodal-title').textContent = t.ikona + ' ' + t.naslov;
  document.querySelector('.vsearch').value = '';
  document.getElementById('vtbody').innerHTML = recnik(t).map(s =>
    `<tr><td>${esc(s.fr)}</td><td>${esc(s.sr)}</td><td>${esc(s.primer && s.primer.fr)}</td></tr>`).join('');
  document.getElementById('vmodal').classList.add('open');
}
function filterV(val) {
  document.querySelectorAll('#vtbody tr').forEach(r => {
    r.classList.toggle('wh', val.length > 0 && !r.textContent.toLowerCase().includes(val.toLowerCase()));
  });
}
function closeVMo(e) { if (e.target.id === 'vmodal') closeVM(); }
function closeVM() { document.getElementById('vmodal').classList.remove('open'); }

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
          <div class="gram-examples">${c.ex.map(([fr,sr]) => `<div class="gram-ex"><div class="gfr">${fr}</div><div class="gsr">${sr}</div></div>`).join('')}</div>
        </div>
      </div>`).join('')}</div>`;
    panels.appendChild(panel);
  });
})();

// ── QUIZ ────────────────────────────────────────────────
const QD = PODACI.kviz;

let qCat='vocab', qIdx=0, qScore=0, qAnswered=false, qShuf=[];
function shuffle(a){const x=[...a];for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;}
function setQuiz(cat,el){qCat=cat;document.querySelectorAll('.qcat').forEach(b=>b.classList.remove('active'));el.classList.add('active');restartQuiz();}
function restartQuiz(){qIdx=0;qScore=0;qAnswered=false;qShuf=shuffle(QD[qCat]).slice(0,20);document.getElementById('quiz-main').style.display='block';document.getElementById('qresult').classList.remove('show');renderQ();}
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
