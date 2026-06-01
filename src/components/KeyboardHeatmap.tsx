import { useMemo } from 'react';
import type { KeyMetrics } from '../types';

const ROWS = [
  ['q','w','e','r','t','y','u','i','o','p'],
  ['a','s','d','f','g','h','j','k','l',';'],
  ['z','x','c','v','b','n','m',',','.','?'],
];

interface Props {
  metrics: KeyMetrics[];
}

export default function KeyboardHeatmap({ metrics }: Props) {
  const metricMap = useMemo(() => {
    const map: Record<string, KeyMetrics> = {};
    metrics.forEach(m => { map[m.key.toLowerCase()] = m; });
    return map;
  }, [metrics]);

  const maxErrors = useMemo(() => {
    return Math.max(1, ...metrics.map(m => m.errorRate));
  }, [metrics]);

  function getKeyColor(key: string): string {
    const m = metricMap[key];
    if (!m || m.pressCount === 0) return 'var(--bg-card)';
    const intensity = m.errorRate / maxErrors;
    if (intensity > 0.7) return '#ca475488';
    if (intensity > 0.4) return '#e88c4466';
    if (intensity > 0.2) return '#e2b71444';
    return '#76b04133';
  }

  function getTextColor(key: string): string {
    const m = metricMap[key];
    if (!m || m.pressCount === 0) return 'var(--text-secondary)';
    const intensity = m.errorRate / maxErrors;
    if (intensity > 0.7) return '#ca4754';
    if (intensity > 0.4) return '#e88c44';
    if (intensity > 0.2) return '#e2b714';
    return '#76b041';
  }

  if (metrics.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-32 text-center">
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Complete a test to see your keyboard heatmap
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {ROWS.map((row, ri) => (
        <div key={ri} className="flex gap-1.5" style={{ marginLeft: ri === 1 ? 12 : ri === 2 ? 24 : 0 }}>
          {row.map(key => {
            const m = metricMap[key];
            return (
              <div
                key={key}
                className="relative flex items-center justify-center rounded-lg text-xs font-mono font-medium transition-colors duration-300"
                style={{
                  width: 38,
                  height: 38,
                  background: getKeyColor(key),
                  color: getTextColor(key),
                  border: '1px solid var(--border)',
                  cursor: m ? 'pointer' : 'default',
                }}
                title={m ? `${key}: ${m.pressCount} presses, ${m.errorRate}% error rate, ${m.avgDelay}ms avg` : key}
              >
                {key}
                {m && m.pressCount > 0 && (
                  <div
                    className="absolute -top-1 -right-1 text-[8px] rounded-full w-3.5 h-3.5 flex items-center justify-center font-bold"
                    style={{ background: 'var(--bg-primary)', color: getTextColor(key) }}
                  >
                    {m.errorRate > 0 ? '!' : '✓'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
      {/* Legend */}
      <div className="flex items-center gap-4 mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded" style={{ background: '#76b04133', border: '1px solid var(--border)' }} />
          Good
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded" style={{ background: '#e2b71444', border: '1px solid var(--border)' }} />
          Some errors
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded" style={{ background: '#ca475488', border: '1px solid var(--border)' }} />
          Problem key
        </div>
      </div>
    </div>
  );
}
