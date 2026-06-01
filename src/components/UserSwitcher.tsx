import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, Trash2, ChevronDown } from 'lucide-react';
import type { User } from '../types';
import { loadUsers, saveUser, deleteUser, generateId } from '../utils';

const AVATAR_COLORS = [
  '#e2b714', '#4ba8a0', '#76b041', '#7c66d5', '#ca4754', '#e88c44',
];

interface Props {
  currentUser: User | null;
  onUserChange: (user: User) => void;
}

function Avatar({ user, size = 32 }: { user: User; size?: number }) {
  return (
    <div
      className="rounded-full flex items-center justify-center font-semibold shrink-0"
      style={{
        width: size, height: size,
        background: user.color,
        color: '#0f0f13',
        fontSize: size * 0.4,
        letterSpacing: '-0.02em',
      }}
    >
      {user.name.slice(0, 2).toUpperCase()}
    </div>
  );
}

export default function UserSwitcher({ currentUser, onUserChange }: Props) {
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(AVATAR_COLORS[0]);
  const [users, setUsers] = useState<User[]>(loadUsers);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
        setCreating(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (creating) inputRef.current?.focus();
  }, [creating]);

  function handleCreate() {
    const name = newName.trim();
    if (!name) return;
    const user: User = { id: generateId(), name, color: newColor, createdAt: Date.now() };
    saveUser(user);
    const updated = loadUsers();
    setUsers(updated);
    setNewName('');
    setCreating(false);
    setOpen(false);
    onUserChange(user);
  }

  function handleSelect(user: User) {
    setOpen(false);
    setCreating(false);
    onUserChange(user);
  }

  function handleDelete(e: React.MouseEvent, userId: string) {
    e.stopPropagation();
    deleteUser(userId);
    const updated = loadUsers();
    setUsers(updated);
    // if deleted current user, switch to first remaining or null
    if (currentUser?.id === userId) {
      if (updated.length > 0) onUserChange(updated[0]);
      else onUserChange({ id: '', name: '', color: '', createdAt: 0 }); // signals "no user"
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger */}
      <button
        onClick={() => { setOpen(o => !o); setCreating(false); }}
        className="flex items-center gap-2 px-2 py-1 rounded-lg transition-colors"
        style={{
          background: open ? 'var(--bg-secondary)' : 'transparent',
          border: 'none', cursor: 'pointer',
        }}
      >
        {currentUser ? (
          <>
            <Avatar user={currentUser} size={28} />
            <span className="text-sm hidden sm:block" style={{ color: 'var(--text-primary)', maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {currentUser.name}
            </span>
            <ChevronDown size={12} style={{ color: 'var(--text-secondary)' }} />
          </>
        ) : (
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center"
            style={{ background: 'var(--bg-hover)', border: '1px dashed var(--border)' }}
          >
            <Plus size={13} style={{ color: 'var(--text-secondary)' }} />
          </div>
        )}
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 rounded-xl shadow-xl z-50 min-w-[200px] overflow-hidden"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            {/* User list */}
            {users.length > 0 && (
              <div className="p-1">
                {users.map(u => (
                  <div
                    key={u.id}
                    onClick={() => handleSelect(u)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer group transition-colors"
                    style={{ background: u.id === currentUser?.id ? 'var(--bg-hover)' : 'transparent' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                    onMouseLeave={e => (e.currentTarget.style.background = u.id === currentUser?.id ? 'var(--bg-hover)' : 'transparent')}
                  >
                    <Avatar user={u} size={26} />
                    <span className="flex-1 text-sm" style={{ color: 'var(--text-primary)' }}>{u.name}</span>
                    {u.id === currentUser?.id && <Check size={13} style={{ color: 'var(--accent)' }} />}
                    <button
                      onClick={(e) => handleDelete(e, u.id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded"
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-secondary)' }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Divider */}
            {users.length > 0 && <div style={{ borderTop: '1px solid var(--border)' }} />}

            {/* Create new profile */}
            {!creating ? (
              <button
                onClick={() => setCreating(true)}
                className="flex items-center gap-2 w-full px-4 py-2.5 text-sm transition-colors"
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontFamily: 'inherit' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <Plus size={14} /> New Profile
              </button>
            ) : (
              <div className="p-3 space-y-2">
                <input
                  ref={inputRef}
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleCreate(); if (e.key === 'Escape') setCreating(false); }}
                  placeholder="Your name"
                  maxLength={18}
                  className="w-full px-2.5 py-1.5 rounded-lg text-sm"
                  style={{
                    background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                    color: 'var(--text-primary)', fontFamily: 'inherit', outline: 'none',
                  }}
                />
                {/* Color picker */}
                <div className="flex gap-1.5">
                  {AVATAR_COLORS.map(c => (
                    <button
                      key={c}
                      onClick={() => setNewColor(c)}
                      className="w-5 h-5 rounded-full transition-transform"
                      style={{
                        background: c, border: newColor === c ? '2px solid var(--text-primary)' : '2px solid transparent',
                        cursor: 'pointer', transform: newColor === c ? 'scale(1.2)' : 'scale(1)',
                      }}
                    />
                  ))}
                </div>
                <button
                  onClick={handleCreate}
                  disabled={!newName.trim()}
                  className="w-full py-1.5 rounded-lg text-xs font-medium transition-opacity"
                  style={{
                    background: 'var(--accent)', color: '#0f0f13',
                    border: 'none', cursor: newName.trim() ? 'pointer' : 'not-allowed',
                    opacity: newName.trim() ? 1 : 0.5, fontFamily: 'inherit',
                  }}
                >
                  Create Profile
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
