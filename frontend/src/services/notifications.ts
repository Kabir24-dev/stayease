import { isRunningInExpoGo } from 'expo';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { api } from './api';

const N: typeof import('expo-notifications') | null =
  Platform.OS === 'android' && isRunningInExpoGo() ? null : require('expo-notifications');

N?.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

async function ready() {
  if (!N) return false;
  if (Platform.OS === 'android') {
    await N.setNotificationChannelAsync('default', {
      name: 'Bookings', importance: N.AndroidImportance.HIGH,
    });
  }
  return (await N.requestPermissionsAsync()).granted;
}

export async function notify(body: string, url = '/profile', params?: Record<string, string>) {
  if (!(await ready())) return false;
  await N!.scheduleNotificationAsync({
    content: { title: 'StayEase', body, data: { url, params } },
    trigger: Platform.OS === 'android' ? { channelId: 'default' } : null,
  });
  return true;
}

// Strapi sends the message if this phone has a push token, otherwise the phone does
async function confirm(body: string, params: Record<string, string>) {
  if (!(await SecureStore.getItemAsync('pushToken'))) await notify(body, '/booking-info', params);
}

export async function cancelReminder(id: string) {
  await N?.cancelScheduledNotificationAsync(id);
}

export async function bookingSaved(
  id: string, hotel: string, checkIn: string, checkOut: string, updated: boolean,
) {
  if (!(await ready())) return;
  const status = updated ? 'Updated' : 'Confirmed';
  const params: Record<string, string> = { id, status, hotel, checkIn, checkOut };

  // add guests, price and hotel ID from the saved booking
  try {
    const { data } = await api.get('/bookings');
    const b = data.data.find((x: any) => x.documentId === id);
    if (b) {
      params.guests = String(b.guests);
      params.total = String(b.totalPrice);
      params.hotelId = b.hotel?.documentId ?? '';
    }
  } catch {
    // the notification still works with the basic details
  }

  await SecureStore.setItemAsync(`booking_${id}`, JSON.stringify(params));
  await confirm(`Booking ${status.toLowerCase()}: ${hotel}, ${checkIn} to ${checkOut}`, params);
  await cancelReminder(id);

  const date = new Date(`${checkIn}T09:00:00`);
  date.setDate(date.getDate() - 1);
  if (date.getTime() <= Date.now()) return;

  await N!.scheduleNotificationAsync({
    identifier: id,
    content: {
      title: 'StayEase', body: `Your stay at ${hotel} starts on ${checkIn}`,
      data: { url: '/booking-info', params },
    },
    trigger: { type: N!.SchedulableTriggerInputTypes.DATE, date, channelId: 'default' },
  });
}

export async function bookingCancelled(id: string, hotel: string) {
  await cancelReminder(id);
  const saved = await SecureStore.getItemAsync(`booking_${id}`);
  const params = { ...(saved ? JSON.parse(saved) : {}), id, hotel, status: 'Cancelled' };
  await SecureStore.deleteItemAsync(`booking_${id}`);
  await confirm(`Booking cancelled: ${hotel}`, params);
}