'use client';

import { useSync } from '@/hooks/useSync';
import { WifiOff, RefreshCw, AlertTriangle } from 'lucide-react';

export default function OfflineSyncIndicator() {
  const { isOnline, pendingCount, isSyncing, lastSyncedAt, error, syncData } = useSync();

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        background: 'var(--color-secondary)',
        color: 'var(--color-secondary-fg)',
        border: '1px solid var(--color-border)',
        borderRadius: '12px',
        padding: '6px 12px',
        fontSize: '12px',
        transition: 'all .3s',
      }}
    >
      {/* Status dot */}
      <span style={{ position: 'relative', display: 'inline-flex', width: 10, height: 10 }}>
        {isOnline && isSyncing && (
          <span style={{
            position: 'absolute', inset: 0, borderRadius: '50%',
            background: '#3b82f6', opacity: .7,
            animation: 'ping 1s cubic-bezier(0,0,.2,1) infinite',
          }} />
        )}
        <span style={{
          width: 10, height: 10, borderRadius: '50%',
          background: !isOnline ? 'var(--color-warning)' : isSyncing ? '#3b82f6' : 'var(--color-success)',
          display: 'inline-block',
        }} />
      </span>

      <span style={{ fontWeight: 600 }}>
        {isOnline ? (isSyncing ? 'Syncing…' : 'Online') : 'Offline'}
      </span>

      {pendingCount > 0 && (
        <span style={{
          display: 'flex', alignItems: 'center', gap: 4,
          background: 'var(--color-warning-bg)', color: 'var(--color-warning-fg)',
          borderRadius: 6, padding: '2px 6px', fontWeight: 700, fontSize: 10,
        }}>
          <AlertTriangle size={11} />
          {pendingCount} pending
        </span>
      )}

      {isOnline && pendingCount > 0 && (
        <button
          onClick={syncData}
          disabled={isSyncing}
          style={{
            display: 'flex', alignItems: 'center', gap: 4,
            background: 'var(--color-primary)', color: 'var(--color-primary-fg)',
            borderRadius: 8, padding: '3px 8px', fontWeight: 700, fontSize: 11,
            cursor: isSyncing ? 'not-allowed' : 'pointer', opacity: isSyncing ? .6 : 1,
            border: 'none',
          }}
        >
          <RefreshCw size={11} style={{ animation: isSyncing ? 'spin 1s linear infinite' : 'none' }} />
          Sync
        </button>
      )}

      {lastSyncedAt && pendingCount === 0 && !isSyncing && (
        <span style={{ color: 'var(--color-muted-fg)', fontSize: 10 }}>
          {lastSyncedAt}
        </span>
      )}

      {!isOnline && (
        <WifiOff size={13} style={{ color: 'var(--color-warning)' }} />
      )}

      <style>{`
        @keyframes ping {
          75%,100% { transform: scale(2); opacity: 0; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
