// Izgovor (speechSynthesis, francuski glas). Koriste ga index.html (js/portal.js), citac.html i
// biblioteka.html (js/klik-prevod.js), pa je provera glasa ista svuda.
//   body.ima-glas       postoji francuski glas: dugmad 🔊 se vide
//   body.glas-proveren  provera je završena: tek tada se sme pokazati poruka da glasa nema
// API (window.Glas): izgovori(tekst), ocisti(tekst), ima()
(function () {
  const podrzano = 'speechSynthesis' in window;
  let glasFr = null;
  function proveri() {
    glasFr = podrzano ? speechSynthesis.getVoices().find(v => /^fr([-_]|$)/i.test(v.lang)) || null : null;
    document.body.classList.toggle('ima-glas', !!glasFr);
  }
  const zavrsi = () => document.body.classList.add('glas-proveren');
  if (podrzano) {
    proveri();
    const promena = () => { proveri(); zavrsi(); };
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', promena);
    else speechSynthesis.onvoiceschanged = promena;
    setTimeout(zavrsi, 1500); // bez glasova neki pretraživači nikad ne jave voiceschanged
  } else zavrsi();

  // Samo tekst koji se izgovara; podaci se ne menjaju.
  function ocisti(tekst) {
    return String(tekst)
      .replace(/(\p{L})\(\p{Ll}{1,3}\)/gu, '$1') // Enchanté(e) → Enchanté, végétarien(ne) → végétarien
      .replace(/…|\.\.\./g, ' ')                   // Je voudrais… → Je voudrais
      .replace(/\s*\/\s*/g, ', ')                    // saignant / à point → saignant, à point
      .replace(/\s*→\s*/g, ', ')                     // «Je suis fatigué.» → qu'il était fatigué.
      .replace(/\s+/g, ' ').trim();
  }
  function izgovori(tekst) {
    if (!glasFr) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(ocisti(tekst));
    u.lang = glasFr.lang || 'fr-FR';
    u.voice = glasFr;
    speechSynthesis.speak(u);
  }
  window.Glas = { izgovori, ocisti, ima: () => !!glasFr };
})();
