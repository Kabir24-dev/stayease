import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

export const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_API_URL, timeout: 10000 });

api.interceptors.request.use(async config => {
  const token = await SecureStore.getItemAsync('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const errorText = (e: any): string => {
  const error = e.response?.data?.error;
  const details = error?.details?.errors;
  if (details?.length) {
    return details.map((d: any) => `${d.path?.join('.')}: ${d.message}`).join('\n');
  }
  return error?.message ?? 'Cannot reach the server';
};