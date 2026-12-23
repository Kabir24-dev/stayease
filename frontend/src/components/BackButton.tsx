import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import { colors } from '../theme';

export default function BackButton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={() => router.back()} hitSlop={10}
      style={[{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card,
        alignItems: 'center', justifyContent: 'center', elevation: 4 }, style]}>
      <Ionicons name="chevron-back" size={24} color={colors.primary} />
    </Pressable>
  );
}