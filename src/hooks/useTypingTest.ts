import { useState, useEffect, useRef, useCallback } from 'react';
import type { CharState, TestResult, TestConfig } from '../types';
import { calculateWpm, calculateAccuracy, generateId, saveResult } from '../utils';
import { getWordList, getQuote } from '../data/wordLists';

type Phase = 'idle' | 'typing' | 'finished';

export function useTypingTest(config: TestConfig, active = true, userId = 'default') {
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [chars, setChars] = useState<CharState[]>([]);
  const [cursor, setCursor] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [timeLeft, setTimeLeft] = useState(config.duration);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [result, setResult] = useState<TestResult | null>(null);
  const [wpmHistory, setWpmHistory] = useState<{ time: number; wpm: number }[]>([]);
  const [liveWpm, setLiveWpm] = useState(0);
  const [liveAcc, setLiveAcc] = useState(100);

  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wpmTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const keyTimingsRef = useRef<Record<string, { delays: number[]; errors: number; count: number }>>({});
  const lastKeyTimeRef = useRef<number>(0);
  const correctCharsRef = useRef(0);
  const incorrectCharsRef = useRef(0);
  const totalCharsRef = useRef(0);
  const errorMapRef = useRef<Record<string, number>>({});
  const charsRef = useRef<CharState[]>([]);
  const cursorRef = useRef(0);
  const phaseRef = useRef<Phase>('idle');
  const wpmHistoryRef = useRef<{ time: number; wpm: number }[]>([]);
  const finishedRef = useRef(false);
  const activeRef = useRef(active);
  activeRef.current = active;

  const generateText = useCallback(() => {
    if (config.mode === 'quote') {
      const q = getQuote();
      setAuthor(q.author);
      return q.text;
    }
    setAuthor('');
    const count = config.mode === 'time' ? 250 : config.wordCount;
    return getWordList(config.difficulty, config.punctuation, config.numbers, count);
  }, [config]);

  const initTest = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (wpmTimerRef.current) clearInterval(wpmTimerRef.current);

    const newText = generateText();
    const newChars: CharState[] = newText.split('').map(c => ({ char: c, state: 'pending' }));

    setText(newText);
    setChars(newChars);
    charsRef.current = newChars;
    setCursor(0);
    cursorRef.current = 0;
    setPhase('idle');
    phaseRef.current = 'idle';
    setTimeLeft(config.duration);
    setTimeElapsed(0);
    setResult(null);
    setWpmHistory([]);
    wpmHistoryRef.current = [];
    setLiveWpm(0);
    setLiveAcc(100);
    correctCharsRef.current = 0;
    incorrectCharsRef.current = 0;
    totalCharsRef.current = 0;
    errorMapRef.current = {};
    lastKeyTimeRef.current = 0;
    finishedRef.current = false;
  }, [generateText, config.duration]);

  useEffect(() => { initTest(); }, [initTest]);

  const finishTest = useCallback((elapsed: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);
    if (wpmTimerRef.current) clearInterval(wpmTimerRef.current);

    setPhase('finished');
    phaseRef.current = 'finished';

    const correct = correctCharsRef.current;
    const errors = incorrectCharsRef.current;
    const total = correct + errors;
    const currentCursor = cursorRef.current;
    const wpm = calculateWpm(correct, elapsed);
    const rawWpm = calculateWpm(currentCursor, elapsed);
    const accuracy = calculateAccuracy(correct, total);
    const errorMap = { ...errorMapRef.current };

    const res: TestResult = {
      id: generateId(),
      wpm,
      rawWpm,
      accuracy,
      correctChars: correct,
      incorrectChars: errors,
      totalChars: total,
      duration: elapsed,
      mode: config.mode,
      difficulty: config.difficulty,
      timestamp: Date.now(),
      wpmHistory: wpmHistoryRef.current,
      errorMap,
    };
    setResult(res);
    saveResult(res, userId);
  }, [config, userId]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!activeRef.current) return;
    if (phaseRef.current === 'finished') return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    const key = e.key;

    if (key === 'Tab') {
      e.preventDefault();
      initTest();
      return;
    }
    if (key === 'Escape') {
      initTest();
      return;
    }

    if (key === 'Backspace') {
      e.preventDefault();
      if (config.noBackspace) return;
      const prev = cursorRef.current - 1;
      if (prev < 0) return;

      // Read current state before we clear it
      const prevState = charsRef.current[prev]?.state;
      if (prevState === 'correct') correctCharsRef.current = Math.max(0, correctCharsRef.current - 1);
      if (prevState === 'error') {
        incorrectCharsRef.current = Math.max(0, incorrectCharsRef.current - 1);
        const ch = charsRef.current[prev].char;
        if (errorMapRef.current[ch]) errorMapRef.current[ch] = Math.max(0, errorMapRef.current[ch] - 1);
      }
      if (prevState !== 'pending') totalCharsRef.current = Math.max(0, totalCharsRef.current - 1);

      setChars(prevChars => {
        const updated = [...prevChars];
        updated[prev] = { ...updated[prev], state: 'pending' };
        charsRef.current = updated;
        return updated;
      });
      setCursor(prev);
      cursorRef.current = prev;
      return;
    }

    if (key.length !== 1) return;

    const currentCursor = cursorRef.current;
    const currentText = charsRef.current;
    if (currentCursor >= currentText.length) return;

    // Start timer on first keypress
    if (phaseRef.current === 'idle') {
      startTimeRef.current = Date.now();
      lastKeyTimeRef.current = Date.now();
      setPhase('typing');
      phaseRef.current = 'typing';

      timerRef.current = setInterval(() => {
        const elapsed = Math.round((Date.now() - startTimeRef.current) / 1000);
        setTimeElapsed(elapsed);
        if (config.mode === 'time') {
          setTimeLeft(t => {
            const next = t - 1;
            if (next <= 0) {
              const actualElapsed = (Date.now() - startTimeRef.current) / 1000;
              finishTest(actualElapsed);
              return 0;
            }
            return next;
          });
        }
      }, 1000);

      wpmTimerRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        if (elapsed < 0.5) return;
        const wpm = calculateWpm(correctCharsRef.current, elapsed);
        const acc = calculateAccuracy(correctCharsRef.current, totalCharsRef.current);
        setLiveWpm(wpm);
        setLiveAcc(acc);
        const point = { time: Math.round(elapsed), wpm };
        wpmHistoryRef.current = [...wpmHistoryRef.current, point];
        setWpmHistory(h => [...h, point]);
      }, 1000);
    }

    // Track key timing for heatmap
    const now = Date.now();
    if (lastKeyTimeRef.current > 0) {
      const delay = now - lastKeyTimeRef.current;
      const k = key.toLowerCase();
      if (!keyTimingsRef.current[k]) {
        keyTimingsRef.current[k] = { delays: [], errors: 0, count: 0 };
      }
      if (delay < 2000) keyTimingsRef.current[k].delays.push(delay);
      keyTimingsRef.current[k].count++;
    }
    lastKeyTimeRef.current = now;

    const expected = currentText[currentCursor].char;
    const isCorrect = key === expected;

    if (!isCorrect) {
      const k = expected.toLowerCase();
      if (!keyTimingsRef.current[k]) keyTimingsRef.current[k] = { delays: [], errors: 0, count: 0 };
      keyTimingsRef.current[k].errors++;
    }

    totalCharsRef.current++;
    if (isCorrect) {
      correctCharsRef.current++;
    } else {
      incorrectCharsRef.current++;
      errorMapRef.current[expected] = (errorMapRef.current[expected] || 0) + 1;
    }

    const newCursor = currentCursor + 1;

    setChars(prevChars => {
      const updated = [...prevChars];
      updated[currentCursor] = { char: expected, state: isCorrect ? 'correct' : 'error' };
      charsRef.current = updated;
      return updated;
    });
    setCursor(newCursor);
    cursorRef.current = newCursor;

    // Check word-mode completion
    if (config.mode !== 'time' && newCursor >= currentText.length) {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      finishTest(elapsed);
    }
  }, [config, initTest, finishTest]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (wpmTimerRef.current) clearInterval(wpmTimerRef.current);
    };
  }, []);

  return {
    text,
    author,
    chars,
    cursor,
    phase,
    timeLeft,
    timeElapsed,
    result,
    liveWpm,
    liveAcc,
    wpmHistory,
    restart: initTest,
    keyTimings: keyTimingsRef.current,
  };
}
