# Kicimondo

Kicimondo to dwuwymiarowa gra przygodowa dla dzieci z pierwszych klas szkoły podstawowej. Powstała z myślą o córce, która lubi koty. Krótkie zadania są częścią zwiedzania i przygotowywania miejsc, w których koty chcą spędzać czas.

## Rozgrywka

Gra ma układ poziomy. W wąskim oknie przeglądarki plansza nadal jest obok sterowania. Pole gry jest wyśrodkowane, a kamera zachowuje proporcje grafiki. PWA preferuje orientację poziomą. Aplikacja Android uruchamia się poziomo i obsługuje oba kierunki obrotu.

Kliknięcie lub dotknięcie podłogi prowadzi postać do celu. Można też używać strzałek, WASD i przycisków na ekranie. Polecenie **Sprawdź** lub klawisz E uruchamia interakcję z pobliskim obiektem. Łapki oznaczają dostępne zadania. W pełnym ekranie można ukryć strzałki. Opcjonalna muzyka jest dostępna w menu pauzy.

W sypialni mieszka Bursztynek. Po ukończeniu pierwszego zadania otwiera się piętro. Osiem gwiazdek otwiera parter, 16 ogród, 32 piwnicę, 40 sad, a 64 las. Gwiazdki nie są wydawane przy przejściu przez bramę. W warsztacie można użyć sześciu zestawów materiałów i spotkać Iskierkę. W ogrodzie bywają cztery inne koty. Podejście do kota odsłania jego profil w **Kicipedii**.

Przygoda obejmuje 18 miejsc i 100 zadań dostępnych w grze solo. Po poznaniu kota i zdobyciu dwóch oznak zaufania można wybrać go na towarzysza. Koty odwiedzające ogród potrzebują najpierw zaproszenia do domu. Towarzysza można zmienić w domu, ogrodzie lub piwnicy. Poziom gracza wynika z liczby zdobytych gwiazdek. **Umiejętności** w Kicipedii pokazują talenty i postępy w treningu.

Na wyprawie kot zwraca uwagę na wskazówki. Skok, wspinaczka, mruczenie i pływanie pozwalają wydobyć osiem dodatkowych zadań. Zadanie pozostaje dostępne po zmianie kota. Każde daje jedną gwiazdkę za pierwsze ukończenie. Łącznie można zdobyć 108 gwiazdek.

Każdy kot ma własny licznik ciekawości. Pierwsze zapisane zadanie z gwiazdką na wyprawie zmniejsza ciekawość towarzysza o 20. Po wyczerpaniu licznika można zostać na miejscu albo wrócić razem z kotem. W Kicipedii można odpocząć z kotem w obszarze domowym i przywrócić 25 ciekawości, również po ukończeniu wszystkich zadań. [Ciekawość, odpoczynek i powrót](docs/stages/15-curiosity-return.md)

**Poćwicz** otwiera **Kocie zeszyty** z ekranu startowego i menu pauzy. Zeszyty zawierają 30 wzorów, dziesięć cyfr, osiem wielkich liter i krótkie ćwiczenia. Ukończone zadania można powtarzać bez dodatkowych nagród. Menu dla dorosłych pozwala przejrzeć miejscowe podsumowanie ćwiczeń i wyeksportować plik JSON.

## Instalacja i zapisy

W przeglądarce dostępna jest opcja **Dla dorosłych → Zainstaluj grę**. Po komunikacie **Gra gotowa do działania bez internetu** gra może działać bez połączenia. Pakiet APK zawiera grę i jej zasoby. Pierwsze uruchomienie może odbyć się bez sieci. APK można pobrać z artefaktu odpowiedniego przebiegu GitHub Actions. Odbiór tego etapu na fizycznym tablecie pozostaje do wykonania. [Instalacja i aktualizacja APK](docs/DEPLOYMENT.md#android)

IndexedDB przechowuje zapisy lokalnie. Dotychczasowy profil i postęp odczytuje się po aktualizacji na tym samym originie i w tym samym profilu przeglądarki. Aplikacja Android ma własny zapis. Dwustopniowy reset zachowuje awatar, pseudonim oraz pobrany pakiet zadań.

Opcjonalna usługa w Javie udostępnia pakiety ćwiczeń matematycznych. Pobranie wymaga działania w menu dla dorosłych. Pobrany pakiet można używać offline. Gra wraz z podstawowymi zadaniami i zapisami działa samodzielnie. [Uruchomienie serwera treści](docs/DEPLOYMENT.md#local-content-service)

## Dalsze plany

[Kocie Spa](docs/stages/16-cat-spa.md) jest planowanym rozszerzeniem odpoczynku w salonie. Publiczna publikacja Androida pozostaje przyszłą możliwością. Rodzinna wersja działa bez reklam, śledzenia i zakupów. [Projekt mechaniki towarzyszy](docs/COMPANIONS.md)

## Uruchomienie i weryfikacja

Należy użyć Node.js 24.13.1 lub nowszego wydania 24.x oraz npm 11.11.0 lub nowszego wydania 11.x. W CI używane są dokładne wersje z `.nvmrc` i workflow.

```sh
cd frontend
npm ci --engine-strict
npm run dev
```

Adres lokalnej aplikacji pojawi się w terminalu. Komendy weryfikacji uruchamia się z tego samego katalogu.

```sh
npm run lint
npm run typecheck
npm test
npm run contracts:check
npm run build
npx playwright install chromium
npm run test:browser
```

Testy przeglądarkowe uruchamiają build produkcyjny. `npm run test:browser:quick` pomija trzy długie przebiegi całej przygody. Zwykła komenda `npm run test:browser` uruchamia także te scenariusze. W razie brakujących bibliotek systemowych na Linuksie można użyć `npx playwright install --with-deps chromium`. Jeżeli środowisko ma już zgodną przeglądarkę, ścieżkę do programu można wskazać przez `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. [Zakres kontroli CI](docs/CI.md)

## Dokumentacja

- [Rozgrywka](docs/GAME_DESIGN.md), [towarzysze](docs/COMPANIONS.md) i [edukacja](docs/EDUCATION.md)
- [Architektura](docs/ARCHITECTURE.md), [treści](docs/CONTENT.md) i [prywatność](docs/PRIVACY.md)
- [Roadmapa i specyfikacje etapów](docs/ROADMAP.md) oraz [etap 15](docs/stages/15-curiosity-return.md)
- [Testy](docs/TESTING.md), [wdrożenie](docs/DEPLOYMENT.md) i [zasady pracy](AGENTS.md)
- [Oryginalność](docs/ORIGINALITY.md), [pochodzenie zasobów](ASSET_LICENSES.md) i [decyzja o architekturze lokalnej](docs/adr/0001-local-first-web-client.md)

Nazwa większości postaci i miejsc pozostaje robocza. Licencja open source projektu pozostaje nieustalona.
