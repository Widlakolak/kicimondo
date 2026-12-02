# Etap 15 — Ciekawość, odpoczynek i powrót z wyprawy

## Stan początkowy

PR #17 został scalony do main (c4ce1742c1741927122c2af1e993870a818b2a62). Frontend, Backend, Production images i Release images (46875836655) zakończyły się powodzeniem. Wydanie 0.14.0 jest opublikowane w GHCR. Weryfikacja obejmuje 239 testów jednostkowych, 61 scenariuszy przeglądarkowych i APK z kodem 16. Wdrożenie 0.14.0 na NAS, odbiór rozgrywki i fizycznego tabletu nie zostały jeszcze potwierdzone. Właściciel zlecił przegląd czasu CI i zatwierdził kontynuację, jeśli etap 14 jest zgodny z planem.

## Cel i zakres

Wprowadzić zachętę do zmiany towarzysza podczas kolejnych wypraw, bez presji czasu i utraty nagród. Zachować 18 miejsc, 100 zadań dostępnych solo i 8 sekretów. Nie dodawać nowych zadań z gwiazdkami, map, umiejętności, spa, serwera ani waluty.

## Ciekawość

Każdy z sześciu kotów ma osobny licznik 0–100, początkowo 100. Koszt wynosi 20 za pierwsze trwałe ukończenie zadania z gwiazdką na wyprawie z aktywnym towarzyszem (odjęcie do minimum 0, bez wartości ujemnych). Wyprawa obejmuje sad, łąkę, leśną ścieżkę, polanę, strumyk i gaj (istniejące isOutdoor). Dom, ogród, piwnica i warsztat nie są wyprawą. Sekret kosztuje 20 wyłącznie za ukończenie wydobytego zadania; gest, wydobycie i wskazówka nic nie kosztują. Zaliczenie gwiazdki, koszt, regeneracja innych kotów i ewentualny stan decyzji są jedną transakcją. Bez dodatkowego kosztu za chodzenie, pływanie, animację, obrót, pauzę, czas offline, podpowiedzi, nieudaną próbę, powtórkę, głaskanie, trening i zeszyty. Nie naliczać kosztu podczas gry solo.

HUD pokazuje krótki stan ciekawości aktywnego kota, np. 80/100, także w pełnym ekranie. Kicipedia pokazuje licznik i dostępność poznanych kotów. Przy przejściu z wartości powyżej 20 do zakresu 1–20 pokazać spokojną informację wraz z wynikiem zadania. Regeneracja +25 oznacza, że licznik nie zawsze jest wielokrotnością 20; dla 25 → 5 obowiązuje ten sam komunikat. Przy wyborze kota z wartością 1–20 widoczny jest niski stan licznika, bez dodatkowego blokującego okna. Nie wyświetlać ostrzeżenia ponownie po przeładowaniu, samym ruchu ani powtórce. Przy 0 kot chce odpocząć, nie jest chory, smutny ani rozczarowany dzieckiem. Bez czerwonej presji, odliczania lub utraty zaufania.

Zmiana towarzysza tylko w obszarze domowym; nie resetuje licznika. Kot przy 0 nie może zostać wybrany jako towarzysz. Pozostałe warunki przyjaźni, zaproszeń i treningu pozostają bez zmian. Kot odpoczywający nie jest nowym typem choroby ani karą.

## Decyzja przy zerze

Po piątym nowym zadaniu od pełnego licznika trwały zapis zawiera gwiazdkę, ciekawość 0 i oczekującą decyzję powiązaną z unikalnym ID nagrody, kotem i miejscem. Zachować stan do wyboru gracza, nawet po zamknięciu lub przeładowaniu aplikacji. Najpierw pokazać uzyskaną nagrodę, następnie czytelny wybór dwóch równorzędnych działań:

- Zostaję tutaj — kot wraca sam, gracz zachowuje miejsce, pozycję i kontrolę.
- Wracam z kotkiem — gracz biegnie automatycznie za kotem do jego przypisanego domu.

Nie wybierać za gracza na podstawie upływu czasu, Escape, Wstecz, przerwy lub wyjścia do menu. Można wrócić do menu bez utraty decyzji; po wznowieniu decyzja nadal czeka. Nie dopuścić do kolejnych nagradzanych zadań lub zwykłego przejścia, dopóki oczekuje decyzja. Nie pokazywać przycisku Pomiń drogę przed wyborem wspólnego powrotu.

## Powrót

Wykorzystać rzeczywiste krawędzie transitions, dostępne progi i nawigację kolizyjną. Wyznaczyć ograniczoną, deterministyczną trasę od bieżącego miejsca do assignedHome danego kota. Cel to legalny punkt wejścia do przypisanego pokoju, wynikający z ostatniej krawędzi, a nie zawsze ogród. Sprawdzić możliwość powrotu każdego kota z każdej z sześciu lokacji wyprawy. Nie tworzyć uniwersalnej teleportacji, nowych bram lub przejść przez ściany/wodę.

Wspólny powrót: zapisać wybór, etap trasy i legalny cel; kot prowadzi, a postać podąża po istniejącej bezpiecznej trasie. W każdym miejscu użyć rzeczywistego anchor wyjścia i routeTo, z uwzględnieniem ograniczeń ruchu i mostu. Przejście pomiędzy pokojami zapisuje właściwy checkpoint i postęp w jednej transakcji. Po przeładowaniu wznowić od ostatniego zatwierdzonego wejścia, nie zapisywać współrzędnych każdej klatki. Zablokować zwykłe ruchy i zadania podczas automatycznego prowadzenia, zachować dostęp do pauzy i wyjścia do menu. Pauza, tło, zmiana rozmiaru, ograniczony ruch i ponowne otwarcie nie mogą powodować utraty postępu lub duplikacji kota. Po dotarciu kot kończy przydział powrotu i odpoczywa w domu; gracz zostaje przy legalnym punkcie wejścia. Przycisk Pomiń drogę dostępny wyłącznie w trybie wspólnym kończy powrót do dokładnie tego samego legalnego celu, po ponownej walidacji całej pozostałej trasy. Nie wymuszać oglądania animacji.

Samodzielny powrót: odłączyć towarzysza atomowo po wyborze pozostania; zachować stan powrotu kota niezależny od checkpointu gracza. Pokazać krótkie odejście kota do legalnego wyjścia, jeśli gracz nadal jest w tej scenie, bez blokowania ruchu gracza. Dalsza droga poza widokiem może zostać rozliczona logicznie po zweryfikowanych krawędziach bez symulowania nieobserwowanych pomieszczeń. Zakończyć powrót trwałym poleceniem dopiero po bezpiecznej trasie; jeśli aplikacja zostanie zamknięta lub gracz zmieni miejsce, odtworzyć/rozliczyć zapisany powrót przy wznowieniu, nie przenosić gracza. Nie używać czasu rzeczywistego do regeneracji. Nie pokazywać przycisku pomijania przy wyborze pozostania. Kot w trakcie powrotu nie jest dostępny do wyboru, treningu, odpoczynku lub normalnego renderowania w domu. Jedno zwierzę ma dokładnie jeden autorytatywny przydział; nie kopiować aktorów. Obsłużyć rozłączne powroty różnych kotów, jeżeli gracz zdąży wrócić sam i wybrać innego; stan ograniczony liczbą kotów. Nie uruchamiać odliczania ani ukrytego procesu na serwerze.

Nieudana transakcja nie może przenieść gracza lub kota. Zostawić ostatni legalny stan i możliwość ponowienia; brak trasy zgłosić jako błąd do naprawy, nie omijać kolizji. Każdy krok, decyzja i pominięcie sprawdzają oczekiwany identyfikator powrotu, kota, bieżącą krawędź i generację zapisu. Stare wywołania nie mogą zakończyć innej podróży.

## Regeneracja — początkowy balans

Po każdym nowym trwałym zadaniu wykonanym na wyprawie z aktywnym kotem przywrócić 25 ciekawości każdemu zaprzyjaźnionemu kotu odpoczywającemu w swoim domu, maksymalnie do 100. Wykluczyć aktywnego towarzysza, niezaproszonego gościa, kota na treningu lub w trakcie powrotu. Nie regenerować przez chodzenie, powtórki ani upływ czasu.

Dodać prostą, powtarzalną czynność odpoczynku w obszarze domowym. W Kicipedii wybrać odpoczywającego kota i opcję Odpocznij z kotkiem; jedno krótkie łagodne ćwiczenie z istniejącej rodziny szlaczków (tryb Nauka, podpowiedź i alternatywa przyciskami) przywraca wybranemu kotu 25. Nie tworzyć nowej lokacji ani stanowiska spa. Czynność dostępna dla zaprzyjaźnionego, zaproszonego lub własnego kota przypisanego do domu, nie dla towarzysza/trenującego/powracającego. Przy pełnym liczniku nie wymagać ćwiczenia. Kot może uczyć się umiejętności również przy zerowej ciekawości, lecz podczas treningu nie odpoczywa. Nie przyznawać gwiazdek, zaufania, wyników treningu, historii zeszytów ani materiałów. Każda nowa świadomie rozpoczęta próba może regenerować, pojedyncza próba tylko raz. Przy nieudanym zapisie pozostawić poprzedni stan. Mechanika umożliwia odzyskanie ciekawości nawet po ukończeniu wszystkich 108 zadań i przy wszystkich kotach na 0. Wartości +25 i sposób odpoczynku są propozycją do dostrojenia po odbiorze; spa pozostaje etapem 16.

## Zapis i integracja

Schemat 7, treść świata 7, kompatybilność edukacyjna 4, IndexedDB 2 bez zmiany struktury bazy. Migracja 6/7 i wcześniejszych obsługiwanych par zachowuje wszystkie nagrody, sekrety, trening, przydziały, zaufanie, profil, checkpoint, pakiet edukacyjny i zeszyty. Ciekawość wszystkich kotów początkowo 100, brak decyzji i powrotów. Reset usuwa stany ciekawości/powrotów i przywraca 100. Starszy klient nie może nadpisać nowego schematu.

Użyć typowanych poleceń, istniejącego applyCommand, repozytorium i ochrony generacji. Sprawdzić rzeczywisty trwały stan w transakcji, nie tylko kopię z UI. Zaliczenie nagradzanego zadania na wyprawie wymaga trwałego zapisu również przy grze solo, aby nie dopuścić do niespójnego kosztu przy zmianie towarzysza w innej karcie. W przypadku niepowodzenia pokazać możliwość ponowienia bez tymczasowej gwiazdki/kosztu. Zweryfikować oczekiwane miejsce, towarzysza, stan decyzji/powrotu i tożsamość próby; unikalny ID nagrody chroni przed ponownym kosztem. Nie zmieniać dotychczasowych reguł historii, przyjaźni i dowodów sekretów. Historyczny dowód wydobycia nie zależy od aktualnej ciekawości lub przydziału. Walidować skończone całkowite wartości w zakresie 0–100, znane koty, brak konfliktów przydziałów, powiązanie decyzji z rzeczywistym ukończonym zadaniem wyprawy, legalne krawędzie i checkpointy, zgodność celu z assignedHome oraz brak cykli. Nie dodawać rejestru każdego kroku ani kopii gwiazdek. Trwałe stany są źródłem prawdy po wznowieniu.

## Weryfikacja

- Jednostkowo: wszystkie koszty, wyjątki, 100→80→60→40→20→0, dokładnie jedna nagroda/koszt, regeneracja +25 z limitem, wszystkie wykluczenia, brak czasu rzeczywistego, odzyskanie wszystkich kotów przy 108, migracje, reset, awaria transakcji, stara karta/wywołanie, nieprawidłowe stany i legalne trasy powrotne. Zachować dotychczasowe 239 testów lub udokumentować równoważne scalenie faktycznych duplikatów.
- Przeglądarka: faktyczne pięć nowych zadań z kotem, ostrzeżenie przy 20, piąta gwiazdka i obie decyzje, samodzielne pozostanie bez zmiany pozycji, możliwość gry solo, powrót przez rzeczywiste krawędzie i most ze wschodniego brzegu, wspólny powrót z pominięciem do tego samego checkpointu, powrót do różnego domu kota, odtworzenie decyzji i powrotu po reload, pauza/tło/obrót, błąd zapisu, regeneracja i ponowny wybór kota, sekret i powtórka bez podwójnego kosztu, gra offline, pełny ekran i wysokie okno bez ekranu obrotu. Testy korzystają z osiągalnych zapisów do przygotowania sytuacji, ale właściwy koszt, wybór, ruch i odpoczynek wykonują przez UI.
- Zachować pełną ścieżkę 100 gwiazdek solo i wszystkie 8 sekretów. Dostosować scenariusz sekretów do prawdziwego kosztu po pięciu zadaniach: wrócić z kotem, odpocząć lub zmienić towarzysza przez UI. Nie wyłączać ciekawości w testach. Zachować krótkie regresje dotyku, nawigacji, zapisu i poziomego układu.
- Wykonać plan [optymalizacji CI](../CI.md), zachowując pełną weryfikację przed publikacją. Nie usuwać wartościowego testu tylko z powodu wieku. Zmierzyć rzeczywisty czas przed/po i podać zakres pominięty w szybkiej kontroli.
- APK 0.15.0, versionCode 17 lub następny monotoniczny; API 24, sensorLandscape, istniejący app ID i origin. Fizyczny MediaPad T5 i aktualizacja z tym samym podpisem pozostają osobnym odbiorem. Zachować backend, pakiety, GHCR i konfigurację NAS.
- Jeden PR na stage-15-curiosity-return; tytuł, opis, dokumentacja i nowe komentarze po polsku, technicznie i bezosobowo zgodnie z AGENTS.md. Zaktualizować README, ROADMAP, COMPANIONS, GAME_DESIGN, CONTENT, ARCHITECTURE, TESTING, DEPLOYMENT i właściwe instrukcje. Nie scalać, publikować ani wdrażać automatycznie. Nie rozpoczynać etapu 16.
