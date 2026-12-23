import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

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

const nice = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

export async function notify(body: string, title = 'StayEase') {
  if (!(await ready())) return false;
  await N!.scheduleNotificationAsync({
    content: { title, body },
    trigger: Platform.OS === 'android' ? { channelId: 'default' } : null,
  });
  return true;
}

export const cancelReminder = async (id: string) => N?.cancelScheduledNotificationAsync(id);

export async function bookingSaved(
  id: string, hotel: string, checkIn: string, checkOut: string, updated: boolean,
) {
  if (!(await ready())) return;
  await cancelReminder(id); // remove the reminder for the old date

  await notify(
    updated
      ? `Your booking at ${hotel} has been updated. New stay: ${nice(checkIn)} to ${nice(checkOut)}.`
      : `Your stay at ${hotel} is confirmed for ${nice(checkIn)} to ${nice(checkOut)}.`,
    updated ? 'Booking Updated' : 'Booking Confirmed',
  );

  const date = new Date(`${checkIn}T09:00:00`);
  date.setDate(date.getDate() - 1);
  if (date.getTime() <= Date.now()) return;

  await N!.scheduleNotificationAsync({
    identifier: id,
    content: { title: 'Upcoming Stay', body: `Your check-in at ${hotel} is tomorrow, ${nice(checkIn)}.` },
    trigger: { type: N!.SchedulableTriggerInputTypes.DATE, date, channelId: 'default' },
  });
}

export async function bookingCancelled(id: string, hotel: string, checkIn: string) {
  await cancelReminder(id);
  await notify(`Your booking at ${hotel} for ${nice(checkIn)} has been cancelled.`, 'Booking Cancelled');
}