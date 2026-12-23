import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ComponentProps, ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, family, font, spacing } from '../theme';
import BackButton from './BackButton';

type Icon = ComponentProps<typeof Ionicons>['name'];

export function AuthScreen({ title, subtitle, onBack, children }: {
  title: string; subtitle: string; onBack?: () => void; children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAwareScrollView style={{ backgroundColor: colors.background }} bottomOffset={20}
      keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
      <View style={[s.hero, { paddingTop: insets.top + spacing.lg }]}>
        {onBack ? <BackButton style={[s.back, { top: insets.top + 8 }]} /> : null}
        <Image source={require('../../assets/images/icon.png')} style={s.logo} />
        <Text style={s.title}>{title}</Text>
        <Text style={s.subtitle}>{subtitle}</Text>
      </View>
      <View style={s.card}>{children}</View>
    </KeyboardAwareScrollView>
  );
}

export function AuthInput({ icon, error, secure, ...rest }: TextInputProps & {
  icon: Icon; error?: string; secure?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ gap: 4 }}>
      <View style={[s.field, focused && { borderColor: colors.accent },
        !!error && { borderColor: colors.danger }]}>
        <Ionicons name={icon} size={20} color={colors.primary} />
        <TextInput {...rest} style={s.input} placeholderTextColor={colors.muted}
          secureTextEntry={secure && hidden}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
        {secure ? (
          <Pressable onPress={() => setHidden(!hidden)} hitSlop={10}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, backgroundColor: colors.primary, paddingHorizontal: spacing.lg, paddingBottom: 64, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  back: { position: 'absolute', left: spacing.md },
  logo: { width: 84, height: 84, borderRadius: 22, borderWidth: 2, borderColor: colors.accent },
  title: { fontFamily: family.bold, fontSize: 24, color: colors.card },
  subtitle: { fontFamily: family.regular, color: colors.accent },
  card: { marginTop: -40, marginHorizontal: spacing.md, backgroundColor: colors.card, borderRadius: 20, padding: spacing.lg, gap: spacing.md, elevation: 4 },
  field: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, paddingHorizontal: spacing.md },
  input: { flex: 1, paddingVertical: 13, color: colors.text, fontFamily: family.regular },
  error: { color: colors.danger, fontSize: font.small },
});