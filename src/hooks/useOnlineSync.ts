import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';

export function useOnlineSync(isPro: boolean) {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState(false);

  const pendingCount = useLiveQuery(
    () => db.sales.where('synced').equals(0).count(),
    [],
    0
  );

  const settings = useLiveQuery(() => db.settings.get('store'), []);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const syncNow = useCallback(async () => {
    if (!isOnline || !isPro || isSyncing) return;
    setIsSyncing(true);
    try {
      // Simulate cloud sync latency
      await new Promise((res) => setTimeout(res, 750));
      await db.sales.where('synced').equals(0).modify({ synced: 1 });
      await db.settings.update('store', { lastSyncedAt: Date.now() });
    } finally {
      setIsSyncing(false);
    }
  }, [isOnline, isPro, isSyncing]);

  return {
    isOnline,
    isSyncing,
    pendingCount,
    lastSyncedAt: settings?.lastSyncedAt,
    syncNow,
  };
}
