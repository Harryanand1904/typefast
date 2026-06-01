import { useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { CharState } from '../types';

interface Props {
  chars: CharState[];
  cursor: number;
  phase: 'idle' | 'typing' | 'finished';
  author?: string;
  focused: boolean;
  onFocus: () => void;
}

export default function TypingArea({ chars, cursor, phase, author, focused, onFocus }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);

  // Scroll cursor into view
  useEffect(() => {
    if (cursorRef.current && containerRef.current) {
      const container = containerRef.current;
      const cursorEl = cursorRef.current;
      const containerTop = container.getBoundingClientRect().top;
      const cursorTop = cursorEl.getBoundingClientRect().top;
      const offset = cursorTop - containerTop;

      // If cursor goes below the visible area threshold, scroll
      if (offset > container.clientHeight * 0.6) {
        container.scrollTop += cursorEl.clientHeight * 2;
      }
    }
  }, [cursor]);

  const renderedChars = useMemo(() => {
    return chars.map((c, i) => {
      const isCursor = i === cursor;
      const cls = c.state === 'pending' ? 'char-pending' :
                  c.state === 'correct' ? 'char-correct' :
                  c.state === 'error' ? 'char-error' : 'char-extra';

      if (c.char === ' ') {
        return (
          <span key={i} className={`relative ${cls}`} style={{ display: 'inline-block', minWidth: '0.5em' }}>
            {isCursor && (
              <span
                ref={cursorRef}
                className="caret-blink"
                style={{
                  position: 'absolute',
                  left: 0,
                  top: '2px',
                  bottom: '2px',
                  width: '2px',
                  background: 'var(--accent)',
                  borderRadius: '1px',
                  zIndex: 10,
                }}
              />
            )}
            {' '}
          </span>
        );
      }

      return (
        <span key={i} className={`relative ${cls}`} style={{ display: 'inline' }}>
          {isCursor && (
            <span
              ref={cursorRef}
              className="caret-blink"
              style={{
                position: 'absolute',
                left: '-1px',
                top: '2px',
                bottom: '2px',
                width: '2px',
                background: 'var(--accent)',
                borderRadius: '1px',
                zIndex: 10,
              }}
            />
          )}
          {c.char}
        </span>
      );
    });
  }, [chars, cursor]);

  return (
    <div
      className="relative w-full cursor-text select-none"
      onClick={onFocus}
    >
      {/* Click-to-focus overlay */}
      <AnimatePresence>
        {!focused && phase !== 'finished' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl backdrop-blur-sm"
            style={{ background: 'rgba(15,15,19,0.75)' }}
          >
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }} className="flex items-center gap-2">
              <span style={{ fontSize: '1.3rem' }}>⌨️</span>
              Click here or start typing
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Text container */}
      <div
        ref={containerRef}
        className="typing-font relative overflow-hidden"
        style={{
          fontSize: '1.375rem',
          lineHeight: '2.6rem',
          height: 'calc(2.6rem * 3)',
          letterSpacing: '0.02em',
          wordSpacing: '0.3em',
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
      >
        <div style={{ position: 'relative' }}>
          {renderedChars}
        </div>
      </div>

      {author && phase !== 'idle' && (
        <div
          className="mt-3 text-right text-sm"
          style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}
        >
          — {author}
        </div>
      )}
    </div>
  );
}
