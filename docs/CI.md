# Czas weryfikacji CI

## Pomiar bazowy — etap 14

Wydanie c4ce1742c1741927122c2af1e993870a818b2a62, [Release images 46875836655](https://github.com/Widlakolak/kicimondo/actions/runs/46875836655), 2 grudnia 2026. Czasy od pierwszego do ostatniego wpisu w logach zadań, w przybliżeniu:

| Kontrola | Czas |
| --- | ---: |
| Całe wydanie (od uruchomienia do publikacji) | 17 min 18 s |
| Frontend checks | 14 min 30 s |
| Playwright, 61 scenariuszy, 2 workery | 13 min |
| Plik workshop.spec.ts (pełne 100 gwiazdek solo) | 8,2 min |
| Vitest, 239 testów | 3,11 s |
| Android debug | 1 min 53 s |
| Backend | 1 min 17 s |
| Production images | 3 min 36 s |
| Publikacja | 33 s |

Backend i obrazy działają równolegle z frontendem. Budowa APK następuje po checks. Osiem osobnych operacji publikacji zrzutów zajmuje około 10 s; nie jest głównym problemem. Pełne zestawy frontend/backend/obrazy uruchamiają się przy PR, po scaleniu na main i ponownie przy ręcznym Release images. Koszt rośnie przede wszystkim przez rzeczywisty ruch i powtarzanie całych przebiegów, nie przez liczbę testów jednostkowych.

## Plan optymalizacji (etap 15)

Zachować pełny zestaw, rozdzielić częstotliwość uruchamiania. PR i push main: lint, typy, wszystkie testy jednostkowe, kontrakty, build, szybki zestaw przeglądarkowy. Release images: pełny zestaw, w tym długie scenariusze, testy backendu, produkcyjny smoke i weryfikacja APK, zanim nastąpi publikacja. Ręczne uruchomienie Frontend powinno pozwalać na pełną kontrolę również przed scaleniem. Nie zmieniać ustawień repozytorium, wymaganych statusów, zasad publikacji ani mechanizmu wyboru konkretnego SHA/digestów. Zmiana częstotliwości nie oznacza osłabienia bramki wydania.

Wprowadzić jawny znacznik @extended tylko dla kosztownych pełnych przebiegów, po inspekcji ich unikalnych asercji. Domyślne lokalne npm run test:browser nadal uruchamia wszystkie scenariusze. Dodać npm run test:browser:quick (wyłącza @extended). Jawne wejście workflow_call wymusza pełny zestaw dla Release images; workflow_dispatch Frontend domyślnie pełny. Nie dopuścić do przypadkowego wydania po szybkiej kontroli. Zachować nazwy istniejących jobów. Długie przebiegi przed publikacją:

- workshop.spec.ts: przejście od nowego profilu do 100 gwiazdek solo.
- secrets.spec.ts: wszystkie osiem sekretów offline, cztery umiejętności, 108 gwiazdek.
- companions.spec.ts: wszystkie sześć wyborów kotów i pełna trasa przez 18 miejsc.

To kandydaci do @extended, nie testy do usunięcia. Przed przeniesieniem zapewnić krótkie reprezentatywne testy brakujących unikalnych zachowań, szczególnie 31/32, 39/40, 63/64, zestawy materiałów i budowanie, oba brzegi strumyka, wybór i zmiana kota, powrót i zapisy. Wykorzystać osiągalne zapisy budowane dotychczasowymi poleceniami, bez omijania właściwej interakcji. Istniejące krótkie scenariusze felt-basket, stream-pebble-sort, kompatybilnego kliknięcia, migracji, awarii zapisu, starej karty, resetu, PWA update, orientacji, treningu i sekretów pozostają w szybkiej kontroli. Nie oznaczać całego pliku extended, gdy zawiera krótki test regresyjny. Nie usuwać testów tylko ze względu na etap. Jeśli dwa testy naprawdę sprawdzają to samo, scalenie wymaga udokumentowania zachowanych asercji. Nie zwiększać timeoutów, nie wprowadzać pomijania błędów ani skracać fizycznego ruchu przez zmiany prędkości tylko dla testów.

W szybkim zestawie nie wymagać zrzutów z pominiętych scenariuszy. Zbierać aktualne zrzuty odbioru etapu i pozostawić możliwość pełnej macierzy przez KICIMONDO_VISUAL_REVIEW=1. Zachować diagnostykę awarii na każdym przebiegu (raport, trace, zrzuty). Można uprościć osiem osobnych uploadów do jednego spójnego artefaktu, jeśli nie pogorszy to dostępu do wyników; zaktualizować dokumentację. Nie powtarzać pełnych macierzy w wielu niezależnych testach, jeśli ich unikalne asercje są zachowane.

Backend i Production images pozostawić na PR, main i release: są krótkie i równoległe, a smoke sprawdza realne obrazy i PostgreSQL. Budowę APK zachować na PR i w wydaniu (rodzinny plik do testów); początkowo zachować także na main, aby nie komplikować zależności statusów i dostępności artefaktów. Rozważyć równoległą budowę względem checks wyłącznie jeśli nie osłabi bramki publikacji ani nie zwiększy zbędnego zużycia zasobów. Bez zmian zewnętrznych usług, kont, cache bezpieczeństwa i infrastruktury. Nie podnosić liczby runnerów bez wykazania korzyści.

## Kryteria zakończenia

- Wykazać listę szybkich i rozszerzonych scenariuszy oraz powody przeniesienia, nie tylko liczbę testów.
- Przeprowadzić pełną kontrolę lokalną przed zakończeniem etapu; sprawdzić konfigurację workflow i rzeczywisty dobór testów (listowanie szybkie/pełne). Wymagania etapu 15 dotyczące nowych przypadków krytycznych pozostają w szybkiej kontroli.
- Porównać zmierzone czasy obu zestawów, w tym najwolniejsze pliki. Cel orientacyjny: szybki Playwright kilka minut zamiast 13 min; nie jest to gwarantowany wynik. Pełna kontrola może trwać dłużej po dodaniu mechaniki powrotu.
- Wykazać, że wydanie nadal wymaga pełnych testów, APK i produkcyjnego smoke dla publikowanego commita. Nie publikować testowego wydania.
- Zapisać wyniki w docs/TESTING.md i opisie etapu 15; aktualizować ten podział w kolejnych etapach. Język polski, zgodnie z AGENTS.md.

## Zastosowany podział

`npm run test:browser` uruchamia 72 scenariusze. `npm run test:browser:quick` uruchamia 69. Znacznik `@extended` obejmuje po jednym scenariuszu z plików `workshop.spec.ts`, `companions.spec.ts` i `secrets.spec.ts`. Przeniesiono pełne przebiegi od nowego profilu do 100 gwiazdek solo, przez wszystkie 18 miejsc z testem sześciu towarzyszy oraz przez wszystkie osiem sekretów offline. Zachowano ich asercje.

`progression.spec.ts` sprawdza szybkie przejścia przez progi 31/32, 39/40 i 63/64 oraz odnalezienie, użycie i trwały efekt zestawu materiałów. Szybkie testy towarzyszy sprawdzają zmianę kota i oba kierunki mostu. Krótsze próby sekretów obejmują dotyk, rozdzielenie gestu i nagrody, błąd zapisu, zachowanie wskazówki i powtórkę. Powroty, w tym przejście przez most z Puszkiem, należą do szybkich kontroli.

PR i push na `main` uruchamiają szybki zestaw oraz pełne testy jednostkowe, typy, lint, kontrakty i build. Ręczne uruchomienie `Frontend` wykonuje pełny zestaw. `Release images` podaje wymagane `full_suite: true` i czeka na zakończenie frontendu z APK, backendu oraz produkcyjnego testu obrazów dla tego samego commita. Dotychczasowy warunek publikacji z `main` i przypinanie obrazów pozostają w tej samej bramce. Zrzuty wykonanych prób są w `gameplay-visual-review`, a nieudany Playwright zapisuje raport i ślady w `playwright-failure` oraz błędy przy kontrolach PR.

## Zmierzone czasy etapu 15

| Przebieg | Scenariusze | Czas Playwright |
| --- | ---: | ---: |
| GitHub Actions, szybki PR na `cadb8ba` | 69 | 5 min |
| GitHub Actions, pełny ręczny Frontend na `cadb8ba` | 72 | 14 min 16 s |
| Lokalny szybki po synchronizacji płótna, Chromium 158 i dwa workery | 69 | 6 min 11 s |

W GitHub Actions szybki krok przeglądarkowy zajął o 9 min 16 s (65%) mniej od pełnego przebiegu tego samego kodu i o 8 min (62%) mniej od bazowego pełnego przebiegu etapu 14. Czasy GitHuba obejmują krok `Run Playwright`. We wszystkich przebiegach z tabeli testy zaliczono. Dłuższa pełna kontrola zawiera powrót przez most, wszystkie osiem sekretów z rzeczywistym kosztem i odpoczynek po 108 gwiazdkach. [Szybka kontrola](https://github.com/Widlakolak/kicimondo/actions/runs/47179203477) · [Pełna kontrola](https://github.com/Widlakolak/kicimondo/actions/runs/47179217812)
