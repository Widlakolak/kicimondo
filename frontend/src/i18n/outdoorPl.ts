import { outdoorPictureIds, outdoorPictures } from '../content/outdoorPictures.ts'

const activity = (title: string, instructions: string, hint: string, success: string) => ({ title, instructions, hint, success })
const trace = (title: string, hint: string, success: string) => activity(title, 'Prowadź palec od startu do mety.', hint, success)
const count = (title: string, success: string) =>
  activity(title, 'Policz obrazki.', 'Licz od lewej. Każdy obrazek policz raz.', success)
const add = (title: string, objects: string, success: string) =>
  activity(title, 'Ile razem?', `Policz ${objects} w obu grupach. Licz dalej po pierwszej grupie.`, success)
const subtract = (title: string, success: string) =>
  activity(title, 'Policz, ile zostało.', 'Pomiń przekreślone obrazki.', success)
const pair = (title: string, hint: string, success: string) => activity(title, 'Połącz pasujące obrazki.', hint, success)

export const outdoorText = {
  'orchard-apple-basket': count('Kosz jabłek', 'Kosz jest pełen jabłek!'),
  'orchard-pear-crate': add('Skrzynka gruszek', 'gruszki', 'Gruszki są w skrzynce!'),
  'orchard-fruit-sort': activity('Dwa koszyki', 'Gdzie rosną te owoce?', 'Jabłka i gruszki rosną na drzewach. Truskawki i arbuzy rosną blisko ziemi.', 'Owoce są rozdzielone.'),
  'orchard-tree-cards': pair('Drzewka owocowe', 'Znajdź na gałązkach owoc o takim samym kształcie.', 'Drzewka mają swoje obrazki.'),
  'orchard-fruit-cycle': activity('Od pąka do jabłka', 'Ułóż obrazki od pąka do owocu.', 'Najpierw jest pąk. Potem otwiera się kwiat.', 'Tablica pokazuje, jak pojawia się jabłko.'),
  'orchard-fruit-sign': activity('Szyld w sadzie', 'Wybierz słowo i pasujący owoc.', 'Przeczytaj słowo powoli. „Śliwka” zaczyna się na „ś”.', 'Szyld jest gotowy.'),
  'orchard-rain-barrel': count('Beczka deszczówki', 'W beczce jest deszczówka.'),
  'orchard-crate-labels': pair('Znaki na skrzynkach', 'Znajdź taki sam kształt. Koło nie ma rogów.', 'Skrzynki mają etykiety.'),
  'orchard-watering-curve': trace('Ścieżka kropli', 'Prowadź palec po łagodnych zakrętach, od zielonej kropki.', 'Niebieski ślad prowadzi do drzew.'),
  'orchard-post-ribbon': trace('Wstęga między słupkami', 'Przy każdym ostrym zakręcie skręć w drugą stronę.', 'Wstęga jest rozwieszona.'),
  'meadow-flower-basket': count('Łąkowy bukiet', 'Koszyk jest pełen kwiatów.'),
  'meadow-wing-pairs': pair('Dwa skrzydła', 'Kropki pasują do kropek, paski do pasków.', 'Motyle na tablicy mają oba skrzydła.'),
  'meadow-flower-colours': activity('Płatki i wzory', 'Rozdziel kwiaty według wzoru.', 'Szukaj pasków na niebieskich płatkach oraz kropki lub pierścienia na różowych.', 'Kwiaty są w dwóch grupach.'),
  'meadow-opening-bud': activity('Kwiat się budzi', 'Pokaż, jak otwiera się kwiat.', 'Zacznij od zamkniętego pąka.', 'Obrazki trafiły na tablicę.'),
  'meadow-stem-order': activity('Łodygi', 'Ułóż łodygi od najkrótszej.', 'Wszystkie zaczynają się na dole obrazka.', 'Łodygi stoją w kolejności.'),
  'meadow-pattern-board': pair('Wzory łąki', 'Popatrz, czy na tablicy są kreski, kropki czy jedne i drugie.', 'Wzory są ułożone.'),
  'meadow-butterfly-count': subtract('Motyle na łące', 'Wiemy, ile motyli zostało na łące.'),
  'meadow-rabbit-riddle': pair('Zagadka Kropki', 'Poszukaj długich uszu królika i okrągłych uszu myszy.', 'Kropka pokazuje kartę z uszami.'),
  'meadow-wind-waves': trace('Podmuch wiatru', 'Najpierw prowadź palec w górę, potem łagodnie w dół.', 'Na łące pojawiła się wstążka wiatru.'),
  'meadow-flower-loop': trace('Girlanda na łące', 'Obrysuj po kolei każdą pętlę. Możesz odpocząć przy zielonej kropce.', 'Girlanda jest gotowa.'),
  'forest-trail-squirrel-riddle': pair('Zagadka Rudki', 'Puszysty ogon pasuje do wiewiórki, a cienki do myszy.', 'Rudka pokazuje rysunek ogona.'),
  'forest-trail-hedgehog-riddle': pair('Zagadka Gucia', 'Ptak ma pióra. Jeż ma na grzbiecie kolce.', 'Gucio pokazuje obrazek kolców.'),
  'forest-trail-tracks': pair('Trop na tabliczce', 'Porównaj liczbę i kształt śladów na rysunkach.', 'Tabliczka z tropami jest gotowa.'),
  'forest-trail-pinecones': count('Sosnowe szyszki', 'Kosz szyszek jest pełny.'),
  'forest-trail-sign-order': activity('Kropki na znakach', 'Ułóż znaki od najmniejszej liczby kropek.', 'Zacznij od tabliczki z jedną kropką.', 'Znaki stoją w kolejności.'),
  'forest-trail-pine-counter': add('Sosnowe gałązki', 'gałązki', 'Gałązki są na tacy.'),
  'forest-trail-shady-bends': trace('Wijąca się ścieżka', 'Prowadź palec po długim zakręcie, jak przy rysowaniu litery S.', 'Wstęga pokazuje zakręty na ścieżce.'),
  'forest-trail-stone-loop': trace('Pętla wokół kamienia', 'Okrąż środek, a potem wyjdź po krótkiej kresce.', 'Kamień ma nowy znak.'),
  'clearing-owl-riddle': pair('Zagadka Świetlika', 'Popatrz na cały kształt. Żołądź ma czapeczkę.', 'Świetlik odkłada gotowe karty.'),
  'clearing-picnic-story': activity('Piknik zwierząt', 'Ułóż obrazki z pikniku.', 'W tej bajce najpierw zwierzęta rozkładają koc, potem stawiają koszyk.', 'Piknik ma swoją stronę w książce.'),
  'clearing-leaf-basket': count('Jesienne liście', 'Liście są w koszyku.'),
  'clearing-flower-sum': add('Kwiaty na polanie', 'kwiaty', 'Kwiaty są w donicy.'),
  'clearing-shadow-cards': pair('Cienie na polanie', 'Sprawdź krawędzie. Szyszka i kamień mają różne kształty.', 'Tablica z cieniami jest gotowa.'),
  'clearing-nature-sort': activity('Liście i kamienie', 'Rozdziel liście i kamienie.', 'Liście mają żyłki. Kamyki nie mają żyłek.', 'Liście i kamienie są na osobnych tacach.'),
  'clearing-loop-and-tail': trace('Pętla na polanie', 'Zrób pętlę, wróć do skrzyżowania i na końcu poprowadź kreskę w prawo.', 'Wstążka jest na słupku.'),
  'clearing-arch-ribbon': trace('Kreska i łuk', 'Narysuj najpierw prosty odcinek. Potem płynnie przejdź w łuk.', 'Słupek ma dwukolorową wstęgę.'),
  'stream-stone-count': count('Kamienie na obrazku', 'Kamienie na tablicy są policzone.'),
  'stream-reed-count': subtract('Trzciny przy wodzie', 'Rysunek trzcin jest gotowy.'),
  'stream-ripple-order': activity('Kręgi na wodzie', 'Ułóż fale od najmniejszej do największej.', 'Najmniejsza ma najkrótszą kreskę.', 'Fale są ułożone od małej do dużej.'),
  'stream-water-shapes': pair('Odbicia nad strumykiem', 'Znajdź w odbiciu ten sam zarys liścia, kamienia albo trzciny.', 'Tablica pokazuje odbicia.'),
  'stream-pebble-sort': activity('Kształty kamyków', 'Rozdziel kamyki z rogami i bez rogów.', 'Kwadrat i prostokąt mają cztery rogi.', 'Kamyki są na dwóch tacach.'),
  'stream-wave-line': trace('Falująca woda', 'Faluj łagodnie. Możesz unieść palec i wrócić do kropki.', 'Niebieska wstęga faluje przy tablicy.'),
  'stream-bridge-arches': trace('Łuki na rysunku mostku', 'Poprowadź palec po jednym łuku, potem po drugim.', 'Rysunek mostku jest gotowy.'),
  'grove-acorn-count': count('Koszyk żołędzi', 'Żołędzie są w koszyku.'),
  'grove-leaf-pairs': pair('Liść czy igły?', 'Dąb ma szerokie liście. Sosna ma cienkie igły.', 'W kąciku jest przewodnik po liściach.'),
  'grove-leaf-sort': activity('Zakręty i igły', 'Przyporządkuj szerokie liście i cienkie igły.', 'Dębowe liście mają zaokrąglone klapy. Igły są cienkie.', 'Taca z liśćmi jest ułożona.'),
  'grove-acorn-sum': add('Żołędzie na tacach', 'żołędzie', 'Taca jest pełna żołędzi.'),
  'grove-woodland-book': activity('Leśna książka', 'Ułóż obrazki o robieniu książki.', 'W bajce zwierzęta zaczynają od czystej kartki. Potem rysują.', 'Leśna książka jest gotowa!'),
  'grove-hill-writing': trace('Dwie górki', 'Prowadź palec do góry, w dół i jeszcze raz do góry.', 'Górki zdobią leśny drogowskaz.'),
  'grove-hook-writing': trace('Haczyk i pętla', 'Obrysuj haczyk, potem zakręć i zamknij pętlę.', 'Wzór zdobi bramkę w zagajniku.'),
} as const

const labelled = <K extends string, V>(ids: readonly K[], label: (id: K) => V) =>
  Object.fromEntries(ids.map((id) => [id, label(id)])) as Record<K, V>

const counter = (count: string, item: string, crossed: string) => ({ count, item, crossed })

export const outdoorPl = {
  locations: {
    orchard: { title: 'Sad', map: 'Widok sadu z góry' },
    meadow: { title: 'Łąka', map: 'Widok łąki z góry' },
    'forest-trail': { title: 'Leśna ścieżka', map: 'Widok leśnej ścieżki z góry' },
    clearing: { title: 'Polana', map: 'Widok polany z góry' },
    stream: { title: 'Strumyk', map: 'Widok strumyka z góry' },
    grove: { title: 'Zagajnik', map: 'Widok zagajnika z góry' },
  },
  exits: {
    'orchard-gate': { prompt: 'Brama prowadzi do sadu.', unlocked: 'Sad jest otwarty!' },
    'forest-gate': { prompt: 'Brama prowadzi na leśną ścieżkę.', unlocked: 'Las jest otwarty!' },
    'to-garden': { prompt: 'Wróć do ogrodu.' },
    'to-meadow': { prompt: 'Tędy wejdziesz na łąkę.' },
    'to-orchard': { prompt: 'Wróć do sadu.' },
    'to-clearing': { prompt: 'Tędy wejdziesz na polanę.' },
    'to-forest-trail': { prompt: 'Wróć na leśną ścieżkę.' },
    'to-stream': { prompt: 'Tędy dojdziesz do strumyka.' },
    'to-grove': { prompt: 'Tędy wejdziesz do zagajnika.' },
    'back-to-clearing': { prompt: 'Wróć na polanę.' },
    'back-to-meadow': { prompt: 'Wróć na łąkę.' },
  },
  animals: {
    'meadow-rabbit-riddle': { name: 'Kropka', greeting: 'Kto ma takie uszy?', thanks: 'Dziękuję! Teraz znajdę wszystkie pary uszu.' },
    'forest-trail-squirrel-riddle': { name: 'Rudka', greeting: 'Czyj to ogon? Porównaj rysunki.', thanks: 'Dziękuję! Na karcie widać mój puszysty ogon.' },
    'forest-trail-hedgehog-riddle': { name: 'Gucio', greeting: 'Kto ma kolce, a kto pióra?', thanks: 'Dziękuję! Moje kolce dobrze widać na obrazku.' },
    'clearing-owl-riddle': { name: 'Świetlik', greeting: 'Do których obrazków pasują te cienie?', thanks: 'Dziękuję! Karty z cieniami są gotowe.' },
  },
  groups: {
    'out-tree-fruit': 'Rosną na drzewach', 'out-ground-fruit': 'Rosną przy ziemi',
    'out-spotted-flowers': 'Różowe · kropki i pierścienie', 'out-striped-flowers': 'Niebieskie · paski',
    'out-leaves': 'Liście', 'out-stones': 'Kamienie',
    'out-rounded': 'Bez rogów', 'out-angular': 'Z rogami',
    'out-lobed': 'Szerokie liście', 'out-needlelike': 'Liście w kształcie igieł',
  },
  items: labelled(outdoorPictureIds, (id) => outdoorPictures[id].label),
  pictures: labelled(outdoorPictureIds, (id) => 'Obrazek: ' + outdoorPictures[id].label),
  counters: {
    'out-pear': counter('Ile widzisz gruszek?', 'Gruszka', 'Przekreślona gruszka'),
    'out-drop': counter('Ile widzisz kropli?', 'Kropla', 'Przekreślona kropla'),
    'out-moth': counter('Ile widzisz motyli?', 'Motyl', 'Przekreślony motyl'),
    'out-cone': counter('Ile widzisz szyszek?', 'Szyszka', 'Przekreślona szyszka'),
    'out-pine': counter('Ile widzisz gałązek?', 'Gałązka', 'Przekreślona gałązka'),
    'out-leaf': counter('Ile widzisz liści?', 'Liść', 'Przekreślony liść'),
    'out-stone': counter('Ile widzisz kamieni?', 'Kamień', 'Przekreślony kamień'),
    'out-reeds': counter('Ile widzisz trzcin?', 'Trzcina', 'Przekreślona trzcina'),
    'out-acorn': counter('Ile widzisz żołędzi?', 'Żołądź', 'Przekreślony żołądź'),
  },
}
export const outdoorInteractions = labelled(Object.keys(outdoorText) as (keyof typeof outdoorText)[], (id) => ({ prompt: outdoorText[id].title }))
