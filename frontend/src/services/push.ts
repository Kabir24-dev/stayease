import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Href, router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { api } from './api';

const N: typeof import('expo-notifications') | null =
  Platform.OS === 'android' && isRunningInExpoGo() ? null : require('expo-notifications');

N?.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

export async function registerPush() {
  if (!N || isRunningInExpoGo()) return console.log('Push: skipped, running in Expo Go');
  if (!Device.isDevice) return console.log('Push: skipped, not a real phone');
  try {
    if (Platform.OS === 'android') {
      await N.setNotificationChannelAsync('default', {
        name: 'Bookings', importance: N.AndroidImportance.HIGH,
      });
    }
    if (!(await N.requestPermissionsAsync()).granted) {
      return console.log('Push: permission denied');
    }
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const { data } = await N.getExpoPushTokenAsync({ projectId });
    await api.post('/push/register', { token: data });
    await SecureStore.setItemAsync('pushToken', data);
    console.log('Push: saved in Strapi');
  } catch (e: any) {
    console.log('Push setup failed', e.response?.data?.error?.message ?? e.message);
  }
}

export async function unregisterPush() {
  const token = await SecureStore.getItemAsync('pushToken');
  if (!token) return;
  await SecureStore.deleteItemAsync('pushToken');
  await api.post('/push/unregister', { token }).catch(() => {});
}

const pages = ['/bookings', '/profile', '/saved'];

export function useNotificationTaps() {
  const response = N?.useLastNotificationResponse();

  useEffect(() => {
    if (!N || !response) return;
    const data: any = response.notification.request.content.data;
    const url = data?.url;
    console.log('Notification tapped', url);
    N.clearLastNotificationResponse();

    setTimeout(() => {
      if (url === '/booking-info') {
        router.push({ pathname: url, params: data.params } as unknown as Href);
      } else if (pages.includes(url)) {
        if (router.canDismiss()) router.dismissTo(url as Href);
        else router.navigate(url as Href);
      }
    }, 300);
  }, [response]);
}