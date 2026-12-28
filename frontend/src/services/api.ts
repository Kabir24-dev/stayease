import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

export const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_API_URL, timeout: 20000 });

api.interceptors.request.use(async config => {
  const token = await SecureStore.getItemAsync('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, error => {
  console.log('API ERROR', error.response?.status ?? error.code, error.message,
    error.config?.method, `${error.config?.baseURL}${error.config?.url}`);
  return Promise.reject(error);
});

export const errorText = (e: any): string => {
  console.log('APP ERROR', e?.message, e?.stack);

  const error = e?.response?.data?.error;
  const details = error?.details?.errors;
  if (details?.length) {
    return details.map((d: any) => `${d.path?.join('.')}: ${d.message}`).join('\n');
  }
  if (error?.message) return error.message;
  if (e?.isAxiosError) return `${e.message}\n${e.config?.baseURL}${e.config?.url}`;
  return e?.message ?? String(e);
};