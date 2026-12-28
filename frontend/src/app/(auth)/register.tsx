import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Alert, StyleSheet, Text } from 'react-native';
import { AuthInput, AuthScreen } from '../../components/AuthUI';
import Button from '../../components/Button';
import GoogleButton from '../../components/GoogleButton';
import { useAuth } from '../../context/AuthContext';
import { registerSchema } from '../../schemas/auth';
import { errorText } from '../../services/api';
import { colors, family } from '../../theme';

export default function Register() {
  const { register } = useAuth();
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', email: '', password: '', confirm: '' },
  });

  const submit = handleSubmit(async v => {
    try {
      await register(v.username, v.email, v.password);
    } catch (e) {
      Alert.alert('Registration failed', errorText(e));
    }
  });

  const fields = [
    { name: 'username', icon: 'person-outline', placeholder: 'Name' },
    { name: 'email', icon: 'mail-outline', placeholder: 'Email' },
    { name: 'password', icon: 'lock-closed-outline', placeholder: 'Password' },
    { name: 'confirm', icon: 'shield-checkmark-outline', placeholder: 'Confirm password' },
  ] as const;

  return (
    <AuthScreen title="Create account" subtitle="Stay well. Spend less." onBack={() => router.back()}>
      {fields.map(f => (
        <Controller key={f.name} control={control} name={f.name}
          render={({ field, fieldState }) => (
            <AuthInput icon={f.icon} placeholder={f.placeholder} value={field.value}
              onChangeText={field.onChange} error={fieldState.error?.message}
              secure={f.name === 'password' || f.name === 'confirm'}
              autoCapitalize={f.name === 'username' ? 'words' : 'none'}
              keyboardType={f.name === 'email' ? 'email-address' : 'default'} />
          )} />
      ))}
      <Button title="Register" icon="person-add-outline" loading={isSubmitting} onPress={submit} />
      <GoogleButton />
      <Link href="/login" dismissTo style={s.link}>
        Already have an account? <Text style={{ fontFamily: family.bold }}>Log in</Text>
      </Link>
    </AuthScreen>
  );
}

const s = StyleSheet.create({
  link: { textAlign: 'center', color: colors.primary, fontFamily: family.regular },
});