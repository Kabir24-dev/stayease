import { ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { colors, family, font, spacing } from '../theme';
import Logo from './Logo';

export default function AuthScreen({ title, children }: { title: string; children: ReactNode }) {
  const { height } = useWindowDimensions();

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      bottomOffset={24}
      bounces={false}
      overScrollMode="never"
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled">
      {/* fixed height, so the form doesn't re-centre when the keyboard opens */}
      <View style={{ minHeight: height, justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: 64 }}>
        <View style={{ alignItems: 'center' }}>
          <Logo />
        </View>
        <Text style={{ fontFamily: family.bold, fontSize: font.title, color: colors.primary, textAlign: 'center', marginVertical: spacing.md }}>
          {title}
        </Text>
        {children}
      </View>
    </KeyboardAwareScrollView>
  );
}