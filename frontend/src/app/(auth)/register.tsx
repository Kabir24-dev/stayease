import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import { AuthInput, AuthScreen } from '../../components/AuthUI';
import Button from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import { errorText } from '../../services/api';
import { colors, family, font } from '../../theme';

const schema = z.object({
  name: z.string().trim().min(3, 'At least 3 characters'),
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(6, 'At least 6 characters'),
  confirm: z.string().min(1, 'Confirm your password'),
}).refine(v => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });

const fields = [
  { name: 'name', icon: 'person-outline', label: 'Name' },
  { name: 'email', icon: 'mail-outline', label: 'Email' },
  { name: 'password', icon: 'lock-closed-outline', label: 'Password' },
  { name: 'confirm', icon: 'shield-checkmark-outline', label: 'Confirm password' },
] as const;

function Hint({ ok, label }: { ok: boolean; label: string }) {
  const color = ok ? colors.primary : colors.muted;
  return (
    <View style={s.hint}>
      <Ionicons name={ok ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={color} />
      <Text style={{ color, fontSize: font.small }}>{label}</Text>
    </View>
  );
}

export default function Register() {
  const { register } = useAuth();
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', confirm: '' },
  });
  const { password = '', confirm = '' } = useWatch({ control });

  const submit = handleSubmit(async v => {
    try {
      await register(v.name, v.email, v.password);
    } catch (e) {
      Alert.alert('Could not create account', errorText(e));
    }
  });

  return (
    <AuthScreen title="Create your account" subtitle="Your next stay starts here"
      onBack={() => router.back()}>
      {fields.map(f => {
        const secure = f.name === 'password' || f.name === 'confirm';
        return (
          <Controller key={f.name} control={control} name={f.name}
            render={({ field, fieldState }) => (
              <AuthInput icon={f.icon} placeholder={f.label} secure={secure} value={field.value}
                onChangeText={field.onChange} error={fieldState.error?.message}
                autoCapitalize={f.name === 'name' ? 'words' : 'none'}
                keyboardType={f.name === 'email' ? 'email-address' : 'default'} />
            )} />
        );
      })}
      <Hint ok={password.length >= 6} label="At least 6 characters" />
      <Hint ok={!!confirm && password === confirm} label="Passwords match" />
      <Button title="Create account" icon="person-add-outline" loading={isSubmitting} onPress={submit} />
      <Pressable onPress={() => router.back()} hitSlop={8}>
        <Text style={s.link}>
          Already registered? <Text style={{ fontFamily: family.bold }}>Login</Text>
        </Text>
      </Pressable>
    </AuthScreen>
  );
}

const s = StyleSheet.create({
  hint: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  link: { textAlign: 'center', color: colors.primary, fontFamily: family.regular },
});