import { Image } from 'expo-image';
import { create } from 'zustand';
import { api } from '../services/api';

export const useProfile = create(() => ({ username: '', avatar: '' }));

export async function loadProfile() {
  try {
    const { data } = await api.get('/profile/me');
    const base = process.env.EXPO_PUBLIC_API_URL!.replace(/\/api$/, '');
    const avatar = data.avatar ? base + data.avatar : '';
    if (avatar) Image.prefetch(avatar, 'memory-disk');
    useProfile.setState({ username: data.username, avatar });
  } catch (e: any) {
    console.log('Profile load failed', e.response?.status ?? e.message);
  }
}

export const clearProfile = () => useProfile.setState({ username: '', avatar: '' });