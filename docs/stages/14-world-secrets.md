# Etap 14 — Sekrety świata

## Zakres

Etap opiera się na mechanice poziomów i treningu z PR #16. Osiem opcjonalnych zadań wykorzystuje cztery umiejętności kota w istniejących miejscach wyprawy. Każde daje jedną gwiazdkę za pierwsze ukończenie. Można zdobyć 100 gwiazdek w grze solo albo 108 po rozwiązaniu wszystkich sekretów. Łączna liczba miejsc wynosi 18. Progi bram i poziomów pozostają takie jak w etapie 13. Poziom 6 obejmuje przedział od 100 do 108 gwiazdek. Ciekawość, samodzielny powrót kota i kocie spa należą do kolejnych etapów.

## Miejsca i zadania

Współrzędne są podane w logicznych pikselach mapy. Wskazówka ma promień interakcji 13 px. Cel wyznacza koniec ruchu rysowanego przez animację. Zadanie otwiera się przy wskazówce.

| Identyfikator | Miejsce i umiejętność | Wskazówka → cel | Zadanie |
| --- | --- | --- | --- |
| `orchard-tree-secret` | Sad, wspinaczka | (388, 265) → (426, 249) | Połącz obrazki z kartki zawieszonej na drzewie. |
| `orchard-platform-secret` | Sad, skok | (248, 126) → (260, 104) | Policz gruszki. |
| `meadow-rock-secret` | Łąka, skok | (254, 260) → (252, 226) | Ułóż figury według liczby rogów. |
| `meadow-melody-secret` | Łąka, mruczenie | (107, 236) → (107, 227) | Ułóż rytm z obrazków. |
| `trail-oak-secret` | Leśna ścieżka, wspinaczka | (127, 82) → (130, 33) | Połącz nasiona z drzewami. |
| `clearing-song-secret` | Polana, mruczenie | (252, 111) → (252, 102) | Dopasuj znaki pozytywki. |
| `stream-north-islet-secret` | Strumyk, pływanie | (179, 44) → (225, 85) | Policz kamyki z północnej wysepki. |
| `stream-south-islet-secret` | Strumyk, pływanie | (269, 244) → (211, 251) | Posortuj figury z południowej wysepki. |

Północna wskazówka jest na zachodnim brzegu, a południowa na wschodnim. Obie wysepki są rysowane wewnątrz dotychczasowych kolizji wody. Postać przechodzi między brzegami przez most. Sprawdzanie treści wymaga osiągalnych punktów, przejść powrotnych, rozłącznych promieni interakcji i celów animacji w granicach map.

## Odkrywanie i zapis

Bliskość z towarzyszem pokazuje wskazówkę. Pierwsze otwarcie przez gracza zapisuje ją lokalnie. Menu pauzy zawiera widok **Sekrety** z miejscami i stanem poznanych wskazówek. Niezauważona wskazówka pozostaje częścią scenerii i ma dostępny znacznik po podejściu z kotem. Odkrytą wskazówkę można obejrzeć podczas samotnej wyprawy. Wyznacznikiem dostępności zadania jest zapisane wydobycie.

Polecenie **Użyj** otwiera osobne ćwiczenie z rodziny danej umiejętności. Domyślny tryb to **Nauka**. Można skorzystać z pokazu ruchu albo alternatywy z przyciskami. Gra weryfikuje położenie gracza i kota, bieżącego towarzysza, status treningu, opanowanie umiejętności i poziom. Dobór kota i trening odbywają się w obszarze domowym.

Po zaakceptowaniu gestu najpierw zapisywany jest identyfikator sekretu i kota. Dopiero wtedy odtwarzany jest krótki ruch tego samego rysowanego kota. Skok korzysta z łuku, wspinaczka prowadzi do kartki, mruczenie rysuje fale, a pływanie prowadzi do wysepki i z powrotem. Przy ograniczonym ruchu od razu pokazywany jest wynik. Aktywna animacja kończy się po pominięciu, w tle lub po zmianie rozmiaru. Jej wynik pochodzi z zapisu. Postać gracza i pozycja symulowanego towarzysza pozostają na dostępnej ścieżce. Wydobyte zadanie otwiera się osobną interakcją. Nieudana próba zapisu nie tworzy nagrody tymczasowej. Ukończone zadanie można powtórzyć w zeszytach bez kolejnej gwiazdki.

Zapis w schemacie 6 i treść świata w wersji 7 zachowują poprzednie nagrody, profil, punkt wejścia, towarzysza, zaproszenia i dowody treningu. Migracja przyjmuje również zapis 5/6. Pole sekretów zawiera tylko zauważone identyfikatory i dowody wydobycia. Stan ukończenia pochodzi z dotychczasowego rejestru. Logika walidacji oblicza osiągalne obszary i zadania do momentu ustabilizowania wyniku. Każdy dowód wydobycia wymaga dostępnego miejsca, poziomu i historycznie osiągalnej umiejętności przy gwiazdkach z wcześniej dostępnych zadań. Aktualna zmiana kota lub przydział do innego treningu nie unieważnia dowodu. Reset usuwa sekrety, a przestarzała karta pozostaje objęta kontrolą generacji. Kompatybilność pakietów edukacyjnych pozostaje w wersji 4.

Gest nie dodaje zaufania, materiałów, wyników treningu ani statystyk ćwiczeń. Polecenia IndexedDB sprawdzają bieżący punkt kontrolny, umiejętność, kota i stan sekretu. Tożsamość próby chroni przed ponownym wywołaniem po zamknięciu gestu. Mechanika działa offline. Ruch kota podczas animacji nie jest zapisywany, a kolizje pozostają na mapie także w trakcie odtwarzania.

Po głaskaniu gość ogrodu otrzymuje zwykły odcinek bezczynności. Zaproszenie pozostaje dostępne do chwili, gdy kot rusza dalej.

## Korekta po testach użytkownika — układ i instalacja

Gra zachowuje poziomy układ, także w pionowym lub wąskim oknie. Plansza i panel sterowania są obok siebie. W wysokim oknie poziome pole gry jest wyśrodkowane pomiędzy marginesami. Ma minimalną wysokość potrzebną do zachowania dostępnych przycisków. Grafika zachowuje proporcje i wyrównanie do fizycznych pikseli. Zmiana rozmiaru dopasowuje widok bez odtwarzania sceny. Przyciski dialogów zachowują użyteczność w wąskich oknach, a rzeczywisty obrys szlaczka pozostaje widoczny.

Komunikat o obrocie usunięto z gry i dialogów. Proporcje okna nie wstrzymują rozgrywki. Wstrzymywanie w tle zależy od widoczności dokumentu i stanu aplikacji Android. Dostosowanie płótna nie kasuje rozpoczętej trasy ani zaakceptowanego fragmentu szlaczka. Interakcje korzystają ze współrzędnych początku dotknięcia i ochrony przed dodatkowym kliknięciem po otwarciu okna.

PWA ma preferencję `landscape` w manifeście. Aplikacja Android używa `sensorLandscape`. Kod gry pozostawia obrót w rękach przeglądarki i systemu. Menu dla dorosłych pozwala zainstalować PWA lub wyświetlić instrukcję ręczną. Po instalacji oferta znika. APK pobiera się z artefaktu GitHub Actions zgodnie z [instrukcją](../DEPLOYMENT.md#get-the-apk).

## Weryfikacja

Sprawdzeniu podlegają dotychczasowe 100 zadań w grze solo i wszystkie 108 gwiazdek z sekretami. Scenariusze obejmują rzeczywisty ruch, wypróbowanie talentu i nabytej umiejętności, użycie dotyku i przycisków, oba brzegi strumyka przez most, cztery animacje, niewłaściwego kota, rozdzielenie dotknięcia od rozpoczęcia gestu, przerwanie i ponowienie, przejście w tło, ograniczenie ruchu oraz zadanie bez kota po przeładowaniu. Próby zapisu obejmują migracje, duplikaty, błędy transakcji, reset, równoległe karty, regiony bez dojścia i zależności, w których własna nagroda miałaby otworzyć wymagany próg.

Macierz przeglądarkowa obejmuje rozmiary 640 × 360, 844 × 390, 960 × 600, 1920 × 1080, 1920 × 1200, 360 × 640, 390 × 844, 600 × 960 i 1080 × 1920. Pionowe rozmiary służą do kontroli dostępności poziomego układu. Sprawdza się pełny ekran, ukrycie sterowania, zmianę rozmiaru oraz kontynuację śladu. APK ma wersję 0.14.0 (`versionCode` 16), API od 24 i origin `https://localhost`. Weryfikacja obejmuje instalację zależności, lint, typy, testy jednostkowe, kontrakty, build, cały Playwright, testy backendu, lokalny smoke test produkcyjnego Compose oraz budowanie i inspekcję APK. Przebieg frontendowy zapisuje zrzuty etapu 14 w artefakcie `stage-14-visual-review`.

### Wyniki lokalne

- `npm ci --engine-strict`, `npm run lint`, `npm run typecheck`, `npm test` (239 testów), `npm run contracts:check` i `npm run build` przeszły na Linuksie z Node.js 24.13.1 i npm 11.11.0.
- `npm run test:browser -- --workers=2` zaliczył 61 scenariuszy w Chromium 158. W nowej grze zdobyto 100 gwiazdek offline. Osiem sekretów rozegrano offline od zweryfikowanego zapisu ze 100 gwiazdkami, kończąc ze 108 gwiazdkami. Osobne scenariusze sprawdzają błąd zapisu, ponowienie, ograniczenie ruchu oraz powtórkę bez nagrody. Próba renderowania to 120 wywołań `requestAnimationFrame` w około 1,99 s na Linuksie przy DPR 2. Próba mierzy środowisko przeglądarki desktopowej.
- Kontrola GitHub wykryła przepełnienie statusu w wąskim oknie. Lokalnie przy 360 × 640 i foncie o stałej szerokości brakowało 17 CSS px. Zwiększono wysokość pola do 352 CSS px i dopasowano odstępy w statusie, zachowując przyciski o wymiarach co najmniej 48 × 48 CSS px. Po poprawce przeszło 15 powtórzonych prób układu i szlaczków, w tym test braku przepełnienia na obu fontach.
- W Chromium 80.0.3987.0 sprawdzono 390 × 844 przy DPR 2, migrację z 5/6 oraz wydobycie i ponowne otwarcie sekretu offline. Pole gry miało 390 × 352 CSS px, a prowadnica gestu 372 × 155 CSS px. Do dopasowania pola użyto zapytania o orientację, ponieważ zapis `max-aspect-ratio` po minifikacji był nierozpoznawany w tym silniku. Próba wykazała również, że przeszkoda przy wskazówce może przecinać prostą drogę od pobliskiego kota. Trasę do początku animacji wyznacza się jednorazowo po zapisaniu wydobycia.
- `./gradlew --no-daemon --max-workers=2 test bootJar --rerun-tasks` zaliczył dziewięć testów backendu, w tym pięć z PostgreSQL w Testcontainers.
- Lokalne obrazy `linux/amd64` i `node scripts/qnapSmoke.mjs` przeszły. Scenariusz obejmował start aplikacji, aktualizację offline, przywracanie danych i powrót do poprzedniego obrazu. Sprawdzono konfigurację limitów pamięci. Lokalny daemon Docker nie egzekwuje limitów cgroups.
- `npm run build:android`, `assembleDebug` i `verify-apk.sh` zaliczone. W skompilowanym manifeście sprawdzono `sensorLandscape`, a w metadanych APK identyfikator `io.github.widlakolak.kicimondo`, kod 16, minimum API 24 i target API 36. Środowisko testowe nie udostępnia akceleracji KVM. Odbiór APK, instalacji PWA i aktualizacji z zachowaniem zapisu na fizycznym urządzeniu pozostaje do wykonania.

## Odbiór przez właściciela

1. Otworzyć grę w oknie poziomym i wysokim. Zmienić rozmiar w trakcie ruchu i rysowania szlaczka. Sprawdzić tę samą planszę, przyciski i kontynuację śladu. Wejść w pełny ekran i ukryć strzałki.
2. Wyruszyć z kotem do sadu, łąki i lasu. Sprawdzić wskazówkę z nieodpowiednim kotem, przećwiczyć umiejętność i wrócić. Otworzyć wskazówkę jednym dotknięciem, oddzielnie uruchomić gest i obserwować ruch kota.
3. Wydobyć zadanie. Po ponownym uruchomieniu wrócić bez kota, ukończyć zadanie i powtórzyć je w zeszycie. Sprawdzić jedną gwiazdkę i stan na liście **Sekrety**. W strumyku podejść do obu brzegów przez most.
4. Zainstalować PWA, otworzyć offline i obrócić telefon. Zainstalować testowy APK na tablecie. Przy aktualizacji istniejącej instalacji użyć pakietu podpisanego tym samym kluczem. Sprawdzić start w poziomie, oba kierunki obrotu oraz powrót po wygaszeniu ekranu.
