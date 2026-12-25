# Hra na učení hodin – návrh

Datum: 25. 12. 2026

## Záměr

Hra pro pětileté děti, které se právě začínají učit ručičkové hodiny. Dítě vidí
ciferník, nahlas řekne, kolik je hodin, a hra pozná, jestli odpovědělo správně.
Hra má levely s rostoucí obtížností a sbírají se v ní body.

Pavel bude hru zkoušet na dítěti a podle toho, co uvidí, dávat zpětnou vazbu.
Proto je nejdůležitější rychlé kolečko „úprava → zkouška v telefonu".

## Cíle

- Dítě se naučí číst celé hodiny, půl, čtvrt a tři čtvrtě.
- Dítě hru ovládá samo, bez čtení: hra na něj mluví, vše ostatní jsou obrázky
  a velká tlačítka.
- Odpovídá se hlasem, česky.
- Novou verzi má Pavel v telefonu (Android, Chrome) hned po úpravě.
- Herní logiku půjde později beze změn zabalit do Android aplikace.

## Co součástí není

- Nákup hodinek ani jiná odměna mimo hru. Body se jen sbírají.
- Účty, přihlašování, více hráčů, server, statistiky pro rodiče.
- Google Play a nativní Android aplikace (možný další krok, ne teď).
- Hlasové rozpoznávání bez internetu.
- Digitální hodiny, 24hodinový čas, minuty po jedné.

## Čemu se vyhnout (i kdyby to technicky fungovalo)

- Dítě je potrestáno za to, že mu telefon špatně rozuměl.
- Dítě musí něco přečíst, aby mohlo pokračovat.
- Za chybu se berou body nebo zní nepříjemný zvuk.
- Kolo je tak dlouhé, že pětileté dítě ztratí pozornost.

## Omezení

- Android telefon, prohlížeč Chrome. Rozpoznávání řeči v Chromu potřebuje
  internet a zvuk posílá Googlu; hra sama nic neukládá mimo telefon.
- Mikrofon funguje jen na zabezpečené adrese (https) a poslech se musí spustit
  ťuknutím. Chrome při zahájení poslechu pípne; to nejde vypnout.
- Na počítači není Android Studio ani Java; je tu Node, git a přihlášený
  GitHub (`gh`).

## Zvažované cesty

1. **Webová aplikace v Chromu, přidaná na plochu telefonu.** Nic se
   neinstaluje, úpravy jsou v telefonu hned, dá se zkoušet i na počítači.
   Nejde do Google Play, potřebuje internet, Chrome pípá.
2. **Nativní Android aplikace (Kotlin).** Nejlepší kontrola nad mikrofonem,
   jde do Google Play. Vyžaduje instalaci Android Studia, každá verze se do
   telefonu přenáší ručně a nejde ji tu vyzkoušet.
3. **Začít webem, později zabalit do Android aplikace.** Rychlé ladění teď,
   cesta do Google Play zůstává otevřená; zabalení je později práce navíc.

**Pavel vybral cestu 3.** Největší nejistota je, jak telefon rozumí pětiletému
dítěti a jestli ho hra baví, a to se nejrychleji zjistí na webu.

## Co rozhodl Pavel

- Cílová skupina: děti kolem 5 let, které se hodiny právě učí.
- Odpověď hlasem.
- Levely a body; žádný nákup hodinek.
- Hra učí tradiční české vyjádření („půl čtvrté", „čtvrt na čtyři") a jako
  správné uznává i číselné („tři třicet", „tři patnáct").
- Webová aplikace s výhledem na zabalení do Android aplikace.

## Návrh (moje rozhodnutí, Pavel je může změnit)

### Levely

| Level | Co se učí | Příklad | Co hra říká |
|---|---|---|---|
| 1 | celé hodiny | 3:00 | „tři hodiny" |
| 2 | půl | 3:30 | „půl čtvrté" |
| 3 | čtvrt | 3:15 | „čtvrt na čtyři" |
| 4 | tři čtvrtě | 3:45 | „tři čtvrtě na čtyři" |
| 5 | všechno dohromady | mix 1–4 | |

Minuty po pěti („za pět minut tři") zatím ne; přidají se, až bude vidět, že
dítě zvládá level 5.

Každý level začíná krátkou ukázkou: hra ukáže 2–3 hodiny, ručičky se pohnou a
hra řekne, kolik je. Pak následují kola.

### Kolo

- 5 hodin v jednom kole, časy se v kole neopakují.
- Dítě ťukne na velký mikrofon a řekne čas.
- Správně napoprvé: 2 hvězdičky, radostná animace a zvuk.
- Špatně: hra povzbudí („zkus to ještě jednou") a nechá druhý pokus.
  Správně na druhý pokus: 1 hvězdička.
- Špatně podruhé: hra řekne správnou odpověď, ukáže ručičky a nechá dítě
  odpověď zopakovat. Za zopakování 1 hvězdička.
- Když telefon nerozumí (nic neslyšel, nebo v řeči není žádný čas), zeptá se
  znovu a jako pokus se to nepočítá.
- Tlačítko „zopakuj otázku" (reproduktor) je vždy vidět.
- Malé tlačítko pro rodiče (podržením) umožní odpověď ručně uznat, když
  telefon dítěti opakovaně nerozumí. Uznání platí jako správná odpověď
  v daném pokusu, včetně hvězdiček a odemykání levelu.

### Body a postup

- Body jsou hvězdičky. Sčítají se napříč celou hrou a nikdy neubývají.
- Další level se odemkne, když dítě v aktuálním levelu dokončí kolo, ve kterém
  má aspoň 4 z 5 hodin správně napoprvé.
- Odemčené levely lze hrát znovu a sbírat další hvězdičky.
- Stav (hvězdičky, odemčené levely) se ukládá v telefonu; jeden hráč.

### Obrazovky

1. **Mapa levelů:** pět velkých očíslovaných dlaždic, zamčené mají zámek,
   nahoře počet hvězdiček.
2. **Hra:** velký ciferník, pod ním mikrofon a reproduktor, nahoře pět teček
   s postupem v kole.
3. **Konec kola:** kolik hvězdiček dítě získalo, tlačítka „znovu" a „mapa"
   (obrázky, ne text).

```
┌──────────────────────┐
│ ★ 24          ● ● ○ ○ ○ │
│                      │
│        12            │
│    9   ┼──   3       │
│        │             │
│        6             │
│                      │
│    🔊        🎤       │
└──────────────────────┘
```

### Ciferník

- Čísla 1–12, velká a čitelná, čárky po pěti minutách.
- Malá ručička krátká a silná, velká dlouhá a tenčí, každá jinou barvou.
- Malá ručička stojí tam, kde na skutečných hodinách (v půl mezi čísly).

### Hlas

- **Hra mluví** českým hlasem telefonu (hlasový výstup prohlížeče). Když
  telefon český hlas nemá, hra to rodiči při spuštění oznámí. Pokud bude hlas
  znít špatně, nahradí se předem nahranými zvuky.
- **Hra poslouchá** přes rozpoznávání řeči v Chromu, česky, a bere v úvahu
  několik nejpravděpodobnějších přepisů. Odpověď je správná, když kterýkoli
  z nich obsahuje správný čas.
- **Co se uznává** (příklad pro 3:30): „půl čtvrté", „je půl čtvrté", „půl 4",
  „tři třicet", „3:30", „tři hodiny třicet minut". Na 12hodinovém ciferníku je
  „tři" totéž co „patnáct". Slova okolo („teď je", „hodin") se ignorují.
- V prohlížeči bez rozpoznávání řeči hra ukáže rodiči, že je potřeba Chrome.

### Technické řešení

- Statický web: HTML, CSS a JavaScript bez sestavovacího kroku. Ciferník jako
  SVG. Manifest, aby šla hra přidat na plochu a běžela na celou obrazovku.
- Herní logika je oddělená od prohlížeče, aby šla později zabalit do Android
  aplikace beze změny:
  - generování časů pro level,
  - převod času na českou větu,
  - rozpoznání času z přepsané řeči,
  - pravidla kola, bodů a odemykání.
- Mluvení a poslech jsou schované za jedním rozhraním; při zabalení se vymění
  jen to.
- Automatické testy (Node) na převod času na větu a na rozpoznání času
  z textu, včetně skloňování hodin (jedna/jedné, dvě/druhé, tři/třetí…).
- Umístění: složka `hodiny-hra` v pracovním adresáři, vlastní git repozitář.
- Hostování: GitHub Pages z veřejného repozitáře pod účtem přihlášeným v `gh`
  (dává https adresu zdarma). **Zveřejnění je vnější krok a proběhne až po
  Pavlově výslovném souhlasu.** Do té doby se hra zkouší na počítači
  v prohlížeči.

## Co je ponecháno na staviteli

- Barvy, obrázky, animace a zvuky (veselé, kontrastní, bez textu).
- Přesné znění povzbuzení a nápověd.
- Přesný výběr časů v ukázce levelu.
- Rozdělení kódu do souborů.

## Rizika

- **Rozpoznání dětské řeči.** Může být nespolehlivé. Tlumí to více přepisů,
  opakování bez trestu a tlačítko pro rodiče. Skutečnou spolehlivost ukáže až
  zkouška s dítětem.
- **Pípnutí Chromu** při každém poslechu může rušit; ve webové verzi nejde
  odstranit, v nativní ano.
- **Český hlas telefonu** nemusí být nainstalovaný nebo příjemný.
