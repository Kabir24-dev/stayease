import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, family, font, spacing } from '../theme';

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
};

export default function Button({ title, onPress, loading = false, icon }: Props) {
  return (
    <Pressable style={[styles.button, loading && { opacity: 0.6 }]}
      onPress={onPress} disabled={loading}>
      {loading ? (
        <ActivityIndicator color={colors.card} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={colors.card} /> : null}
          <Text style={styles.text}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.primary, padding: spacing.md, borderRadius: 12 },
  text: { color: colors.card, fontSize: font.body, fontFamily: family.bold },
});