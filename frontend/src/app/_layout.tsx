import { Poppins_400Regular, Poppins_700Bold, useFonts } from '@expo-google-fonts/poppins';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import Loader from '../components/Loader';
import { AuthProvider, useAuth } from '../context/AuthContext';

function Routes({ ready }: { ready: boolean }) {
  const { token, loading } = useAuth();
  if (!ready || loading) return <Loader />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Poppins_400Regular, Poppins_700Bold });
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 2200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <KeyboardProvider statusBarTranslucent>
      <StatusBar style="light" />
      <AuthProvider>
        <Routes ready={waited && (loaded || !!error)} />
      </AuthProvider>
    </KeyboardProvider>
  );
}