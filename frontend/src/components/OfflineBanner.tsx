import { Ionicons } from '@expo/vector-icons';
import { useNetInfo } from '@react-native-community/netinfo';
import { Text, View } from 'react-native';
import { colors, spacing } from '../theme';

export default function OfflineBanner() {
  if (useNetInfo().isConnected !== false) return null;
  return (
    <View style={{ backgroundColor: colors.danger, padding: spacing.md, paddingBottom: spacing.lg }}>
      <Text style={{ color: colors.card, textAlign: 'center' }}>
        <Ionicons name="cloud-offline-outline" /> You are offline
      </Text>
    </View>
  );
}