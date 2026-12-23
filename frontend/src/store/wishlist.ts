import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { api } from '../services/api';

type State = { owner: string; lists: Record<string, string[]> };

const useStore = create<State>()(persist(
  (): State => ({ owner: '', lists: {} }),
  {
    name: 'wishlists',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: s => ({ lists: s.lists }),
  },
));

const empty: string[] = [];

// each account gets its own list
const syncOwner = () => api.get('/profile/me')
  .then(r => useStore.setState({ owner: String(r.data.id) }))
  .catch(() => {});

const change = (update: (ids: string[]) => string[]) => {
  const { owner, lists } = useStore.getState();
  if (!owner) return void syncOwner();
  useStore.setState({ lists: { ...lists, [owner]: update(lists[owner] ?? []) } });
};

const toggle = (id: string) =>
  change(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);

const restore = (id: string, index: number) =>
  change(ids => ids.includes(id) ? ids : [...ids.slice(0, index), id, ...ids.slice(index)]);

export function useWishlist() {
  const ids = useStore(s => s.lists[s.owner] ?? empty);
  useEffect(() => { syncOwner(); }, []);
  return { ids, toggle, restore };
}