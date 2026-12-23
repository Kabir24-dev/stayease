import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors, family, font, spacing } from '../theme';
import Logo from './Logo';

export default function Loader() {
  return (
    <View style={s.screen}>
      <Logo animated />
      <Animated.View entering={FadeIn.delay(1300)} style={s.textBox}>
        <Animated.Text style={s.name}>StayEase</Animated.Text>
        <Animated.Text style={s.tagline}>Book your stay with ease</Animated.Text>
      </Animated.View>
      <View style={s.spinner}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary },
  textBox: { alignSelf: 'stretch', alignItems: 'center', marginTop: spacing.md },
  name: { fontFamily: family.bold, color: colors.card, fontSize: font.title },
  tagline: { fontFamily: family.regular, color: colors.card, fontSize: font.small },
  spinner: { marginTop: spacing.lg },
});