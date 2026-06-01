import type { TestResult, SessionStats, KeyMetrics, User } from '../types';

export function calculateWpm(chars: number, seconds: number): number {
  if (seconds === 0) return 0;
  return Math.round((chars / 5) / (seconds / 60));
}

export function calculateAccuracy(correct: number, total: number): number {
  if (total === 0) return 100;
  return Math.round((correct / total) * 100 * 10) / 10;
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Scoped key builder — all data keyed by userId
const k = (name: string, uid = 'default') => `typefast_${uid}_${name}`;

// ─── Results ────────────────────────────────────────────────────────────────

export function saveResult(result: TestResult, userId = 'default'): void {
  const existing = loadResults(userId);
  const updated = [result, ...existing].slice(0, 100);
  localStorage.setItem(k('results', userId), JSON.stringify(updated));
  _updateStats(result, userId);
}

export function loadResults(userId = 'default'): TestResult[] {
  try {
    // migrate legacy key on first access for 'default' user
    if (userId === 'default' && !localStorage.getItem(k('results'))) {
      const legacy = localStorage.getItem('typefast_results');
      if (legacy) localStorage.setItem(k('results'), legacy);
    }
    return JSON.parse(localStorage.getItem(k('results', userId)) || '[]');
  } catch { return []; }
}

// ─── Stats ───────────────────────────────────────────────────────────────────

function _updateStats(result: TestResult, userId: string): void {
  const stats = loadStats(userId);
  const n = stats.testsCompleted;
  localStorage.setItem(k('stats', userId), JSON.stringify({
    testsCompleted: n + 1,
    averageWpm: Math.round(((stats.averageWpm * n) + result.wpm) / (n + 1)),
    bestWpm: Math.max(stats.bestWpm, result.wpm),
    averageAccuracy: Math.round(((stats.averageAccuracy * n) + result.accuracy) / (n + 1) * 10) / 10,
    totalTime: stats.totalTime + result.duration,
    streak: stats.streak + 1,
  } as SessionStats));
}

export function loadStats(userId = 'default'): SessionStats {
  try {
    if (userId === 'default' && !localStorage.getItem(k('stats'))) {
      const legacy = localStorage.getItem('typefast_stats');
      if (legacy) localStorage.setItem(k('stats'), legacy);
    }
    return JSON.parse(localStorage.getItem(k('stats', userId)) || 'null') || {
      testsCompleted: 0, averageWpm: 0, bestWpm: 0, averageAccuracy: 0, totalTime: 0, streak: 0,
    };
  } catch {
    return { testsCompleted: 0, averageWpm: 0, bestWpm: 0, averageAccuracy: 0, totalTime: 0, streak: 0 };
  }
}

// ─── Key Metrics ─────────────────────────────────────────────────────────────

export function saveKeyMetrics(
  metrics: Record<string, { delays: number[]; errors: number; count: number }>,
  userId = 'default',
): void {
  localStorage.setItem(k('key_metrics', userId), JSON.stringify(metrics));
}

export function loadKeyMetrics(userId = 'default'): KeyMetrics[] {
  try {
    if (userId === 'default' && !localStorage.getItem(k('key_metrics'))) {
      const legacy = localStorage.getItem('typefast_key_metrics');
      if (legacy) localStorage.setItem(k('key_metrics'), legacy);
    }
    const raw = JSON.parse(localStorage.getItem(k('key_metrics', userId)) || '{}') as Record<string, { delays: number[]; errors: number; count: number }>;
    return Object.entries(raw).map(([key, data]) => ({
      key,
      avgDelay: data.delays.length > 0 ? Math.round(data.delays.reduce((a, b) => a + b, 0) / data.delays.length) : 0,
      errorRate: data.count > 0 ? Math.round((data.errors / data.count) * 100) : 0,
      pressCount: data.count,
    }));
  } catch { return []; }
}

// ─── User management ─────────────────────────────────────────────────────────

const USERS_KEY = 'typefast_users';
const CURRENT_USER_KEY = 'typefast_current_user';

export function loadUsers(): User[] {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); }
  catch { return []; }
}

export function saveUser(user: User): void {
  const users = loadUsers();
  const idx = users.findIndex(u => u.id === user.id);
  if (idx >= 0) users[idx] = user; else users.push(user);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function deleteUser(userId: string): void {
  const users = loadUsers().filter(u => u.id !== userId);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  // scrub user-scoped data
  ['results', 'stats', 'key_metrics'].forEach(name =>
    localStorage.removeItem(k(name, userId))
  );
  if (getCurrentUserId() === userId) localStorage.removeItem(CURRENT_USER_KEY);
}

export function getCurrentUserId(): string | null {
  return localStorage.getItem(CURRENT_USER_KEY);
}

export function setCurrentUserId(id: string): void {
  localStorage.setItem(CURRENT_USER_KEY, id);
}

// ─── Theme ───────────────────────────────────────────────────────────────────

export function loadTheme(): 'dark' | 'light' {
  return (localStorage.getItem('typefast_theme') as 'dark' | 'light') || 'dark';
}

export function saveTheme(theme: 'dark' | 'light'): void {
  localStorage.setItem('typefast_theme', theme);
}

// ─── Formatters / helpers ────────────────────────────────────────────────────

export function formatTime(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem === 0 ? `${m}m` : `${m}m ${rem}s`;
}

export function getSpeedLabel(wpm: number): { label: string; color: string } {
  if (wpm < 30) return { label: 'Beginner', color: '#ca4754' };
  if (wpm < 50) return { label: 'Slow', color: '#e88c44' };
  if (wpm < 70) return { label: 'Average', color: '#e2b714' };
  if (wpm < 100) return { label: 'Good', color: '#76b041' };
  if (wpm < 140) return { label: 'Fast', color: '#4ba8a0' };
  return { label: 'Expert', color: '#7c66d5' };
}
