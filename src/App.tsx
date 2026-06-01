import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import type { TestConfig, User } from './types';
import { useTypingTest } from './hooks/useTypingTest';
import {
  loadStats, saveKeyMetrics, loadTheme, saveTheme,
  loadUsers, saveUser, getCurrentUserId, setCurrentUserId, generateId,
} from './utils';
import type { SessionStats } from './types';

import TypingArea from './components/TypingArea';
import LiveStats from './components/LiveStats';
import TestConfigBar from './components/TestConfig';
import ResultCard from './components/ResultCard';
import StatsPanel from './components/StatsPanel';
import TipsPanel from './components/TipsPanel';
import TutorialPanel from './components/TutorialPanel';
import UserSwitcher from './components/UserSwitcher';

import { Keyboard, BarChart2, Lightbulb, GraduationCap, RotateCcw, Zap, Sun, Moon } from 'lucide-react';

const DEFAULT_CONFIG: TestConfig = {
  mode: 'time', duration: 30, wordCount: 25,
  difficulty: 'medium', punctuation: false, numbers: false, noBackspace: false,
};

type Tab = 'test' | 'tutorial' | 'stats' | 'tips';

// ─── helpers ──────────────────────────────────────────────────────────────────

function applyTheme(theme: 'dark' | 'light') {
  document.documentElement.setAttribute('data-theme', theme);
}

function ensureDefaultUser(): User {
  const users = loadUsers();
  if (users.length > 0) return users[0];
  const user: User = {
    id: generateId(), name: 'Guest',
    color: '#e2b714', createdAt: Date.now(),
  };
  saveUser(user);
  return user;
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  // Theme
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const t = loadTheme();
    applyTheme(t);
    return t;
  });

  // Current user
  const [currentUser, setCurrentUser] = useState<User>(() => {
    const savedId = getCurrentUserId();
    const users = loadUsers();
    const found = savedId ? users.find(u => u.id === savedId) : null;
    return found ?? ensureDefaultUser();
  });

  const userId = currentUser.id;

  // Test state
  const [config, setConfig] = useState<TestConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<Tab>('test');
  const [stats, setStats] = useState<SessionStats>(() => loadStats(userId));
  const [focused, setFocused] = useState(false);

  const isTestTab = activeTab === 'test';
  const {
    chars, cursor, phase, timeLeft, timeElapsed,
    result, liveWpm, liveAcc, author, restart, keyTimings,
  } = useTypingTest(config, isTestTab, userId);

  // Sync current user to localStorage whenever it changes
  useEffect(() => {
    if (currentUser.id) setCurrentUserId(currentUser.id);
  }, [currentUser.id]);

  // Reload stats whenever user or tab changes
  useEffect(() => {
    setStats(loadStats(userId));
  }, [userId, activeTab]);

  // After test finishes: save metrics, reload stats
  useEffect(() => {
    if (phase === 'finished') {
      setStats(loadStats(userId));
      if (keyTimings && Object.keys(keyTimings).length > 0) {
        saveKeyMetrics(keyTimings, userId);
      }
    }
    if (phase === 'typing') setFocused(true);
  }, [phase, keyTimings, userId]);

  // Focus tracking
  useEffect(() => {
    const onBlur = () => setFocused(false);
    const onKeyDown = () => setFocused(true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, []);

  const handleConfigChange = useCallback((c: TestConfig) => setConfig(c), []);
  const handleRestart = useCallback(() => { restart(); setFocused(false); }, [restart]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyTheme(next);
    saveTheme(next);
  }

  function handleUserChange(user: User) {
    if (!user.id) return; // deleted last user — create guest
    const u = loadUsers().find(u2 => u2.id === user.id);
    if (u) { setCurrentUser(u); setStats(loadStats(u.id)); }
  }

  const navItems: { id: Tab; icon: React.ReactNode; label: string }[] = [
    { id: 'test',     icon: <Keyboard size={16} />,      label: 'Practice' },
    { id: 'tutorial', icon: <GraduationCap size={16} />, label: 'Tutorial' },
    { id: 'stats',    icon: <BarChart2 size={16} />,     label: 'Stats' },
    { id: 'tips',     icon: <Lightbulb size={16} />,     label: 'Tips' },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-primary)' }}>

      {/* ── Header ── */}
      <header
        className="sticky top-0 z-50 px-4 py-3 flex items-center gap-3"
        style={{ background: 'var(--bg-primary)', borderBottom: '1px solid var(--border)' }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 mr-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
               style={{ background: '#e2b71422', border: '1px solid #e2b71444' }}>
            <Zap size={14} style={{ color: 'var(--accent)' }} />
          </div>
          <span className="font-semibold text-base tracking-tight gradient-text">TypeFast</span>
        </div>

        {/* Nav */}
        <nav className="flex items-center gap-0.5 flex-1">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors duration-150"
              style={{
                background: activeTab === item.id ? 'var(--bg-secondary)' : 'transparent',
                color: activeTab === item.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                border: 'none', cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              {item.icon}
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-1.5">
          {/* Restart hint */}
          {isTestTab && phase !== 'idle' && (
            <button
              onClick={handleRestart}
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs"
              style={{ color: 'var(--text-secondary)', border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'inherit' }}
            >
              <RotateCcw size={13} />
              <span className="hidden sm:inline">Tab</span>
            </button>
          )}

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            style={{
              background: 'var(--bg-secondary)', border: '1px solid var(--border)',
              cursor: 'pointer', color: 'var(--text-secondary)',
            }}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          {/* User switcher */}
          <UserSwitcher currentUser={currentUser} onUserChange={handleUserChange} />
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-8 md:py-10">

        {/* Practice tab */}
        {activeTab === 'test' && (
          <motion.div key="test" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="space-y-8">
            <TestConfigBar config={config} onChange={handleConfigChange} disabled={phase === 'typing'} />

            {phase !== 'finished' ? (
              <div className="space-y-6">
                <LiveStats
                  wpm={liveWpm} accuracy={liveAcc}
                  timeLeft={timeLeft} timeElapsed={timeElapsed}
                  config={config} phase={phase}
                  cursor={cursor} totalChars={chars.length}
                />
                <div
                  className="relative p-6 md:p-8 rounded-2xl"
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
                  onClick={() => setFocused(true)}
                >
                  <TypingArea chars={chars} cursor={cursor} phase={phase} author={author} focused={focused} onFocus={() => setFocused(true)} />
                </div>
                {phase === 'idle' && (
                  <div className="text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Start typing to begin ·{' '}
                    <kbd className="px-1.5 py-0.5 rounded text-xs" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>Tab</kbd>
                    {' '}restart ·{' '}
                    <kbd className="px-1.5 py-0.5 rounded text-xs" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>Esc</kbd>
                    {' '}reset
                  </div>
                )}
              </div>
            ) : (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                {result && <ResultCard result={result} onRestart={handleRestart} />}
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Tutorial tab */}
        {activeTab === 'tutorial' && (
          <motion.div key="tutorial" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <h2 className="text-xl font-semibold mb-6" style={{ color: 'var(--text-primary)' }}>Typing Tutorial</h2>
            <TutorialPanel />
          </motion.div>
        )}

        {/* Stats tab */}
        {activeTab === 'stats' && (
          <motion.div key="stats" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                {currentUser.name}'s Statistics
              </h2>
            </div>
            <StatsPanel stats={stats} userId={userId} />
          </motion.div>
        )}

        {/* Tips tab */}
        {activeTab === 'tips' && (
          <motion.div key="tips" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="space-y-4">
            <h2 className="text-xl font-semibold mb-6" style={{ color: 'var(--text-primary)' }}>Improve Your Typing</h2>
            <TipsPanel />

            <div className="p-5 rounded-xl space-y-4" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <div className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>proper finger placement</div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-medium mb-2" style={{ color: 'var(--accent)' }}>Left Hand</div>
                  <ul className="space-y-1" style={{ color: 'var(--text-secondary)' }}>
                    <li><span className="font-mono" style={{ color: 'var(--text-primary)' }}>A</span> — Pinky</li>
                    <li><span className="font-mono" style={{ color: 'var(--text-primary)' }}>S</span> — Ring</li>
                    <li><span className="font-mono" style={{ color: 'var(--text-primary)' }}>D</span> — Middle</li>
                    <li><span className="font-mono" style={{ color: 'var(--text-primary)' }}>F</span> — Index (home)</li>
                  </ul>
                </div>
                <div>
                  <div className="font-medium mb-2" style={{ color: 'var(--accent)' }}>Right Hand</div>
                  <ul className="space-y-1" style={{ color: 'var(--text-secondary)' }}>
                    <li><span className="font-mono" style={{ color: 'var(--text-primary)' }}>J</span> — Index (home)</li>
                    <li><span className="font-mono" style={{ color: 'var(--text-primary)' }}>K</span> — Middle</li>
                    <li><span className="font-mono" style={{ color: 'var(--text-primary)' }}>L</span> — Ring</li>
                    <li><span className="font-mono" style={{ color: 'var(--text-primary)' }}>;</span> — Pinky</li>
                  </ul>
                </div>
              </div>
              <div className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Both thumbs rest on the <span style={{ color: 'var(--text-primary)' }}>Spacebar</span>. The F and J keys have tactile bumps to help find home row.
              </div>
            </div>

            <div className="p-5 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <div className="text-xs uppercase tracking-widest mb-4" style={{ color: 'var(--text-secondary)' }}>speed milestones</div>
              <div className="space-y-2">
                {[
                  { wpm: '0–30',   label: 'Beginner', color: '#ca4754', desc: 'Hunt and peck. Focus on home row basics.' },
                  { wpm: '30–50',  label: 'Learning',  color: '#e88c44', desc: 'Learning touch typing. Resist looking down!' },
                  { wpm: '50–70',  label: 'Average',   color: '#e2b714', desc: 'Competent. Most people plateau here.' },
                  { wpm: '70–100', label: 'Good',      color: '#76b041', desc: 'Above average. Great for daily work.' },
                  { wpm: '100–140',label: 'Fast',      color: '#4ba8a0', desc: 'Professional typist territory.' },
                  { wpm: '140+',   label: 'Expert',    color: '#7c66d5', desc: 'Elite. Top 1% of typists worldwide.' },
                ].map(m => (
                  <div key={m.wpm} className="flex items-center gap-3 text-sm">
                    <div className="w-14 text-right font-mono text-xs shrink-0" style={{ color: m.color }}>{m.wpm}</div>
                    <div className="px-2 py-0.5 rounded text-xs font-medium shrink-0" style={{ background: m.color + '22', color: m.color }}>{m.label}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>{m.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </main>

      <footer className="px-6 py-4 text-center text-xs" style={{ color: 'var(--text-secondary)', borderTop: '1px solid var(--border)' }}>
        TypeFast ·{' '}
        <kbd className="px-1.5 py-0.5 rounded mx-0.5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>Tab</kbd>
        {' '}to restart
      </footer>
    </div>
  );
}
