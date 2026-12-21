export const ALPHABET_LEVELS = [
  {
    level: 1,
    title: 'Letters A – E',
    letters: ['A', 'B', 'C', 'D', 'E'],
    stepMs: 330,
  },
  {
    level: 2,
    title: 'Letters F – J',
    letters: ['F', 'G', 'H', 'I', 'J'],
    stepMs: 310,
  },
  {
    level: 3,
    title: 'Letters K – O',
    letters: ['K', 'L', 'M', 'N', 'O'],
    stepMs: 290,
  },
  {
    level: 4,
    title: 'Letters P – T',
    letters: ['P', 'Q', 'R', 'S', 'T'],
    stepMs: 270,
  },
  {
    level: 5,
    title: 'Letters U – Z',
    letters: ['U', 'V', 'W', 'X', 'Y', 'Z'],
    stepMs: 250,
  },
];

export const NUMBER_LEVELS = [
  {
    level: 1,
    title: 'Numbers 1 – 5',
    numbers: ['1', '2', '3', '4', '5'],
    stepMs: 330,
  },
  {
    level: 2,
    title: 'Numbers 6 – 10',
    numbers: ['6', '7', '8', '9', '10'],
    stepMs: 310,
  },
  {
    level: 3,
    title: 'Numbers 11 – 15',
    numbers: ['11', '12', '13', '14', '15'],
    stepMs: 290,
  },
  {
    level: 4,
    title: 'Numbers 16 – 20',
    numbers: ['16', '17', '18', '19', '20'],
    stepMs: 270,
  },
];

export const MATH_LEVELS = [
  { level: 1, title: 'Easy Addition (1–5)', op: 'add', maxVal: 5, questions: 5 },
  { level: 2, title: 'Addition up to 10', op: 'add', maxVal: 10, questions: 5 },
  { level: 3, title: 'Easy Subtraction (1–5)', op: 'sub', maxVal: 5, questions: 5 },
  { level: 4, title: 'Subtraction up to 10', op: 'sub', maxVal: 10, questions: 5 },
  { level: 5, title: 'Mixed Add & Subtract', op: 'mix', maxVal: 10, questions: 5 },
];

export const OBJECT_ITEMS = [
  { id: 'ball', label: 'Ball' },
  { id: 'chair', label: 'Chair' },
  { id: 'cup', label: 'Cup' },
  { id: 'book', label: 'Book' },
  { id: 'apple', label: 'Apple' },
];

export const OBJECT_LEVELS = [
  {
    level: 1,
    title: '5 Everyday Objects',
    items: OBJECT_ITEMS,
    questions: 5,
  },
];

export const AZ_LETTERS = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');

export const MICROGAMES = [
  {
    id: 'alphabet-snake',
    name: 'Alphabet Snake',
    badge: 'Ages 4–6 • 5 Levels',
    description: 'Slow, friendly pace. Eat scattered letter eggs A to Z across 5 levels!',
    type: 'alphabet',
  },
  {
    id: 'az-snake',
    name: 'A–Z Snake',
    badge: 'Ages 4–6 • Full A–Z',
    description: 'Gentle pace with a clear starting row. Collect all 26 letters A to Z in order!',
    type: 'az',
  },
  {
    id: 'number-snake',
    name: 'Number Snake',
    badge: 'Ages 4–6 • 1–20',
    description: 'Collect scattered number eggs from 1 to 20 in order across 4 levels!',
    type: 'numbers',
  },
  {
    id: 'jungle-math',
    name: 'Jungle Math',
    badge: 'Ages 4–6 • + / −',
    description: 'Count the 3D jungle eggs and solve simple addition & subtraction!',
    type: 'math',
  },
  {
    id: 'jungle-objects',
    name: 'Jungle Objects',
    badge: 'Ages 4–6 • 5 Objects',
    description: 'Look at the 3D object and identify Ball, Chair, Cup, Book & Apple!',
    type: 'objects',
  },
  {
    id: 'classic-snake',
    name: 'Classic Snake',
    badge: 'Arcade',
    description: 'Classic speed. Eat eggs to grow and beat your high score.',
    type: 'classic',
  },
];
