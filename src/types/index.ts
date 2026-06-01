export type TestMode = 'time' | 'words' | 'quote' | 'custom';

export interface User {
  id: string;
  name: string;
  color: string;   // hex avatar color
  createdAt: number;
}

export interface Lesson {
  id: string;
  name: string;
  level: number;
  keys: string[];
  description: string;
  focus: string;
  goal: string;
}
export type Difficulty = 'easy' | 'medium' | 'hard' | 'code';
export type ThemeAccent = 'yellow' | 'blue' | 'green' | 'red' | 'purple';

export interface TestConfig {
  mode: TestMode;
  duration: number;       // seconds (for time mode)
  wordCount: number;      // for words mode
  difficulty: Difficulty;
  punctuation: boolean;
  numbers: boolean;
  noBackspace: boolean;
}

export interface CharState {
  char: string;
  state: 'pending' | 'correct' | 'error' | 'extra';
}

export interface TestResult {
  id: string;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  duration: number;
  mode: TestMode;
  difficulty: Difficulty;
  timestamp: number;
  wpmHistory: { time: number; wpm: number }[];
  errorMap: Record<string, number>;
}

export interface SessionStats {
  testsCompleted: number;
  averageWpm: number;
  bestWpm: number;
  averageAccuracy: number;
  totalTime: number;
  streak: number;
}

export interface KeyMetrics {
  key: string;
  avgDelay: number;
  errorRate: number;
  pressCount: number;
}
