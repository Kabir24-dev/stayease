import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import OfflineBanner from '../../components/OfflineBanner';
import { registerPush, useNotificationTaps } from '../../services/push';
import { clearProfile, loadProfile } from '../../store/profile';
import { colors } from '../../theme';

export default function AppLayout() {
  useNotificationTaps();

  useEffect(() => {
    loadProfile();
    registerPush();
    return clearProfile;
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.card,
        headerBackButtonDisplayMode: 'minimal',
      }}>
        <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
        <Stack.Screen name="hotel/[id]" options={{ title: 'Hotel details' }} />
        <Stack.Screen name="booking" options={{ title: 'Booking details' }} />
        <Stack.Screen name="booking-info" options={{ title: 'Booking status' }} />
      </Stack>
      <OfflineBanner />
    </View>
  );
}