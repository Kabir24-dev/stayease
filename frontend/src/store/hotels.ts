import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { api, errorText } from '../services/api';

type Picture = { url: string; formats?: Record<string, { url: string }> | null };
export type Hotel = {
  documentId: string; name: string; city: string; price: number;
  description?: string; latitude?: number; longitude?: number; image?: Picture | null;
};
type State = {
  items: Hotel[]; page: number; pageCount: number; loading: boolean; error: string;
  fetch: (page?: number) => Promise<void>;
};

export const imageUrl = (h: Hotel, size: 'small' | 'medium' = 'small') => {
  if (!h.image) return undefined;
  const path = h.image.formats?.[size]?.url ?? h.image.url;
  return process.env.EXPO_PUBLIC_API_URL!.replace(/\/api$/, '') + path;
};

export const useHotels = create<State>()(persist((set, get) => ({
  items: [], page: 1, pageCount: 1, loading: false, error: '',
  fetch: async (page = 1) => {
    if (get().loading) return;
    set({ loading: true, error: '' });
    try {
      const { data } = await api.get('/hotels', {
        params: { populate: 'image', 'pagination[page]': page, 'pagination[pageSize]': 10 },
      });
      const hotels: Hotel[] = data.data;

      // download photos in the background
      const urls = hotels.map(h => imageUrl(h)).filter((u): u is string => !!u);
      Image.prefetch(urls, 'memory-disk');

      set({
        items: page === 1 ? hotels : [...get().items, ...hotels],
        page, pageCount: data.meta.pagination.pageCount,
      });
    } catch (e) {
      set({ error: errorText(e) });
    } finally {
      set({ loading: false });
    }
  },
}), {
  name: 'hotels',
  storage: createJSONStorage(() => AsyncStorage),
  partialize: s => ({ items: s.items }),
}));