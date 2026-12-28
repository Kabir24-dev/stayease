import { useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { errorText } from '../services/api';
import Button from './Button';

export default function GoogleButton() {
  const { googleLogin } = useAuth();
  const [busy, setBusy] = useState(false);

  const press = async () => {
    setBusy(true);
    try {
      await googleLogin();
    } catch (e: any) {
      Alert.alert('Google sign-in failed',
        e.response ? errorText(e) : `${e.code ?? ''} ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return <Button title="Continue with Google" icon="logo-google" loading={busy} onPress={press} />;
}