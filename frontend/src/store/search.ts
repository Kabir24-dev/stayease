import { create } from 'zustand';

type State = { start: number; nights: number; guests: number; set: (v: Partial<State>) => void };

export const useSearch = create<State>()(set => ({ start: 0, nights: 1, guests: 1, set: v => set(v) }));