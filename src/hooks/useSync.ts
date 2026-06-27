import { useState, useEffect, useCallback } from 'react';
import { getSyncQueue, removeFromSyncQueue, SyncQueueItem } from '../lib/indexeddb';

export interface SyncStatus {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  error: string | null;
}

export function useSync() {
  const [status, setStatus] = useState<SyncStatus>({
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    pendingCount: 0,
    isSyncing: false,
    lastSyncedAt: typeof window !== 'undefined' ? localStorage.getItem('last_synced_at') : null,
    error: null,
  });

  // Check queue length
  const updatePendingCount = useCallback(async () => {
    try {
      const queue = await getSyncQueue();
      setStatus((prev) => ({ ...prev, pendingCount: queue.length }));
      return queue;
    } catch (e) {
      console.error('Failed to read sync queue:', e);
      return [];
    }
  }, []);

  // Synchronize local changes to the server
  const syncData = useCallback(async () => {
    if (status.isSyncing) return;
    
    const queue = await updatePendingCount();
    if (queue.length === 0) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setStatus((prev) => ({ ...prev, error: 'Cannot sync while offline' }));
      return;
    }

    setStatus((prev) => ({ ...prev, isSyncing: true, error: null }));

    try {
      // Process items in the queue
      for (const item of queue) {
        const response = await fetch('/api/attendance', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            studentId: item.studentId,
            classId: item.classId,
            date: item.date,
            status: item.status,
            markedById: item.markedById,
          }),
        });

        if (response.ok) {
          // Remove from local sync queue and mark local cache item as synced
          await removeFromSyncQueue(item.id);
        } else {
          const errData = await response.json();
          throw new Error(errData.message || `Failed to sync record: ${item.studentId}`);
        }
      }

      // Sync complete, trigger success effect if window is available
      if (typeof window !== 'undefined') {
        const confetti = require('canvas-confetti');
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.8 }
        });
      }

      const nowStr = new Date().toLocaleTimeString();
      if (typeof window !== 'undefined') {
        localStorage.setItem('last_synced_at', nowStr);
      }

      setStatus((prev) => ({
        ...prev,
        isSyncing: false,
        lastSyncedAt: nowStr,
        pendingCount: 0,
      }));
    } catch (e: any) {
      console.error('Sync failed:', e);
      setStatus((prev) => ({
        ...prev,
        isSyncing: false,
        error: e.message || 'Synchronization failed. Will retry later.',
      }));
    }
  }, [status.isSyncing, updatePendingCount]);

  // Monitor network status and local database changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOnline = () => {
      setStatus((prev) => ({ ...prev, isOnline: true }));
      syncData();
    };

    const handleOffline = () => {
      setStatus((prev) => ({ ...prev, isOnline: false }));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check
    updatePendingCount();

    // Check periodically for changes (e.g. if items are added offline)
    const interval = setInterval(() => {
      updatePendingCount();
    }, 5000);

    // Trigger sync immediately if online and items exist
    if (navigator.onLine) {
      syncData();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [syncData, updatePendingCount]);

  return {
    ...status,
    syncData,
    updatePendingCount,
  };
}
