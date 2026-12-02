# Zasady pracy w repozytorium

## Przed zmianami

- Przeczytaj README.md, docs/ROADMAP.md, specyfikację bieżącego etapu oraz dokumentację obszarów objętych zmianą.
- Sprawdź stan gałęzi, drzewa roboczego, zależności i testów. Ustal stan na podstawie repozytorium. W razie sprzeczności ze specyfikacją zastosuj najnowszą decyzję właściciela i odnotuj ją w dokumentacji. W niejasnym zakresie wybierz najmniejszą odwracalną zmianę i zapisz założenie.
- Pracuj nad jednym uzgodnionym etapem. Rozpoczęcie kolejnego etapu, zatwierdzenie scalenia, wdrożenie na QNAP, zmiany ustawień repozytorium i publikacja w Google Play wymagają zgody właściciela.

## Język i styl

- Tytuł i opis każdego pull requesta pisz wyłącznie po polsku. Zwięźle podaj zakres, sposób weryfikacji i ograniczenia.
- README, dokumentację techniczną oraz nowe i aktualizowane komentarze w kodzie pisz po polsku. Stosuj naturalny, techniczny, rzeczowy i bezosobowy styl. Pisz tak, jak dokumentuje się własny projekt. Komentarz wyjaśnia powód decyzji, gdy trudno go odczytać z kodu.
- Używaj prostych sformułowań. Unikaj języka marketingowego, sztucznych podsumowań, ozdobników, emoji i rozwlekłości. Pomijaj wzmianki o AI i narzędziach jako autorach implementacji.
- Opisuj rzeczywiste zachowanie kodu, oddzielaj funkcje gotowe od planowanych i podawaj wyniki faktycznie przeprowadzonych testów. Starsze dokumenty aktualizuj w zakresie bieżącej zmiany.
- Nazwy klas, metod, zmiennych i typów oraz identyfikatory techniczne i kontrakty API pozostają po angielsku. Zachowuj istniejące identyfikatory przy zmianach językowych. Teksty dla gracza przechowuj po polsku w zasobach lokalizacji.

## Kod

- Używaj TypeScriptu w trybie ścisłym, Reacta, Vite i zgodnej stabilnej wersji Phaser 3.x. Sprawdzaj wersje narzędzi. Przy zmianach zależności zapisz lockfile. Zachowaj przypiętą wersję Node LTS w repozytorium i CI.
- Phaser odpowiada za renderowanie świata, fizykę, animacje i ruch. React obsługuje menu, dostępny interfejs zadań i okna dialogowe. Logikę dziedzinową oddziel od obu warstw. Po odmontowaniu usuń nasłuchiwanie zdarzeń i instancje gry.
- Definiuj zadania, mapy, dialogi, bramki i ćwiczenia jako dane sprawdzane przy budowaniu. Identyfikatory są niezależne od etykiet i kolejności danych. Preferuj krótkie funkcje, czytelne nazwy i jawne typy.
- Backend używa Java 21, zgodnego stabilnego Spring Boot 4.x, Gradle Wrapper z Kotlin DSL, PostgreSQL i Flyway. Moduły odpowiadają obszarom funkcjonalnym. Dodawanie bibliotek, infrastruktury i abstrakcji wymaga konkretnej potrzeby.
- Gra lokalna działa bez serwera. Nagrody i postęp zapisuj atomowo i idempotentnie. Wersjonuj zapisy i treść. Testuj migracje i zachowuj prawidłowe zapisy.

## Bezpieczeństwo dzieci, oryginalność i utrzymanie

- Projekt wyklucza reklamy, czat, publiczne profile, śledzenie i konta dzieci. W kodzie, danych testowych i logach pomijaj prawdziwe dane dziecka, w tym imię, zdjęcie, szkołę i adres.
- Używaj własnych materiałów albo materiałów ze zweryfikowaną licencją i dokumentuj pochodzenie w ASSET_LICENSES.md. Oryginalność obejmuje grafikę, nazwy, postacie, mapy, charakterystyczne ekrany, muzykę i kod.
- Koty są fikcyjne. Nagradzaj interakcje uwzględniające zachowanie kota. Unikaj odliczania, serii, kar za przerwę i utraty nagród.
- Przechowuj klucze, hasła, osobiste zapisy i dane produkcyjne poza repozytorium. PostgreSQL i punkty administracyjne są prywatne. Zmiany usług QNAP, domen i tras wymagają osobnej zgody.

## Przed zakończeniem etapu

1. Uruchom odpowiednie testy oraz lint, sprawdzanie typów i build produkcyjny. Stosuj [plan kontroli CI](docs/CI.md): zachowuj szybkie testy krytycznych regresji, pełne przebiegi przed wydaniem i mierz czas. Nie usuwaj wartościowych asercji ani nie oznaczaj całych zestawów jako zbędnych bez analizy. Napraw regresje w zakresie zadania. Zapisz wyniki i dokładną przyczynę pominiętych kontroli.
2. Sprawdź scenariusz odbioru z klawiaturą i dotykiem. Odnotuj stan odbioru przez właściciela osobno.
3. Zaktualizuj README, roadmapę i dokumentację objętą zmianami. W opisie etapu podaj wykonane polecenia, wyniki i otwarte ograniczenia.
4. Przejrzyj diff pod kątem zmian niezwiązanych z zadaniem, danych prywatnych, plików wygenerowanych i licencji.
5. Użyj dedykowanej gałęzi i przygotuj jeden PR. Przekaż wynik, kroki odbioru i ograniczenia. Poczekaj na przegląd właściciela.
