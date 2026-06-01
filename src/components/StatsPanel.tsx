import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid
} from 'recharts';
import type { SessionStats } from '../types';
import { loadResults, loadKeyMetrics, loadUsers, loadStats, formatTime } from '../utils';
import KeyboardHeatmap from './KeyboardHeatmap';
import { Trophy, TrendingUp, Clock, Flame, Target, BarChart2 } from 'lucide-react';

const MEDAL = ['🥇', '🥈', '🥉'];

function Leaderboard({ currentUserId }: { currentUserId: string }) {
  const users = loadUsers();
  const ranked = users
    .map(u => ({ user: u, best: loadStats(u.id).bestWpm }))
    .sort((a, b) => b.best - a.best);

  if (ranked.length === 0) return null;

  return (
    <div className="p-4 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
      <div className="text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--text-secondary)' }}>
        leaderboard
      </div>
      <div className="space-y-1.5">
        {ranked.map(({ user, best }, i) => (
          <div
            key={user.id}
            className="flex items-center gap-3 px-3 py-2 rounded-lg"
            style={{
              background: user.id === currentUserId ? 'var(--bg-hover)' : 'transparent',
              border: user.id === currentUserId ? '1px solid var(--border)' : '1px solid transparent',
            }}
          >
            <span className="text-base w-5 text-center shrink-0">{MEDAL[i] ?? `${i + 1}`}</span>
            <div
              className="rounded-full flex items-center justify-center font-semibold shrink-0 text-xs"
              style={{ width: 26, height: 26, background: user.color, color: '#0f0f13' }}
            >
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <span className="flex-1 text-sm truncate" style={{ color: 'var(--text-primary)' }}>{user.name}</span>
            <span className="font-mono font-semibold text-sm" style={{ color: best > 0 ? 'var(--accent)' : 'var(--text-secondary)' }}>
              {best > 0 ? `${best} wpm` : '—'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface Props {
  stats: SessionStats;
  userId: string;
}

function StatCard({ icon, label, value, color }: {
  icon: React.ReactNode; label: string; value: string | number; color?: string;
}) {
  return (
    <div
      className="flex items-center gap-4 p-4 rounded-xl"
      style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: (color || 'var(--accent)') + '22' }}
      >
        <span style={{ color: color || 'var(--accent)' }}>{icon}</span>
      </div>
      <div>
        <div className="text-xs uppercase tracking-widest mb-0.5" style={{ color: 'var(--text-secondary)' }}>{label}</div>
        <div className="font-mono text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>{value}</div>
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
        <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>test #{label}</div>
        <div style={{ color: 'var(--accent)' }}>{payload[0].value} wpm</div>
        {payload[1] && <div style={{ color: '#76b041' }}>{payload[1].value}% acc</div>}
      </div>
    );
  }
  return null;
};

export default function StatsPanel({ stats, userId }: Props) {
  const results = loadResults(userId);
  const keyMetrics = loadKeyMetrics(userId);
  const recent = results.slice(0, 20).reverse();

  const chartData = recent.map((r, i) => ({
    test: i + 1,
    wpm: r.wpm,
    accuracy: r.accuracy,
  }));

  return (
    <div className="space-y-6">
      {/* Leaderboard */}
      <Leaderboard currentUserId={userId} />

      {/* Overview cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <StatCard icon={<Trophy size={18} />} label="best wpm" value={stats.bestWpm || '—'} />
        <StatCard icon={<TrendingUp size={18} />} label="avg wpm" value={stats.averageWpm || '—'} color="#4ba8a0" />
        <StatCard icon={<Target size={18} />} label="avg accuracy" value={stats.averageAccuracy ? `${stats.averageAccuracy}%` : '—'} color="#76b041" />
        <StatCard icon={<BarChart2 size={18} />} label="tests done" value={stats.testsCompleted || '—'} color="#7c66d5" />
        <StatCard icon={<Clock size={18} />} label="total time" value={stats.totalTime ? formatTime(stats.totalTime) : '—'} color="#e88c44" />
        <StatCard icon={<Flame size={18} />} label="streak" value={stats.streak || '—'} color="#ca4754" />
      </div>

      {/* Progress chart */}
      {chartData.length > 1 && (
        <div className="p-4 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
          <div className="text-xs uppercase tracking-widest mb-4" style={{ color: 'var(--text-secondary)' }}>
            recent performance
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2c2c3a" vertical={false} />
              <XAxis dataKey="test" tick={{ fill: '#646479', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#646479', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="wpm" fill="#e2b714" radius={[3, 3, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Keyboard heatmap */}
      <div className="p-4 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
        <div className="text-xs uppercase tracking-widest mb-4" style={{ color: 'var(--text-secondary)' }}>
          keyboard heatmap
        </div>
        <KeyboardHeatmap metrics={keyMetrics} />
      </div>

      {/* Recent results */}
      {results.length > 0 && (
        <div className="p-4 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
          <div className="text-xs uppercase tracking-widest mb-4" style={{ color: 'var(--text-secondary)' }}>
            recent tests
          </div>
          <div className="space-y-2">
            {results.slice(0, 8).map((r, i) => (
              <div
                key={r.id}
                className="flex items-center justify-between py-2 px-3 rounded-lg text-sm"
                style={{ background: 'var(--bg-card)' }}
              >
                <div className="flex items-center gap-3">
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', minWidth: 20 }}>#{i + 1}</span>
                  <span className="font-mono font-semibold" style={{ color: 'var(--accent)' }}>{r.wpm}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>wpm</span>
                </div>
                <div className="flex items-center gap-4">
                  <span style={{ color: r.accuracy >= 95 ? '#76b041' : r.accuracy >= 85 ? '#e2b714' : '#ca4754' }}>
                    {r.accuracy}%
                  </span>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                    {r.mode} · {r.difficulty}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {results.length === 0 && (
        <div className="text-center py-12" style={{ color: 'var(--text-secondary)' }}>
          <div className="text-4xl mb-3">📊</div>
          <div>No tests completed yet.</div>
          <div className="text-sm mt-1">Start typing to see your stats here.</div>
        </div>
      )}
    </div>
  );
}
