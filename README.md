# Le Français Quotidien — Svakodnevni francuski

Portal za učenje francuskog za odrasle polaznike koji govore srpski. Sadrži dijaloge iz svakodnevnih situacija, vokabular, gramatiku B1–B2, kviz i čitač francuskih tekstova sa prevodom na klik.

## Datoteke

| Datoteka | Šta je |
|---|---|
| `index.html` | Portal: izgled (CSS) i okvir stranice |
| `citac.html` | Čitač francuskog: otvara PDF ili TXT i prevodi reč na koju klikneš |
| `biblioteka.html` | Biblioteka: knjige u javnom vlasništvu, po poglavljima, sa prevodom na klik |
| `data/knjige/` | `katalog.json` (spisak knjiga), `katalog.js` (generisan) i poglavlja `<id>/NN.js` (generisana) |
| `js/klik-prevod.js`, `css/klik-prevod.css` | Prevod na klik (rečnik, pa Google), zajednički za čitač i biblioteku |
| `data/*.json` | Sav sadržaj: jedna datoteka po temi, plus `teme.json` (redosled), `gramatika.json` i `kviz.json` |
| `data/oblici.json` | Oblici reči (množina, rod, glagolski oblici), izvedeni iz Lexique-a; generisan |
| `data/podaci.js` | Sav sadržaj spojen u jedan fajl koji stranice učitavaju; generisan |
| `js/portal.js` | Prikaz situacija, Vokabulara, Gramatike i Kviza iz podataka |
| `js/recnik.js` | Pretraga rečnika po obliku reči (čitač, biblioteka) i pretraga kroz sve teme (Vokabular) |
| `tools/` | Alatke za Node: `build.js`, `provera.js`, `oblici.js`, `knjige.js`, `test-pretraga.js`; za pokrivenost rečnika `lema.js`, `izvor-reci.js`, `pokrivenost.js` |

Sve mora ostati u istoj strukturi foldera, jer se datoteke povezuju relativnim putanjama.

## Pokretanje

Nije potrebna instalacija ni prevođenje koda. Može na dva načina:

- **Direktno:** dvaput klikni na `index.html` i otvoriće se u pretraživaču.
- **Preko lokalnog servera**, na primer Live Server u VS Code-u, pa otvori adresu koju server prikaže.

Potrebna je internet veza za fontove, za čitanje PDF-a (biblioteka pdf.js se učitava sa cdnjs.cloudflare.com) i za prevod u čitaču. Ostatak portala radi i bez interneta, samo sa rezervnim fontovima.

## Portal (`index.html`)

U navigaciji na vrhu bira se jedan od tabova:

- **Situacije** (Kafić, Restoran, Kupovina, Posao, Doktor, Apoteka, Put i orijentacija, Prevoz, Banka, Hotel): dijalog na francuskom sa prevodom, korisne fraze, objašnjenja i tipične greške.
- **Vokabular:** reči i izrazi po temama. Klik na temu otvara tabelu sa prevodom i primerom rečenice, a polje za pretragu u njoj filtrira reči.
  - **Pretraga kroz sve teme** (polje iznad tema) traži i francuski i srpski. Akcenti i kvačice se ne moraju kucati („cafe“ nalazi „café“, „cesto“ nalazi „često“). Ako upit ima više reči, svaka mora da postoji u reči, prevodu, napomeni ili primeru. Tačan pogodak ide prvi. Rezultat prikazuje temu i nivo, a klik na temu je otvara.
  - **Filter po nivou** (Svi, A1, A2, B1, B2) važi za kartice tema, pretragu, tabelu teme i vežbanje. Izabrani nivo se pamti.
  - **🔊 Izgovor** postoji u rezultatima pretrage, u tabeli teme i na karticama za vežbanje. Dugme se vidi samo ako pretraživač ima francuski glas.
  - **🃏 Vežbanje:** do 20 nasumičnih kartica iz izabrane teme (ili svih tema) i nivoa. „Otkrij prevod“ pokazuje srpski, posle toga biraš „Znam“ ili „Ne znam“. Kartica koju ne znaš vraća se posle još tri kartice. Na kraju se vidi koliko reči si znao/la iz prvog pokušaja i koje treba ponoviti.
- **Gramatika:** 12 tema B1–B2 sa tabelama, pravilima i primerima.
- **Kviz:** 4 kategorije (Vokabular, Gramatika, Fraze, Mešovito). Svaka runda ima 20 nasumičnih pitanja iz seta od 40.
- **Čitanje:** kartica za Čitač francuskog i linkovi ka besplatnim tekstovima za početnike.
- **Biblioteka:** kartice knjiga; klik otvara knjigu u `biblioteka.html`, a „Nastavi čitanje“ otvara poglavlje na kome si stao.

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

- **Odakle je prevod:**
  1. Prvo se reč traži u rečniku portala (`data/*.json`), i u tačnom obliku i u osnovnom obliku („chambres“ → „la chambre“). Pogodak ima oznaku **📘 Rečnik portala**, uz temu i nivo.
  2. Ako reči nema u rečniku, prevod daje Google Prevodilac, uz oznaku **⚠ automatski prevod, proveri**. Prevod cele rečenice uvek dolazi odatle i uvek nosi tu oznaku.
- **Privatnost:** datoteka se otvara samo na tvom uređaju i nigde se ne šalje. Na internet ide samo reč koje nema u rečniku ili rečenica koju prevodiš.
- **Google Prevodilac** se koristi preko adrese koja nije zvanični API. Radi bez naloga i ključa, ali Google može da je promeni ili ograniči. Tada u prozorčiću piše „Prevod trenutno nije dostupan“. Reč se šalje malim slovima, jer Google samostalnu reč sa velikim slovom tumači kao ime („Quotidien“ je davalo „Daili“).
- **Ćirilica i latinica:** automatski prevod stiže ćirilicom, a čitač ga sam preslovljava u latinicu.
- **Kvalitet automatskog prevoda:** reč se prevodi bez okolnog teksta, pa rod i oblik ponekad nisu tačni („fatiguée“ daje „umoran“). Za pravi smisao koristi prevod cele rečenice.
- **Zapamćeni prevodi:** automatski prevodi čuvaju se u pretraživaču (localStorage), pa se drugi put ne traže ponovo. Brisanjem podataka sajta u pretraživaču brišu se i oni.
- **PDF:** prikazuje se samo tekst, bez slika i prvobitnog izgleda stranice. Skenirani PDF (stranice kao slike) nema tekst koji se može pročitati, i čitač to javlja porukom.

## Biblioteka (`biblioteka.html`)

Kratke francuske knjige u javnom vlasništvu, preuzete sa Project Gutenberga:

| Knjiga | Autor | Nivo (procena) | Poglavlja | Veličina |
|---|---|---|---|---|
| Les malheurs de Sophie | Comtesse de Ségur | A2–B1 | 23 | 200 KB |
| Contes choisis de la famille | Braća Grimm (prevod iz 19. veka) | B1 | 20 | 60 KB |
| Riquet à la Houppe | Charles Perrault | B1 | 3 | 12 KB |
| Fables, Livre I | Jean de La Fontaine | B2 (stih) | 24 | 43 KB |

1. Izaberi knjigu, pa poglavlje u sadržaju (ili **Nastavi čitanje**).
2. Klik na reč otvara isti prozorčić sa prevodom kao u čitaču.
3. **A− / A+** menjaju veličinu slova, a **☀ / ☾** prebacuju oblast za čitanje na svetlu ili tamnu pozadinu.
4. **← Prethodno** i **Sledeće poglavlje →** su iznad i ispod teksta.

Pretraživač pamti (localStorage, ključ `biblioteka-stanje`) poglavlje i pasus na kome si stao u svakoj knjizi, kao i veličinu slova i temu. Pamćenje važi samo za taj pretraživač na tom uređaju.

Poglavlje se učitava tek kad ga otvoriš, kao poseban `<script>`, pa biblioteka radi i kad se `index.html` otvori dvoklikom. Ispod svake knjige stoje izvor i licenca.

**Nova knjiga:**

1. Dodaj je u `data/knjige/katalog.json` (`id`, `naslov`, `autor`, `autorZivot`, `godina`, `nivo`, `nivoObrazlozenje`, `stih`, `pg` = broj eBook-a na gutenberg.org, `napomena`). Ako je knjiga u stihu (`"stih": true`), a neka poglavlja su u prozi, navedi njihove naslove u `"proza"` (kod La Fontainea: `["Préface"]`). Samo tekstovi u javnom vlasništvu: autor (i prevodilac) umro pre više od 70 godina.
2. U `tools/knjige.js` dodaj pravilo podele u `PODELA` (kako se prepoznaju naslovi poglavlja te knjige).
3. Pokreni:

```
node tools/knjige.js    # preuzme tekst u tools/.knjige/, očisti ga, podeli na poglavlja, dopuni katalog.json
node tools/build.js     # napravi data/knjige/katalog.js
node tools/provera.js   # proveri katalog i sva poglavlja
```

`knjige.js` uklanja zaglavlje i licencu Project Gutenberga i proverava da se pri podeli nije izgubila nijedna reč. Polje `lakoUdeo` je udeo reči čija je osnovna reč česta (prema Lexique-u). To je samo pomoć pri proceni: `nivo` se upisuje ručno, jer broj ne vidi stih ni stari jezik.

## Česti problemi

| Problem | Rešenje |
|---|---|
| „Cannot GET /citac.html“ | `citac.html` nije u istom folderu kao `index.html`. Vrati ga u isti folder. |
| „Biblioteka za PDF nije učitana“ | Nema internet veze ili je cdnjs.cloudflare.com blokiran. TXT i nalepljen tekst rade i bez nje. |
| „Prevod trenutno nije dostupan“ | Proveri internet vezu. Ako veza radi, Google je verovatno privremeno ograničio pristup, pa pokušaj kasnije. |
| PDF se otvori, ali nema teksta | PDF je skeniran. Potraži verziju sa pravim tekstom ili TXT. |
| 🔊 ne izgovara ništa | Pretraživač nema instaliran francuski glas. Dodaj ga u podešavanjima govora operativnog sistema. |

## Izmene sadržaja

Sadržaj se menja samo u `data/*.json`. Posle svake izmene pokreni (potreban je Node.js):

```
node tools/build.js     # osveži data/oblici.json i napravi data/podaci.js
node tools/provera.js   # proveri podatke; izlazni kod 1 ako ima grešaka
node tools/test-pretraga.js   # proveri pretragu kroz sve teme na stvarnim podacima
```

`build.js` sam osvežava oblike reči kad se rečnik promeni. Pri prvom pokretanju preuzima bazu Lexique (~25 MB) u `tools/.lexique/`, koja nije u repozitorijumu. Ako preuzimanje ne uspe, zadržava stari `oblici.json`, a `provera.js` javlja da nije ažuran.

**Stavka u temi** (`data/<tema>.json`, niz `stavke`):

```json
{ "fr": "la chambre", "sr": "soba", "tip": "reč", "nivo": "A1",
  "napomena": "", "primer": { "fr": "La chambre est calme.", "sr": "Soba je mirna." },
  "izvor": ["autor"] }
```

- `tip` je `reč`, `izraz` ili `dijalog`, a `nivo` je `A1`, `A2`, `B1` ili `B2`.
- Varijante se pišu sa kosom crtom („frais / fraîche“) ili sa zagradom („végétarien(ne)“). Čitač tako prepoznaje oba oblika.
- `"proveri": true` označava stavku čiji prevod, rod ili značenje treba ručno pregledati.
- Polja `situacija`, `odeljak`, `govornik` i `strana` povezuju stavku sa tabom situacije. Raspored kartica tog taba je u delu `situacije` iste datoteke.
- **Nova tema:** napravi `data/<id>.json` sa poljima `id`, `naslov`, `ikona`, `opis` i `stavke`, i dodaj `id` u `data/teme.json`.
- **Gramatika** je u `data/gramatika.json`. **Kviz** je u `data/kviz.json`, sa kategorijama `vocab`, `gram`, `fraze` i `mix`. Polje `ans` je redni broj tačnog odgovora u `opts`, a brojanje počinje od 0.

Tekst na portalu pisan je latinicom, na ekavici.

## Pokrivenost rečnika (koje česte reči nedostaju)

Alatke porede rečnik portala sa rečima iz tekstova za učenike, da bi se videlo koje česte reči još nedostaju. Tekstovi se **ne čuvaju u repozitorijumu** i ne prenose se na portal. Preuzmeš ih na svoj uređaj, u folder sa podfolderima `lingua/`, `gutenberg/` i `infobooks/` (u svakom su `.txt` datoteke; PDF se pretvara u TXT, npr. `pdftotext -layout`).

```
node tools/izvor-reci.js <folder>   # broji osnovne oblike reči (leme) po izvoru → tools/izvor-reci.json
node tools/pokrivenost.js           # poredi sa rečnikom portala → tools/pokrivenost-izvestaj.txt
```

- `tools/lema.js` svodi reč na osnovni oblik pomoću Lexique-a („chambres“ → „chambre“, „allait“ → „aller“, „l'école“ → „le“ + „école“). Imena (reč sa velikim slovom usred rečenice) se ne broje.
- `izvor-reci.js` iz teksta uklanja zaglavlja i napomene izvora (Project Gutenberg, „Questions de compréhension“, „Solution“, linkove) i redove na engleskom ili španskom.
- `tools/izvor-reci.json` sadrži **samo leme i brojeve pojavljivanja po izvoru**, bez ijedne rečenice iz tekstova. Izveden je iz Lexique-a, pa se deli pod licencom CC BY-SA 4.0.
- Izveštaj daje: udeo lema iz svakog izvora koje portal pokriva (sa funkcijskim rečima i bez njih), pokrivenost prvih 100, 500 i 1000 najčešćih lema i spisak najčešćih lema koje nedostaju. Lema se računa kao pokrivena ako je glavna reč stavke ili se javlja u francuskom tekstu izraza ili dijaloga (primeri rečenica se ne računaju).

## Izvori i licence

- **Lexique 3.83**, [www.lexique.org](http://www.lexique.org/) (B. New, C. Pallier i saradnici), licenca [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Iz nje su izvedeni oblici reči u `data/oblici.json`, koji se zato dele pod istom licencom (CC BY-SA 4.0). Lexique je korišćen i za procenu nivoa (A1–B2) postojećih stavki, prema učestalosti reči, i za spisak lema `tools/izvor-reci.json` (takođe CC BY-SA 4.0).
- **Knjige u Biblioteci:** tekstovi u javnom vlasništvu sa [Project Gutenberga](https://www.gutenberg.org/) (eBook #15058, #12250, #17098, #17941). Uklonjeni su zaglavlje i licenca PG, kako PG dozvoljava za tekstove u javnom vlasništvu, pa ova kopija nije zvanično izdanje Project Gutenberga. Kod prevoda bajki braće Grimm (#12250) ime prevodioca nije navedeno u izdanju; izdanje je iz 19. veka.
