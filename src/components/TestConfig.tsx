import React from 'react';
import { motion } from 'framer-motion';
import type { TestConfig, TestMode, Difficulty } from '../types';

interface Props {
  config: TestConfig;
  onChange: (config: TestConfig) => void;
  disabled?: boolean;
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="relative px-3 py-1 text-sm rounded-md transition-colors duration-150 cursor-pointer"
      style={{
        color: active ? 'var(--accent)' : 'var(--text-secondary)',
        background: 'transparent',
        border: 'none',
        fontFamily: 'inherit',
      }}
    >
      {active && (
        <motion.div
          layoutId="pill-bg"
          className="absolute inset-0 rounded-md"
          style={{ background: 'var(--bg-hover)' }}
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
        />
      )}
      <span className="relative z-10">{children}</span>
    </button>
  );
}

function Divider() {
  return <div className="w-px h-4 mx-1" style={{ background: 'var(--border)' }} />;
}

export default function TestConfigBar({ config, onChange, disabled }: Props) {
  const set = (patch: Partial<TestConfig>) => {
    if (!disabled) onChange({ ...config, ...patch });
  };

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-1 px-4 py-2 rounded-xl text-sm"
      style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border)',
        opacity: disabled ? 0.5 : 1,
        pointerEvents: disabled ? 'none' : 'auto',
      }}
    >
      {/* Mode */}
      <div className="flex items-center gap-0.5">
        <Pill active={config.punctuation} onClick={() => set({ punctuation: !config.punctuation })}>
          @ punctuation
        </Pill>
        <Pill active={config.numbers} onClick={() => set({ numbers: !config.numbers })}>
          # numbers
        </Pill>
        <Pill active={config.noBackspace} onClick={() => set({ noBackspace: !config.noBackspace })}>
          ⌫ no backspace
        </Pill>
      </div>

      <Divider />

      {/* Mode select */}
      <div className="flex items-center gap-0.5">
        {(['time', 'words', 'quote'] as TestMode[]).map(m => (
          <Pill key={m} active={config.mode === m} onClick={() => set({ mode: m })}>
            {m}
          </Pill>
        ))}
      </div>

      <Divider />

      {/* Duration / word count */}
      {config.mode === 'time' && (
        <div className="flex items-center gap-0.5">
          {[15, 30, 60, 120].map(d => (
            <Pill key={d} active={config.duration === d} onClick={() => set({ duration: d })}>
              {d}
            </Pill>
          ))}
        </div>
      )}
      {config.mode === 'words' && (
        <div className="flex items-center gap-0.5">
          {[10, 25, 50, 100].map(n => (
            <Pill key={n} active={config.wordCount === n} onClick={() => set({ wordCount: n })}>
              {n}
            </Pill>
          ))}
        </div>
      )}
      {config.mode === 'quote' && (
        <span className="text-xs px-2" style={{ color: 'var(--text-secondary)' }}>random quote</span>
      )}

      <Divider />

      {/* Difficulty */}
      {config.mode !== 'quote' && (
        <div className="flex items-center gap-0.5">
          {(['easy', 'medium', 'hard', 'code'] as Difficulty[]).map(d => (
            <Pill key={d} active={config.difficulty === d} onClick={() => set({ difficulty: d })}>
              {d}
            </Pill>
          ))}
        </div>
      )}
    </div>
  );
}
