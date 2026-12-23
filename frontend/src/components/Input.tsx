import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, family, font, spacing } from '../theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  icon: keyof typeof Ionicons.glyphMap;
};

export default function Input({ label, error, icon, secureTextEntry, ...rest }: Props) {
  const [show, setShow] = useState(false);

  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, error ? { borderColor: colors.danger } : null]}>
        <Ionicons name={icon} size={20} color={colors.muted} />
        <TextInput style={styles.input} placeholderTextColor={colors.muted}
          secureTextEntry={secureTextEntry && !show} {...rest} />
        {secureTextEntry ? (
          <Pressable onPress={() => setShow(!show)}>
            <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: family.regular, color: colors.text, fontSize: font.small, marginBottom: spacing.sm },
  box: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: spacing.md },
  input: { flex: 1, paddingVertical: spacing.md, color: colors.text, fontFamily: family.regular },
  error: { fontFamily: family.regular, color: colors.danger, fontSize: font.small },
});