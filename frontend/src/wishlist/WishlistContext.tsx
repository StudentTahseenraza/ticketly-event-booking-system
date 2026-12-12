import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { errorMessage } from '../api/client';
import { wishlistApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { useToast } from '../components/Toast';
import type { EventItem, SavedItem } from '../types';

interface WishlistValue {
  /** False outside a provider, so components can hide the heart button. */
  enabled: boolean;
  items: SavedItem[];
  ids: Set<string>;
  /** Saved events that were sold out when saved and have seats again. */
  availableCount: number;
  toggle: (event: EventItem) => Promise<void>;
  refresh: () => Promise<void>;
}

const NOT_ENABLED: WishlistValue = {
  enabled: false,
  items: [],
  ids: new Set(),
  availableCount: 0,
  toggle: async () => undefined,
  refresh: async () => undefined,
};

const WishlistContext = createContext<WishlistValue>(NOT_ENABLED);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const userId = user?.id;
  const [items, setItems] = useState<SavedItem[]>([]);

  const refresh = useCallback(async () => {
    if (!userId) {
      setItems([]);
      return;
    }
    try {
      setItems(await wishlistApi.list());
    } catch {
      /* keep what we have; the next refresh will retry */
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const ids = useMemo(() => new Set(items.map((i) => i.event.id)), [items]);

  const toggle = useCallback(
    async (event: EventItem) => {
      try {
        if (ids.has(event.id)) {
          setItems((list) => list.filter((i) => i.event.id !== event.id)); // optimistic
          await wishlistApi.remove(event.id);
          toast.success('Removed from saved events');
        } else {
          await wishlistApi.add(event.id);
          toast.success(
            event.seatsAvailable === 0
              ? 'Saved. We will flag it on your Saved page when seats are available.'
              : 'Saved for later',
          );
        }
      } catch (err) {
        toast.error(errorMessage(err));
      }
      await refresh();
    },
    [ids, refresh, toast],
  );

  const value = useMemo<WishlistValue>(
    () => ({
      enabled: true,
      items,
      ids,
      availableCount: items.filter((i) => i.nowAvailable).length,
      toggle,
      refresh,
    }),
    [items, ids, toggle, refresh],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useWishlist = (): WishlistValue => useContext(WishlistContext);
