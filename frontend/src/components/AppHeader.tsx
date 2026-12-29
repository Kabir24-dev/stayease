import { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, family, font, spacing } from '../theme';
import BackButton from './BackButton';

export default function AppHeader({
  title,
  left,
  right,
}: {
  title: string;
  left?: ReactNode;
  right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top > 0
    ? insets.top
    : Platform.OS === 'android'
      ? 24
      : 20;

  return (
    <View style={[s.bar, { paddingTop: statusBarHeight }]}>
      <View style={s.action}>{left ?? <BackButton />}</View>
      <Text style={s.title} numberOfLines={1}>{title}</Text>
      <View style={s.action}>{right ?? <View style={{ width: 42, height: 42 }} />}</View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    height: undefined,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  action: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontFamily: family.bold, fontSize: font.body, color: colors.card },
});