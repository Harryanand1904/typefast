import React from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';
import type { TestResult } from '../types';
import { getSpeedLabel, formatTime } from '../utils';
import { RotateCcw, TrendingUp, Target, Zap, Clock, CheckCircle } from 'lucide-react';

interface Props {
  result: TestResult;
  onRestart: () => void;
}

function Stat({ icon, label, value, accent = false }: {
  icon: React.ReactNode; label: string; value: string | number; accent?: boolean;
}) {
  return (
    <div
      className="flex flex-col gap-1 p-4 rounded-xl"
      style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-center gap-2 mb-1">
        <span style={{ color: accent ? 'var(--accent)' : 'var(--text-secondary)' }}>{icon}</span>
        <span className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>{label}</span>
      </div>
      <span
        className="font-mono text-3xl font-semibold"
        style={{ color: accent ? 'var(--accent)' : 'var(--text-primary)' }}
      >
        {value}
      </span>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div
        className="px-3 py-2 rounded-lg text-sm"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          color: 'var(--text-primary)',
        }}
      >
        <div style={{ color: 'var(--text-secondary)' }}>{label}s</div>
        <div style={{ color: 'var(--accent)' }}>{payload[0].value} wpm</div>
      </div>
    );
  }
  return null;
};

export default function ResultCard({ result, onRestart }: Props) {
  const speedLabel = getSpeedLabel(result.wpm);
  const consistency = result.wpmHistory.length > 1
    ? Math.max(0, 100 - Math.round(
        (Math.max(...result.wpmHistory.map(h => h.wpm)) - Math.min(...result.wpmHistory.map(h => h.wpm))) / 2
      ))
    : 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="w-full space-y-6"
    >
      {/* Header */}
      <div className="text-center space-y-1">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.1, type: 'spring', stiffness: 300 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium mb-2"
          style={{
            background: speedLabel.color + '22',
            border: `1px solid ${speedLabel.color}44`,
            color: speedLabel.color,
          }}
        >
          <Zap size={14} />
          {speedLabel.label} Typist
        </motion.div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <Stat icon={<Zap size={16} />} label="wpm" value={result.wpm} accent />
        <Stat icon={<TrendingUp size={16} />} label="raw" value={result.rawWpm} />
        <Stat icon={<Target size={16} />} label="accuracy" value={`${result.accuracy}%`} />
        <Stat icon={<CheckCircle size={16} />} label="correct" value={result.correctChars} />
        <Stat icon={<Clock size={16} />} label="time" value={formatTime(Math.round(result.duration))} />
        <Stat icon={<TrendingUp size={16} />} label="consistency" value={`${consistency}%`} />
      </div>

      {/* WPM Chart */}
      {result.wpmHistory.length > 2 && (
        <div
          className="p-4 rounded-xl"
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
        >
          <div className="text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--text-secondary)' }}>
            wpm over time
          </div>
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={result.wpmHistory} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="wpmGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#e2b714" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#e2b714" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2c2c3a" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fill: '#646479', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#646479', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="wpm"
                stroke="#e2b714"
                strokeWidth={2}
                fill="url(#wpmGrad)"
                dot={false}
                activeDot={{ r: 4, fill: '#e2b714', stroke: '#0f0f13', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Error analysis */}
      {Object.keys(result.errorMap).length > 0 && (
        <div
          className="p-4 rounded-xl"
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
        >
          <div className="text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--text-secondary)' }}>
            error characters
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(result.errorMap)
              .sort(([, a], [, b]) => b - a)
              .slice(0, 12)
              .map(([char, count]) => (
                <div
                  key={char}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-sm font-mono"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
                >
                  <span style={{ color: '#ca4754' }}>{char === ' ' ? '·' : char}</span>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>×{count}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Restart */}
      <div className="flex justify-center pt-2">
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onRestart}
          className="flex items-center gap-2 px-6 py-3 rounded-xl font-medium text-sm transition-colors"
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={16} style={{ color: 'var(--accent)' }} />
          Next Test
          <span
            className="text-xs px-2 py-0.5 rounded"
            style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)' }}
          >
            Tab
          </span>
        </motion.button>
      </div>
    </motion.div>
  );
}
