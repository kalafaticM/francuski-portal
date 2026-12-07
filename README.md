# Le Français Quotidien — Svakodnevni francuski

Portal za učenje francuskog za odrasle polaznike koji govore srpski. Sadrži dijaloge iz svakodnevnih situacija, vokabular, gramatiku B1–B2, kviz i čitač francuskih tekstova sa prevodom na klik.

## Datoteke

| Datoteka | Šta je |
|---|---|
| `index.html` | Portal: situacije, Vokabular, Gramatika, Kviz i Čitanje |
| `citac.html` | Čitač francuskog: otvara PDF ili TXT i prevodi reč na koju klikneš |

Obe datoteke moraju biti u istom folderu, jer se međusobno povezuju relativnim linkovima.

## Pokretanje

Nije potrebna instalacija ni prevođenje koda. Može na dva načina:

- **Direktno:** dvaput klikni na `index.html` i otvoriće se u pretraživaču.
- **Preko lokalnog servera**, na primer Live Server u VS Code-u, pa otvori adresu koju server prikaže.

Potrebna je internet veza za fontove, za čitanje PDF-a (biblioteka pdf.js se učitava sa cdnjs.cloudflare.com) i za prevod u čitaču. Ostatak portala radi i bez interneta, samo sa rezervnim fontovima.

## Portal (`index.html`)

U navigaciji na vrhu bira se jedan od tabova:

- **Situacije** (Kafić, Restoran, Kupovina, Posao, Doktor, Apoteka, Put i orijentacija, Prevoz, Banka, Hotel): dijalog na francuskom sa prevodom, korisne fraze, objašnjenja i tipične greške.
- **Vokabular:** 12 tema sa po 30 reči. Klik na temu otvara tabelu sa prevodom i primerom rečenice, a polje za pretragu filtrira reči.
- **Gramatika:** 12 tema B1–B2 sa tabelama, pravilima i primerima.
- **Kviz:** 4 kategorije (Vokabular, Gramatika, Fraze, Mešovito). Svaka runda ima 20 nasumičnih pitanja iz seta od 40.
- **Čitanje:** kartica za Čitač francuskog i linkovi ka besplatnim tekstovima za početnike.

## Čitač francuskog (`citac.html`)

1. Otvori tab **Čitanje** na portalu i klikni na karticu **Čitač francuskog**.
2. Klikni **Izaberi PDF ili TXT** i izaberi datoteku sa svog uređaja, ili nalepi tekst u polje i klikni **Prikaži nalepljeni tekst**.
3. Klikni na bilo koju reč. Otvoriće se prozorčić sa prevodom.
4. U prozorčiću:
   - 🔊 izgovara reč na francuskom,
   - **Prevedi celu rečenicu** prevodi rečenicu u kojoj je ta reč,
   - ✕, taster Esc ili klik pored prozorčića ga zatvara.
5. Dugmićima **A−** i **A+** menjaš veličinu slova.

### Odakle preuzeti tekstove

Na tabu Čitanje nalaze se linkovi:

- [Lingua.com, tekstovi A1 i A2](https://lingua.com/french/reading/). Deo tekstova je besplatan, ostali traže Premium.
- [InfoBooks, francuski za početnike](https://infobooks.org/free-pdf-books/french-books/french-for-beginners/)
- [Project Gutenberg, Le Premier Livre](https://www.gutenberg.org/ebooks/48011). Najbolje je preuzeti verziju „Plain Text“ (TXT).

Preuzmi PDF ili TXT na svoj uređaj, pa ga otvori u čitaču.

### Šta treba znati

- **Privatnost:** datoteka se otvara samo na tvom uređaju i nigde se ne šalje. Na internet ide samo reč ili rečenica koju prevodiš.
- **Prevod** daje Google Prevodilac preko adrese koja nije zvanični API. Radi bez naloga i ključa, ali Google može da je promeni ili ograniči. Tada u prozorčiću piše „Prevod trenutno nije dostupan“.
- **Ćirilica i latinica:** prevod stiže ćirilicom, a čitač ga sam preslovljava u latinicu.
- **Kvalitet:** reč se prevodi bez okolnog teksta, pa rod i oblik ponekad nisu tačni („fatiguée“ daje „umoran“). Za pravi smisao koristi prevod cele rečenice.
- **Zapamćeni prevodi:** već prevedene reči čuvaju se u pretraživaču (localStorage), pa se drugi put ne traže ponovo. Brisanjem podataka sajta u pretraživaču brišu se i oni.
- **PDF:** prikazuje se samo tekst, bez slika i prvobitnog izgleda stranice. Skenirani PDF (stranice kao slike) nema tekst koji se može pročitati, i čitač to javlja porukom.

## Česti problemi

| Problem | Rešenje |
|---|---|
| „Cannot GET /citac.html“ | `citac.html` nije u istom folderu kao `index.html`. Vrati ga u isti folder. |
| „Biblioteka za PDF nije učitana“ | Nema internet veze ili je cdnjs.cloudflare.com blokiran. TXT i nalepljen tekst rade i bez nje. |
| „Prevod trenutno nije dostupan“ | Proveri internet vezu. Ako veza radi, Google je verovatno privremeno ograničio pristup, pa pokušaj kasnije. |
| PDF se otvori, ali nema teksta | PDF je skeniran. Potraži verziju sa pravim tekstom ili TXT. |
| 🔊 ne izgovara ništa | Pretraživač nema instaliran francuski glas. Dodaj ga u podešavanjima govora operativnog sistema. |

## Izmene sadržaja

- **Nova situacija:** u `index.html` dodaj dugme `nav-btn` sa `onclick="show('id',this)"` i blok `<div class="situation" id="id">` po uzoru na postojeće.
- **Vokabular:** objekat `VOCAB` u skripti na dnu `index.html`. Svaka reč je `["francuski", "srpski", "primer rečenice"]`.
- **Gramatika:** niz `GRAM`.
- **Kviz:** objekat `QD`, sa kategorijama `vocab`, `gram`, `fraze` i `mix`. Polje `ans` je redni broj tačnog odgovora u `opts`, a brojanje počinje od 0.

Tekst na portalu pisan je latinicom, na ekavici.
