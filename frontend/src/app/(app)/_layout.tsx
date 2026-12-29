import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import AppHeader from '../../components/AppHeader';
import OfflineBanner from '../../components/OfflineBanner';
import { registerPush, useNotificationTaps } from '../../services/push';
import { clearProfile, loadProfile } from '../../store/profile';

export default function AppLayout() {
  useNotificationTaps();

  useEffect(() => {
    loadProfile();
    registerPush();
    return clearProfile;
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          header: ({ options }) => (
            <AppHeader title={typeof options.title === 'string' ? options.title : ''} />
          ),
        }}
      >
        <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
        <Stack.Screen name="hotel/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="booking" options={{ title: 'Booking details' }} />
        <Stack.Screen name="booking-info" options={{ title: 'Booking status' }} />
      </Stack>
      <OfflineBanner />
    </View>
  );
}
