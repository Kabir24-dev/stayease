import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Alert } from 'react-native';
import { AuthInput, AuthScreen } from '../../components/AuthUI';
import Button from '../../components/Button';
import { forgotSchema } from '../../schemas/auth';

export default function ForgotPassword() {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  return (
    <AuthScreen title="Reset password" subtitle="Enter your account email" onBack={() => router.back()}>
      <Controller control={control} name="email"
        render={({ field, fieldState }) => (
          <AuthInput icon="mail-outline" placeholder="Email" value={field.value}
            onChangeText={field.onChange} error={fieldState.error?.message}
            autoCapitalize="none" keyboardType="email-address" />
        )} />
      <Button title="Send link" icon="send-outline"
        onPress={handleSubmit(() => Alert.alert('Demo', 'Email sending is not connected yet.'))} />
    </AuthScreen>
  );
}