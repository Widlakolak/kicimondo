export const practicePl = {
  enter: 'Poćwicz',
  title: 'Kocie zeszyty',
  level: 'Poziom',
  levels: { easy: 'Łatwe', medium: 'Średnie', hard: 'Trudne' },
  categories: {
    patterns: 'Szlaczki', digits: 'Cyfry', letters: 'Litery', numbers: 'Liczenie',
    matching: 'Dopasuj', ordering: 'Ułóż', completed: 'Ukończone zadania',
  },
  digit: (digit: string) => `Cyfra ${digit}`,
  letter: (letter: string) => `Litera ${letter}`,
  againWorld: 'Zagraj jeszcze raz',
  again: 'Jeszcze raz',
  next: 'Następne',
  back: 'Wróć',
  previousPage: 'Poprzednia strona',
  nextPage: 'Następna strona',
  page: (current: number, total: number) => `Strona ${current} z ${total}`,
  completedEmpty: 'Tu pojawią się zadania ukończone w grze.',
  noLevel: 'Wybierz inny poziom.',
  summary: 'Podsumowanie ćwiczeń',
  summaryEmpty: 'Nie ma jeszcze ukończonych ćwiczeń do pokazania.',
  summaryNote: 'Podsumowanie zostaje na tym urządzeniu.',
  skill: 'Umiejętność',
  sessions: 'Ukończone',
  recent: 'Ostatnie poziomy',
  suggestion: 'Propozycja',
  suggest: (level: string) => `Możesz wybrać poziom: ${level}.`,
  methods: { drawing: 'rysowanie', sequence: 'przyciski', activity: 'zadanie' },
  withHint: 'z podpowiedzią',
  export: 'Zapisz JSON',
  exportText: 'Pokaż dane do skopiowania',
  clear: 'Wyczyść historię',
  confirmClear: 'Usunąć podsumowanie ćwiczeń?',
  clearNote: 'Przygoda i gwiazdki zostaną zapisane.',
  cleared: 'Historia ćwiczeń została wyczyszczona.',
  unavailable: 'Nie udało się odczytać lub zapisać podsumowania na tym urządzeniu.',
}

const counting = (title: string) => ({
  title, instructions: 'Policz i wybierz liczbę.', hint: 'Policz obrazki po kolei.', success: 'Dobrze!',
})
const adding = (title: string) => ({
  title, instructions: 'Dodaj obie grupy.', hint: 'Podpowiedź pokazuje obie grupy. Policz je razem.', success: 'Dobrze!',
})
const subtracting = (title: string) => ({
  title, instructions: 'Wybierz, ile zostało.', hint: 'Pomiń przekreślone obrazki.', success: 'Dobrze!',
})
export const practiceChallengesPl = {
  practiceCountPencils: counting('Policz ołówki'),
  practiceCountFlowers: counting('Policz kwiaty'),
  practiceAddDrops: adding('Dodaj krople'),
  practiceAddApples: adding('Dodaj jabłka'),
  practiceSubtractBoards: subtracting('Ile deseczek zostało?'),
  practiceSubtractTowels: subtracting('Ile ręczników zostało?'),
  practiceMatchBedroom: {
    title: 'Co jest w sypialni?', instructions: 'Połącz słowo z obrazkiem.',
    hint: 'Koc ma wzór, a koszyk ma uchwyt.', success: 'Pasuje!',
  },
  practiceOrderBooks: {
    title: 'Książki od dużej do małej', instructions: 'Wybieraj książki od największej do najmniejszej.',
    hint: 'Popatrz na wysokość książek.', success: 'Dobrze!',
  },
}
