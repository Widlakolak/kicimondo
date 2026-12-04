# Etap 16 — Kocie Spa

## Stan początkowy

PR #18 scalono do main (f24beec672cb75494105bd1e4eecc507009ffbca). Frontend, Backend, Production images i Release images (47302196933) zaliczone. Wydanie 0.15.0 opublikowano w GHCR. Na main zaliczono 247 testów jednostkowych i 69 szybkich scenariuszy Playwright (5 min 4 s), budowę APK 0.15.0 (kod 17). Pełny zestaw obejmuje 72 scenariusze. Wdrożenie 0.15.0 na QNAP i fizyczny odbiór urządzenia pozostają niepotwierdzone. Właściciel zatwierdził kontynuację.

## Cel

Rozbudować odpoczynek z etapu 15 o opcjonalne, szybsze aktywności w fizycznym kąciku Kociego Spa w salonie. Zachować 18 miejsc, 108 gwiazdek (100 solo), sześć kotów, cztery umiejętności, wszystkie powroty i progi. Nie dodawać nowego pomieszczenia, waluty, płatności, czasu rzeczywistego, gwiazdek ani obowiązku korzystania ze Spa. Poniższe wartości i miejsce są początkowym projektem do odbioru.

## Dostępność i interakcja

- Spa odblokowuje się przy 40 gwiazdkach (początek wypraw do sadu). Przed progiem można pokazać spokojną informację o wymaganiu; nie zmieniać kolizji ani dostępności starych zadań. Nie dodawać nowego zadania odblokowującego lub nagrody.
- Umieścić mały, oryginalny kącik z legowiskiem, szczotką i akcesoriami w istniejącym salonie (living, 320 × 240). Dobrać anchor, obrys i art po sprawdzeniu rzeczywistej mapy oraz walidatora. Stanowisko mruczenia ma anchor (115,162), kot (128,147); zachować oddzielne promienie, wejście od hall (160,173), wyjście (160,194), wszystkie zadania, dom Puszka i jego trasy. Nie zasłaniać przejścia i nie tworzyć konfliktu z treningiem. Znacznik Spa nie jest łapką nagradzanego zadania. Ustalić i udokumentować dokładne współrzędne w implementacji.
- Gracz podchodzi i otwiera stanowisko dotykiem, myszą lub E/Sprawdź. Menu pokazuje poznane uprawnione koty, ich ciekawość, dostępność i trzy aktywności. Wybrać kota i czynność osobnym działaniem; pojedynczy dotyk nie może od razu rozpocząć ćwiczenia. Zachować ochronę przed compatibility click oraz stabilne współrzędne pointer-down.
- Wybrany kot musi spełniać istniejące canRest/isRestingAtHome: zaprzyjaźniony domownik (zaproszony gość lub rezydent), ciekawość poniżej 100, nieaktywny jako towarzysz, nie trenuje i nie wraca. Nie kończyć przydziałów automatycznie. Przy pełnej ciekawości wyświetlić stan, nie wymagać ćwiczenia. Przy braku dostępnych kotów podać krótki powód i wyjście. Dopuszczalny jest inny aktywny towarzysz gracza; nie zmieniać go podczas odpoczynku innego kota.
- Wybór w Spa jest jedynie sesją aktywności, a nie trwałym przydziałem transportu kota. Pokazać portret wybranego kota i krótką spokojną ilustrację/animację w dialogu; nie przenosić rzeczywistego aktora z jego domu, nie tworzyć dodatkowego aktora na mapie, nie zmieniać systemu populacji. Nie udawać trwałego pobytu w Spa. W świecie nadal istnieje tylko jeden przydział każdego kota. Nie implementować kolejki, wysyłania kotów na stanowisko, automatycznego odpoczynku lub nowego systemu wyposażenia.

## Aktywności

Trzy równorzędne, krótkie opcje, po +50 ciekawości do maksymalnie 100 za każdą poprawną, trwale zapisaną próbę:

| ID | Etykieta | Ćwiczenie |
| --- | --- | --- |
| spa-bed | Miękkie legowisko | Prosty szlaczek z łagodnymi łukami, przygotowanie miejsca odpoczynku. |
| spa-groom | Pielęgnacja futerka | Prosta falista prowadnica, delikatne ruchy; pielęgnacja jest dobrowolna i fikcyjna. |
| spa-accessories | Przygotowanie kącika | Dopasowanie kilku czytelnych ilustracji akcesoriów do miejsca/przeznaczenia. |

Użyć dwóch krótkich oryginalnych prowadnic i prostego dopasowania obrazków, istniejących komponentów Challenge oraz TraceChallenge/MATCH_PAIRS i zasobów graficznych. Wybrać przyjazny tryb Nauka, z podpowiedzią i dostępną alternatywą przyciskami dla szlaczków. Bez trybu ścisłego, limitu czasu, błędów losowych, obowiązkowego dźwięku, przymusowego mycia lub scen stresu zwierzęcia. Nie dublować silnika ćwiczeń, nie tworzyć kolejnych niezależnych komponentów rysowania. Katalog aktywności ma być mały, typowany i lokalny. Jeżeli warianty ćwiczeń można oprzeć o istniejące prowadnice/obrazki, zachować tę samą edukacyjną mechanikę i podać wybór w dokumentacji.

Po sukcesie pokazać rzeczywisty przyrost (np. 80→100 to +20), nową wartość i możliwość wyboru kolejnego odpoczynku lub zamknięcia. Animacja jest wyłącznie prezentacją po trwałym zapisie, opcjonalna i zgodna z reduced motion. Każda świadomie rozpoczęta próba może zregenerować kota raz. Anulowanie, awaria, otwarcie lub podpowiedź nie przyznają regeneracji. Zero nagród, zaufania, materiałów, wyników treningu, sekretów i zapisów historii zeszytów. Dwie aktywności od zera wystarczają do 100. Nie wprowadzać limitu dziennego ani wymogu zmiany typu ćwiczenia.

## Zachowanie mechaniki etapu 15

Zwykły odpoczynek w Kicipedii nadal daje +25 w dowolnym obszarze domowym. Pasywne +25 po nowym nagradzanym zadaniu na wyprawie z innym towarzyszem pozostaje bez zmian. Koszt wyprawy 20, licznik 0–100, ostrzeżenie, obie decyzje, samodzielny i wspólny powrót, pominięcie tylko po wyborze wspólnej drogi pozostają bez zmian. Powracający/trenujący kot nie może korzystać ze Spa. Spa działa po ukończeniu wszystkich 108 zadań i nie jest potrzebne do żadnej bramy ani sekretu.

## Zapis i architektura

W obecnym core/curiosity.ts pole restRevision oraz expectedRevision/expectedValue chronią complete-rest. Rozszerzyć istniejący mechanizm o typowane rozróżnienie odpoczynku zwykłego i Spa, a nie tworzyć nowego licznika. Rozważyć osobne polecenie complete-spa-rest z identyfikatorem aktywności lub zamknięty dyskryminator; kwota wynika z reguł domeny, nigdy z wartości przesłanej przez UI. W domenie sprawdzić znanego kota, właściwy tryb, znane ID ćwiczenia, checkpoint salonu, próg 40, canRest, brak konfliktów przydziału, expectedValue i wspólną restRevision. Na granicy UI zweryfikować faktyczne podejście do anchor, aktywną sesję/ukończenie ćwiczenia, scenę i bieżący stan. Każda nowa próba ma lokalny token; nieaktualne callbacki, powtórne dotknięcia, inna karta i reset nie mogą dodać regeneracji. Używać tej samej kolejki i trwałego zapisu co zwykły odpoczynek; nowe polecenie musi być objęte isCuriosityCommand lub równoważną ochroną trwałości. Zapis na sukcesie, nie w każdej klatce.

Nie potrzeba nowego pola zapisu ani dowodów stałych (czynność powtarzalna). Zachować schemat 7, contentVersion 7, kompatybilność edukacyjną 4 i IndexedDB 2, jeśli implementacja zgodna z tym zakresem. Nie zmieniać istniejących ID nagród, świata, kontraktów pakietów lub migracji. Uzasadnić ewentualną rzeczywiście konieczną zmianę wersji, nie podnosić automatycznie. Starszy klient z tym samym schematem może nadal odczytać licznik i wspólną rewizję; sprawdzić zgodność i konflikty poleceń. Przy awarii zapisu zachować stan i możliwość ponowienia, bez tymczasowej regeneracji. Reset przywraca 100 jak dotąd. Nie tworzyć serwerowego stanu Spa.

## Weryfikacja

- Szybkie testy jednostkowe: +25 zwykły, +50 Spa, ograniczenie do 100, 0→50→100, 25→75→100, odrzucenie niewłaściwego miejsca/progu/aktywności, nieuprawnionego, pełnego, aktywnego, trenującego i powracającego kota, konflikt rewizji między obiema formami odpoczynku, błąd zapisu, ponowienie/reset, brak zmiany nagród/trustu/treningu/sekretów/zeszytów. Walidacja anchor i prowadnic, zachowanie starego zapisu schematu 7. Zachować testy istniejących reguł powrotu.
- Krótki scenariusz przeglądarkowy (lub dwa celowe): osiągalny zapis z niską ciekawością, rzeczywiste podejście do Spa i wybór kota, osobny dotyk rozpoczęcia, prawdziwy ślad i alternatywa, dopasowanie, trwała regeneracja, anulowanie, błąd zapisu i ponowienie, pełny licznik, możliwość ponownego wybrania po odpoczynku, brak nowej gwiazdki; offline/reload, salon z aktywnym towarzyszem lub zajętym stanowiskiem mruczenia, brak duplikacji. Odrzucenie przed 40 i poza salonem. Użyć istniejących osiągalnych fixture'ów zamiast ponownie rozgrywać całe 108 zadań. Nie mnożyć testów pełnych przebiegów.
- Kontrola wyglądu przy 640×360, 844×390 i wysokim 360×640; zachować dotychczasową macierz w istniejących testach, bez kolejnej identycznej macierzy. Dialog, stan 0/pełny, czytelne dopasowanie, przyciski min. 48 CSS px, widoczna rzeczywista prowadnica, dotyk/mysz/klawiatura, pełny ekran, tło i zmiana rozmiaru bez utraty przyjętego śladu. Gra pozostaje pozioma z panelem obok mapy, brak ekranu obrotu i odnośnika APK. PWA landscape, Android sensorLandscape.
- Zachować podział CI z docs/CI.md: szybki zestaw na PR/main, pełny na ręczne Frontend i Release images. Pełny przebieg 100 solo, wszystkie sekrety i wszystkie miejsca z kotem pozostają @extended. Nie uruchamiać ich powtórnie tylko dla Spa, nie osłabiać ich asercji. Przeprowadzić jeden pełny zestaw przed zakończeniem etapu, zmierzyć szybki i pełny, zachować diagnostykę. Sprawdzić lint, typy, Vitest, kontrakty, build, backend, produkcyjny smoke i APK. Nie deklarować fizycznego testu bez urządzenia.
- APK 0.16.0, versionCode 18 lub następny monotoniczny; API 24, istniejący identyfikator i origin, brak zmian infrastruktury, GHCR lub usług serwera.
- Jeden PR na stage-16-cat-spa. Dokumentacja, tytuł i opis PR i nowe komentarze po polsku, naturalnie, technicznie, bezosobowo zgodnie z AGENTS.md. Zaktualizować README, ROADMAP, COMPANIONS, odpowiednie GAME_DESIGN/EDUCATION/CONTENT/ARCHITECTURE/TESTING/DEPLOYMENT, opisać faktyczny stan, współrzędne i wyniki. Nie scalać ani publikować, nie wdrażać na QNAP. Nie zaczynać etapu 17 (wioska/Kicikademia). 
