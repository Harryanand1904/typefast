import { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, Play, RotateCcw, ChevronRight } from 'lucide-react';
import type { Lesson } from '../types';
import { lessons, generateLessonText, KEY_FINGER_MAP, FINGER_COLORS, FINGER_LABELS } from '../data/lessons';
import { calculateWpm, calculateAccuracy } from '../utils';

// ─── Keyboard diagram ─────────────────────────────────────────────────────────

const KB_ROWS = [
  ['q','w','e','r','t','y','u','i','o','p'],
  ['a','s','d','f','g','h','j','k','l',';'],
  ['z','x','c','v','b','n','m',',','.','/'],
];

function KeyboardDiagram({ activeKeys }: { activeKeys: Set<string> }) {
  return (
    <div className="space-y-1.5">
      {KB_ROWS.map((row, ri) => (
        <div
          key={ri}
          className="flex gap-1.5"
          style={{ marginLeft: ri === 1 ? 14 : ri === 2 ? 28 : 0 }}
        >
          {row.map(key => {
            const isActive = activeKeys.has(key);
            const finger = KEY_FINGER_MAP[key];
            const color = isActive && finger ? FINGER_COLORS[finger] : undefined;
            return (
              <div
                key={key}
                className="flex flex-col items-center justify-center rounded-lg font-mono text-xs font-semibold transition-all duration-200"
                style={{
                  width: 40, height: 40,
                  background: isActive ? (color ? color + '33' : 'var(--bg-hover)') : 'var(--bg-card)',
                  border: `1.5px solid ${isActive ? (color || 'var(--accent)') : 'var(--border)'}`,
                  color: isActive ? (color || 'var(--accent)') : 'var(--text-secondary)',
                  boxShadow: isActive ? `0 0 8px ${color || 'var(--accent)'}44` : 'none',
                  transform: isActive ? 'translateY(-1px)' : 'none',
                }}
              >
                {key.toUpperCase()}
              </div>
            );
          })}
        </div>
      ))}
      {/* Spacebar */}
      <div className="flex justify-center mt-1">
        <div
          className="rounded-lg text-xs font-mono"
          style={{
            width: 220, height: 28,
            background: 'var(--bg-card)',
            border: '1.5px solid var(--border)',
            color: 'var(--text-secondary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          SPACE — both thumbs
        </div>
      </div>
    </div>
  );
}

// ─── Finger legend ───────────────────────────────────────────────────────────

function FingerLegend({ activeKeys }: { activeKeys: Set<string> }) {
  const usedFingers = useMemo(() => {
    const set = new Set<string>();
    activeKeys.forEach(k => { if (KEY_FINGER_MAP[k]) set.add(KEY_FINGER_MAP[k]); });
    return set;
  }, [activeKeys]);

  return (
    <div className="flex flex-wrap gap-2">
      {Object.entries(FINGER_LABELS).map(([finger, label]) => (
        <div
          key={finger}
          className="flex items-center gap-1.5 px-2 py-1 rounded-full text-xs transition-opacity"
          style={{
            background: FINGER_COLORS[finger] + '22',
            border: `1px solid ${FINGER_COLORS[finger]}44`,
            color: usedFingers.has(finger) ? FINGER_COLORS[finger] : 'var(--text-secondary)',
            opacity: usedFingers.has(finger) ? 1 : 0.35,
          }}
        >
          <div className="w-2 h-2 rounded-full" style={{ background: FINGER_COLORS[finger] }} />
          {label}
        </div>
      ))}
    </div>
  );
}

// ─── Inline lesson typing test ────────────────────────────────────────────────

type CharState = { char: string; state: 'pending' | 'correct' | 'error' };
type TestPhase = 'idle' | 'typing' | 'done';

function LessonTest({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  const text = useMemo(() => generateLessonText(lesson.keys, 20), [lesson.id]);
  const [chars, setChars] = useState<CharState[]>(() => text.split('').map(c => ({ char: c, state: 'pending' })));
  const [cursor, setCursor] = useState(0);
  const [phase, setPhase] = useState<TestPhase>('idle');
  const [wpm, setWpm] = useState(0);
  const [acc, setAcc] = useState(100);

  const startRef = useRef(0);
  const correctRef = useRef(0);
  const totalRef = useRef(0);
  const cursorRef = useRef(0);
  const charsRef = useRef(chars);
  const phaseRef = useRef<TestPhase>('idle');
  const doneRef = useRef(false);

  // reset when lesson changes
  useEffect(() => {
    const t = text.split('').map(c => ({ char: c, state: 'pending' as const }));
    setChars(t);
    charsRef.current = t;
    setCursor(0);
    cursorRef.current = 0;
    setPhase('idle');
    phaseRef.current = 'idle';
    setWpm(0);
    setAcc(100);
    correctRef.current = 0;
    totalRef.current = 0;
    doneRef.current = false;
  }, [lesson.id, text]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (phaseRef.current === 'done') return;

      const key = e.key;
      if (key === 'Escape') {
        // reset
        const t = text.split('').map(c => ({ char: c, state: 'pending' as const }));
        setChars(t); charsRef.current = t;
        setCursor(0); cursorRef.current = 0;
        setPhase('idle'); phaseRef.current = 'idle';
        setWpm(0); setAcc(100);
        correctRef.current = 0; totalRef.current = 0;
        doneRef.current = false;
        return;
      }
      if (key === 'Backspace') {
        const prev = cursorRef.current - 1;
        if (prev < 0) return;
        e.stopPropagation();
        const updated = [...charsRef.current];
        if (updated[prev].state === 'correct') correctRef.current = Math.max(0, correctRef.current - 1);
        if (updated[prev].state !== 'pending') totalRef.current = Math.max(0, totalRef.current - 1);
        updated[prev] = { ...updated[prev], state: 'pending' };
        setChars(updated); charsRef.current = updated;
        setCursor(prev); cursorRef.current = prev;
        return;
      }
      if (key.length !== 1) return;

      const cur = cursorRef.current;
      if (cur >= charsRef.current.length) return;
      e.stopPropagation(); // prevent main test from also receiving

      if (phaseRef.current === 'idle') {
        startRef.current = Date.now();
        setPhase('typing'); phaseRef.current = 'typing';
      }

      const expected = charsRef.current[cur].char;
      const ok = key === expected;
      totalRef.current++;
      if (ok) correctRef.current++;

      const updated = [...charsRef.current];
      updated[cur] = { char: expected, state: ok ? 'correct' : 'error' };
      charsRef.current = updated;
      setChars(updated);

      const newCur = cur + 1;
      setCursor(newCur); cursorRef.current = newCur;

      if (newCur >= charsRef.current.length && !doneRef.current) {
        doneRef.current = true;
        const elapsed = (Date.now() - startRef.current) / 1000;
        const finalWpm = calculateWpm(correctRef.current, elapsed);
        const finalAcc = calculateAccuracy(correctRef.current, totalRef.current);
        setWpm(finalWpm); setAcc(finalAcc);
        setPhase('done'); phaseRef.current = 'done';
      }
    };

    window.addEventListener('keydown', handler, { capture: true });
    return () => window.removeEventListener('keydown', handler, { capture: true });
  }, [text]);

  if (phase === 'done') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <div className="flex items-center gap-2" style={{ color: '#76b041' }}>
          <CheckCircle size={18} />
          <span className="font-semibold">Lesson complete!</span>
        </div>
        <div className="flex gap-4">
          <div className="text-center">
            <div className="font-mono text-3xl font-bold" style={{ color: 'var(--accent)' }}>{wpm}</div>
            <div className="text-xs uppercase tracking-wider mt-0.5" style={{ color: 'var(--text-secondary)' }}>wpm</div>
          </div>
          <div className="text-center">
            <div className="font-mono text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{acc}%</div>
            <div className="text-xs uppercase tracking-wider mt-0.5" style={{ color: 'var(--text-secondary)' }}>accuracy</div>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => {
              const t = text.split('').map(c => ({ char: c, state: 'pending' as const }));
              setChars(t); charsRef.current = t;
              setCursor(0); cursorRef.current = 0;
              setPhase('idle'); phaseRef.current = 'idle';
              setWpm(0); setAcc(100);
              correctRef.current = 0; totalRef.current = 0;
              doneRef.current = false;
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm"
            style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', color: 'var(--text-primary)', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            <RotateCcw size={13} /> Try Again
          </button>
          <button
            onClick={onNext}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium"
            style={{ background: 'var(--accent)', color: '#0f0f13', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            Next Lesson <ChevronRight size={13} />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        className="p-4 rounded-xl typing-font cursor-text select-none"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          fontSize: '1.1rem',
          lineHeight: '2.2rem',
          letterSpacing: '0.02em',
        }}
        onClick={e => e.currentTarget.focus()}
      >
        {chars.map((c, i) => {
          const isCursor = i === cursor;
          const cls = c.state === 'correct' ? 'char-correct' : c.state === 'error' ? 'char-error' : 'char-pending';
          return (
            <span key={i} className={`relative ${cls}`} style={{ display: 'inline' }}>
              {isCursor && (
                <span
                  className="caret-blink"
                  style={{
                    position: 'absolute', left: -1, top: 2, bottom: 2,
                    width: 2, background: 'var(--accent)', borderRadius: 1,
                  }}
                />
              )}
              {c.char}
            </span>
          );
        })}
      </div>
      {phase === 'idle' && (
        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          Start typing to begin ·{' '}
          <kbd className="px-1 py-0.5 rounded" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>Esc</kbd>
          {' '}to reset
        </div>
      )}
    </div>
  );
}

// ─── Main TutorialPanel ──────────────────────────────────────────────────────

export default function TutorialPanel() {
  const [selectedId, setSelectedId] = useState<string>(lessons[0].id);
  const [practicing, setPracticing] = useState(false);

  const lesson = lessons.find(l => l.id === selectedId) ?? lessons[0];
  const activeKeys = useMemo(() => new Set(lesson.keys), [lesson]);

  function handleNext() {
    const idx = lessons.findIndex(l => l.id === selectedId);
    if (idx < lessons.length - 1) {
      setSelectedId(lessons[idx + 1].id);
      setPracticing(true);
    } else {
      setPracticing(false);
    }
  }

  return (
    <div className="flex gap-6 min-h-0">
      {/* Lesson list */}
      <div
        className="shrink-0 rounded-xl overflow-hidden"
        style={{
          width: 180,
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          alignSelf: 'flex-start',
        }}
      >
        <div className="px-3 pt-3 pb-2 text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
          Lessons
        </div>
        {lessons.map(l => (
          <button
            key={l.id}
            onClick={() => { setSelectedId(l.id); setPracticing(false); }}
            className="w-full text-left px-3 py-2.5 flex items-center gap-2 text-sm transition-colors"
            style={{
              background: selectedId === l.id ? 'var(--bg-hover)' : 'transparent',
              borderLeft: `3px solid ${selectedId === l.id ? 'var(--accent)' : 'transparent'}`,
              borderTop: 'none', borderRight: 'none', borderBottom: 'none',
              color: selectedId === l.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            <span
              className="text-xs font-mono rounded shrink-0 flex items-center justify-center"
              style={{
                width: 20, height: 20,
                background: selectedId === l.id ? 'var(--accent)' : 'var(--bg-card)',
                color: selectedId === l.id ? '#0f0f13' : 'var(--text-secondary)',
              }}
            >
              {l.level}
            </span>
            <span className="truncate">{l.name}</span>
          </button>
        ))}
      </div>

      {/* Lesson detail */}
      <div className="flex-1 min-w-0 space-y-5">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className="text-xs font-mono px-2 py-0.5 rounded"
              style={{ background: 'var(--accent)22', color: 'var(--accent)', border: '1px solid var(--accent)44' }}
            >
              Level {lesson.level}
            </span>
            <h3 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
              {lesson.name}
            </h3>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {lesson.description}
          </p>
        </div>

        {/* Keyboard diagram */}
        <div
          className="p-4 rounded-xl space-y-3"
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
        >
          <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
            Key Mapping
          </div>
          <KeyboardDiagram activeKeys={activeKeys} />
          <FingerLegend activeKeys={activeKeys} />
        </div>

        {/* Focus tip */}
        <div
          className="flex items-start gap-3 p-3 rounded-xl text-sm"
          style={{ background: 'var(--accent)11', border: '1px solid var(--accent)33' }}
        >
          <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>💡</span>
          <div>
            <div className="font-medium mb-0.5" style={{ color: 'var(--accent)' }}>Focus</div>
            <div style={{ color: 'var(--text-secondary)' }}>{lesson.focus}</div>
          </div>
        </div>

        {/* Practice */}
        {!practicing ? (
          <button
            onClick={() => setPracticing(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm"
            style={{ background: 'var(--accent)', color: '#0f0f13', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            <Play size={14} fill="currentColor" /> Start Practice
          </button>
        ) : (
          <div
            className="rounded-xl p-4 space-y-3"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
          >
            <div className="flex items-center justify-between">
              <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Practice</div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Goal: {lesson.goal}</div>
            </div>
            <LessonTest key={lesson.id} lesson={lesson} onNext={handleNext} />
          </div>
        )}
      </div>
    </div>
  );
}
