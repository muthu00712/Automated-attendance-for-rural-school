'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getLoggedInUser, clearLoggedInUser, UserSession } from '@/lib/auth-client';
import ThemeToggle from './ThemeToggle';
import OfflineSyncIndicator from './OfflineSyncIndicator';
import { School, LogOut, User } from 'lucide-react';

export default function Navbar() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);

  useEffect(() => {
    const s = getLoggedInUser();
    if (!s) { router.push('/login'); return; }
    setUser(s);
  }, [router]);

  if (!user) return null;

  const roleColor: Record<string, string> = {
    ADMIN: '#6366f1',
    TEACHER: '#3b82f6',
    PARENT: '#10b981',
  };

  return (
    <nav className="glass sticky top-0 z-50 w-full border-b border-[var(--color-border)] shadow-sm">
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '10px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>

        {/* Brand */}
        <button
          onClick={() => router.push('/')}
          style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 18, color: 'var(--color-primary)', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <span style={{ background: 'rgba(59,130,246,.12)', borderRadius: 10, padding: 6, display: 'flex' }}>
            <School size={20} style={{ color: 'var(--color-primary)' }} />
          </span>
          EduTrack
        </button>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <OfflineSyncIndicator />
          <ThemeToggle />

          {/* User chip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 10, borderLeft: '1px solid var(--color-border)' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.2 }}>{user.name}</div>
              <div style={{ fontSize: 10, color: roleColor[user.role] ?? 'var(--color-muted-fg)', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                {user.role}
              </div>
            </div>
            <button
              onClick={() => { clearLoggedInUser(); router.push('/login'); }}
              title="Sign Out"
              style={{
                background: 'var(--color-danger-bg)', border: 'none', borderRadius: 10,
                padding: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <LogOut size={16} style={{ color: 'var(--color-danger)' }} />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
