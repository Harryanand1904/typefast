import { motion } from 'framer-motion';
import type { TestConfig } from '../types';
import { formatTime } from '../utils';

interface Props {
  wpm: number;
  accuracy: number;
  timeLeft: number;
  timeElapsed: number;
  config: TestConfig;
  phase: 'idle' | 'typing' | 'finished';
  cursor: number;
  totalChars: number;
}

function StatBox({ label, value, unit, highlight = false }: {
  label: string; value: string | number; unit?: string; highlight?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-0.5 min-w-[64px]">
      <span
        className="font-mono text-3xl font-semibold tabular-nums"
        style={{ color: highlight ? 'var(--accent)' : 'var(--text-primary)' }}
      >
        {value}
        {unit && <span className="text-sm ml-0.5 font-normal" style={{ color: 'var(--text-secondary)' }}>{unit}</span>}
      </span>
      <span className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>{label}</span>
    </div>
  );
}

export default function LiveStats({ wpm, accuracy, timeLeft, timeElapsed, config, phase, cursor, totalChars }: Props) {
  const progress = config.mode === 'time'
    ? ((config.duration - timeLeft) / config.duration) * 100
    : (cursor / totalChars) * 100;

  const showTime = config.mode === 'time';

  return (
    <div className="w-full">
      {/* Stats row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-8">
          <motion.div
            key={wpm}
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.15 }}
          >
            <StatBox label="wpm" value={phase === 'idle' ? '—' : wpm} highlight={phase === 'typing'} />
          </motion.div>
          <div className="w-px h-8" style={{ background: 'var(--border)' }} />
          <StatBox label="accuracy" value={phase === 'idle' ? '—' : accuracy} unit="%" />
        </div>

        {showTime && (
          <motion.div
            key={timeLeft}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.2 }}
          >
            <StatBox
              label="time"
              value={timeLeft}
              unit="s"
              highlight={timeLeft <= 10 && phase === 'typing'}
            />
          </motion.div>
        )}
        {!showTime && config.mode !== 'time' && (
          <StatBox label="elapsed" value={formatTime(timeElapsed)} />
        )}
      </div>

      {/* Progress bar */}
      <div
        className="w-full h-[3px] rounded-full overflow-hidden"
        style={{ background: 'var(--bg-hover)' }}
      >
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'var(--accent)' }}
          animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}
