import type { Lesson } from '../types';

// Maps every key to its finger name
export const KEY_FINGER_MAP: Record<string, string> = {
  // Left pinky
  'q': 'left-pinky',  'a': 'left-pinky',  'z': 'left-pinky',  '1': 'left-pinky',
  // Left ring
  'w': 'left-ring',   's': 'left-ring',   'x': 'left-ring',   '2': 'left-ring',
  // Left middle
  'e': 'left-middle', 'd': 'left-middle', 'c': 'left-middle', '3': 'left-middle',
  // Left index (covers F G R T V B)
  'r': 'left-index',  'f': 'left-index',  'v': 'left-index',
  't': 'left-index',  'g': 'left-index',  'b': 'left-index',  '4': 'left-index', '5': 'left-index',
  // Right index (covers J H Y U N M)
  'y': 'right-index', 'h': 'right-index', 'n': 'right-index',
  'u': 'right-index', 'j': 'right-index', 'm': 'right-index', '6': 'right-index', '7': 'right-index',
  // Right middle
  'i': 'right-middle','k': 'right-middle',',': 'right-middle','8': 'right-middle',
  // Right ring
  'o': 'right-ring',  'l': 'right-ring',  '.': 'right-ring',  '9': 'right-ring',
  // Right pinky
  'p': 'right-pinky', ';': 'right-pinky', '/': 'right-pinky', '0': 'right-pinky',
};

export const FINGER_COLORS: Record<string, string> = {
  'left-pinky':   '#7c66d5',
  'left-ring':    '#4ba8a0',
  'left-middle':  '#76b041',
  'left-index':   '#e2b714',
  'right-index':  '#e88c44',
  'right-middle': '#ca4754',
  'right-ring':   '#4ba8a0',
  'right-pinky':  '#7c66d5',
};

export const FINGER_LABELS: Record<string, string> = {
  'left-pinky':   'L. Pinky',
  'left-ring':    'L. Ring',
  'left-middle':  'L. Middle',
  'left-index':   'L. Index',
  'right-index':  'R. Index',
  'right-middle': 'R. Middle',
  'right-ring':   'R. Ring',
  'right-pinky':  'R. Pinky',
};

export const lessons: Lesson[] = [
  {
    id: 'home-row',
    name: 'Home Row',
    level: 1,
    keys: ['a', 's', 'd', 'f', 'j', 'k', 'l'],
    description: 'The foundation of touch typing. Your fingers rest here — always return to home row after every keystroke.',
    focus: 'Feel the bumps on F and J. That\'s where your index fingers live. Never peek!',
    goal: 'Master home row muscle memory',
  },
  {
    id: 'top-row-vowels',
    name: 'Add Vowels',
    level: 2,
    keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', 'e', 'i', 'u', 'o'],
    description: 'Add E, I, U, O — vowels appear in almost every English word. Reach up from home position.',
    focus: 'E = left middle finger up. I = right middle up. U = right index up. O = right ring up.',
    goal: 'Type all vowels without looking',
  },
  {
    id: 'top-row',
    name: 'Top Row',
    level: 3,
    keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    description: 'QWERT YUIOP — practice the top row in isolation before combining with home row.',
    focus: 'Always reach UP from home row — don\'t move your whole hand. Return immediately.',
    goal: 'Reach top row without repositioning hand',
  },
  {
    id: 'bottom-row',
    name: 'Bottom Row',
    level: 4,
    keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
    description: 'ZXCVBNM — curl your fingers DOWN from home row. C and V are the most used here.',
    focus: 'V = left index curl down. N/M = right index curl down. Keep pinky anchored.',
    goal: 'Curl without looking at keyboard',
  },
  {
    id: 'left-hand',
    name: 'Left Hand Only',
    level: 5,
    keys: ['q', 'w', 'e', 'r', 't', 'a', 's', 'd', 'f', 'g', 'z', 'x', 'c', 'v', 'b'],
    description: 'All 15 keys typed with the left hand. Build independence between hands.',
    focus: 'Left hand covers Q→T, A→G, Z→B. Keep right hand resting on J K L ;',
    goal: 'Left hand fluency and independence',
  },
  {
    id: 'right-hand',
    name: 'Right Hand Only',
    level: 6,
    keys: ['y', 'u', 'i', 'o', 'p', 'h', 'j', 'k', 'l', 'n', 'm'],
    description: 'All keys typed with the right hand. Mirror exercise to the left-hand lesson.',
    focus: 'Right hand covers Y→P, H→;, N→/. Keep left hand resting on A S D F.',
    goal: 'Right hand fluency and independence',
  },
  {
    id: 'most-common',
    name: 'Common Letters',
    level: 7,
    keys: ['e', 't', 'a', 'o', 'i', 'n', 's', 'h', 'r', 'l', 'd'],
    description: 'The 11 most frequent letters in English. These form ~80% of all text you\'ll ever type.',
    focus: 'Speed and accuracy here translates directly to faster real-world typing.',
    goal: 'Fast, confident strokes on high-frequency keys',
  },
  {
    id: 'full-keyboard',
    name: 'Full Keyboard',
    level: 8,
    keys: 'abcdefghijklmnopqrstuvwxyz'.split(''),
    description: 'All 26 letters combined. This is the culmination of touch typing practice.',
    focus: 'Trust your muscle memory. Eyes on the screen — not the keyboard. Flow.',
    goal: 'Full keyboard proficiency — no peeking',
  },
];

export function generateLessonText(keys: string[], wordCount = 20): string {
  const vowels = keys.filter(k => 'aeiou'.includes(k));
  const consonants = keys.filter(k => !'aeiou'.includes(k));
  const words: string[] = [];

  for (let i = 0; i < wordCount; i++) {
    const len = 3 + Math.floor(Math.random() * 3); // 3–5 chars
    let word = '';
    for (let j = 0; j < len; j++) {
      if (vowels.length > 0 && consonants.length > 0) {
        // Alternate consonant/vowel for pronounceability
        word += (j % 2 === 0 ? consonants : vowels)[Math.floor(Math.random() * (j % 2 === 0 ? consonants : vowels).length)];
      } else {
        word += keys[Math.floor(Math.random() * keys.length)];
      }
    }
    words.push(word);
  }
  return words.join(' ');
}
