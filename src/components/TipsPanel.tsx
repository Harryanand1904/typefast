import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { tips } from '../data/wordLists';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function TipsPanel() {
  const [index, setIndex] = useState(0);
  const tip = tips[index];

  return (
    <div
      className="rounded-xl p-4"
      style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
          pro tip {index + 1}/{tips.length}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIndex(i => (i - 1 + tips.length) % tips.length)}
            className="p-1 rounded transition-colors hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)', border: 'none', background: 'none', cursor: 'pointer' }}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => setIndex(i => (i + 1) % tips.length)}
            className="p-1 rounded transition-colors hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)', border: 'none', background: 'none', cursor: 'pointer' }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
        >
          <div className="flex items-start gap-3">
            <span style={{ fontSize: '1.5rem' }}>{tip.icon}</span>
            <div>
              <div className="font-medium text-sm mb-1" style={{ color: 'var(--text-primary)' }}>
                {tip.title}
              </div>
              <div className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {tip.description}
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Dot indicators */}
      <div className="flex items-center justify-center gap-1.5 mt-4">
        {tips.map((_, i) => (
          <button
            key={i}
            onClick={() => setIndex(i)}
            className="rounded-full transition-all duration-200"
            style={{
              width: i === index ? 16 : 6,
              height: 6,
              background: i === index ? 'var(--accent)' : 'var(--border)',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
            }}
          />
        ))}
      </div>
    </div>
  );
}
