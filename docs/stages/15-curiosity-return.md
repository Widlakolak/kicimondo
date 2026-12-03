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

## Realizacja

Ciekawość, nagroda, regeneracja i decyzja są zapisywane w jednej transakcji. Zadania wyprawowe wymagają trwałego zapisu również w grze solo. Gra odtwarza zachowaną decyzję przy wejściu do pokoju. Podczas wspólnego powrotu kot rusza po ścieżce do kolejnego przejścia na trasie, a gracz podąża za nim. Sprawdza się każdy odcinek kolizyjny, również na moście. Przejście zapisuje punkt wejścia i kolejny etap razem. Samodzielny powrót wykorzystuje pierwsze wyjście na planszy gracza. Po zmianie planszy pozostałe krawędzie są rozliczane poza widokiem. Każdy kot w drodze ma jeden przydział i własny identyfikator nagrody, który rozpoczął powrót.

Odpoczynek jest dostępny z profilu kota w Kicipedii. Używa istniejącej **Łagodnej fali** z podpowiedzią i alternatywą z przyciskami w trybie Nauka. Stan, rewizja próby i generacja zapisu chronią przed ponownym naliczeniem. Po ostatnim sekrecie można nadal odpoczywać i zmieniać towarzysza. Schemat zapisu 7 zachowuje treść świata 7, IndexedDB 2 i kompatybilność edukacyjną 4. APK ma wersję 0.15.0 i kod 17.

## Wyniki weryfikacji

- `npm ci --engine-strict`, `npm run lint`, `npm run typecheck`, `npm test` (247 testów), `npm run contracts:check` i `npm run build` przeszły na Linuksie z Node.js 24.13.1 oraz npm 11.11.0.
- Dwa przebiegi regresji przejścia przez most i progu sadu zaliczyły cztery próby w Chromium 158. Weryfikacja obejmuje krok z nieudanym zapisem, ponowienie i dotarcie do legalnego wejścia po ponownym otwarciu gry.
- Lokalny szybki zestaw z dopasowaniem płótna zaliczył 69/69. W GitHub Actions na `cadb8ba` szybki zestaw zaliczył 69/69 w 5 min, a pełna kontrola 72/72 w 14 min 16 s. Pełna kontrola obejmowała 100 gwiazdek solo, 18 lokacji i 108 gwiazdek po sekretach oraz budowę APK. [Czasy i zakres CI](../CI.md#zmierzone-czasy-etapu-15)
- W pierwszym szybkim przebiegu test treningu wysłał dotyk przed dopasowaniem kamery po przejściu z wysokiego okna do poziomego. Ślad pokazał zmianę przesunięcia kamery w łazience z (152, 15) na (−19, −3) pomiędzy obliczeniem punktu tapnięcia a obsługą dotyku. Testy ruchu czekają, aż rozmiar i pozycja płótna odpowiadają aktualnemu polu gry. Trening, kosz filcu i przejście przez most zaliczyły po trzy powtórzenia po poprawce.
- Chromium 80.0.3987.0 na Linuksie w 390 × 844 i DPR 2 zaliczył migrację ze schematu 6, wydobycie sekretu, decyzję po pierwszej nagrodzie przy zasianym stanie 20, pominięcie drogi i odpoczynek offline. Ciekawość po odpoczynku wyniosła 25, a punkt wejścia to sypialnia od strony podestu.
- `./gradlew --no-daemon --max-workers=2 test bootJar --rerun-tasks` zaliczył dziewięć testów backendu, w tym pięć z PostgreSQL.
- Produkcyjne obrazy `linux/amd64` oraz `node scripts/qnapSmoke.mjs` przeszły lokalnie wraz z aktualizacją offline, odtworzeniem kopii i powrotem do poprzedniego obrazu. Lokalny daemon zweryfikował konfigurację pamięci, a egzekwowanie limitów sprawdza produkcyjny test w GitHub Actions.
- `npm run build:android`, `assembleDebug` i `verify-apk.sh` zaliczone lokalnie z minimum API 24. Odbiór fizycznego MediaPad T5, instalacji PWA na telefonie oraz aktualizacji APK z tym samym certyfikatem pozostaje do wykonania.

## Odbiór ręczny

1. Wczytać zapis etapu 14 i sprawdzić postęp, sekrety, aktywnego kota i stan 100/100. Wejść z kotem do sadu, ukończyć pięć nowych zadań i sprawdzić kolejno 80, 60, 40, 20 i 0. Przy 20 powinna pojawić się zapowiedź odpoczynku, a przy zerze gwiazdka i decyzja.
2. Wrócić do menu, uruchomić grę ponownie i wybrać **Zostaję tutaj**. Sprawdzić tę samą pozycję, odejście jednego kota i możliwość zdobycia następnej gwiazdki solo. Przed wyborem oraz po wybraniu pozostania przycisk **Pomiń drogę** jest niedostępny.
3. W osobnej wyprawie ukończyć ostatnie zadanie na wschodnim brzegu strumyka. Wybrać **Wracam z kotkiem** i obserwować wspólną drogę przez most. Sprawdzić pauzę, pełny ekran, zmianę rozmiaru okna i wznowienie po zamknięciu gry. Porównać wejście do domu kota po przejściu trasy i po jej pominięciu.
4. W Kicipedii wybrać wypoczywającego kota, użyć **Odpocznij z kotkiem** i wykonać szlaczek lub alternatywę z przyciskami. Stan powinien wzrosnąć o 25 bez dodatkowej gwiazdki. Wybrać kota ponownie i ukończyć zadanie. Sprawdzić też odpoczynek po zebraniu wszystkich 108 gwiazdek.
5. Wydobyć sekret, sprawdzić stan licznika, ukończyć właściwe zadanie i powtórzyć je w zeszytach. Koszt powinien wystąpić tylko raz. Powtórzyć w trybie offline na zainstalowanej PWA i na APK. Wersję instalowaną na istniejącym zapisie porównać z poprzednim podpisem zgodnie z instrukcją aktualizacji.
