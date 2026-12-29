import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme';

export default function Logo({ animated = false }: { animated?: boolean }) {
  const roof = useSharedValue(animated ? -90 : 0);
  const wall = useSharedValue(animated ? 90 : 0);
  const door = useSharedValue(animated ? 70 : 0);

  useEffect(() => {
    if (!animated) return;
    const smooth = { duration: 450, easing: Easing.out(Easing.cubic) };
    roof.value = withTiming(0, smooth);
    wall.value = withDelay(450, withTiming(0, smooth));
    door.value = withDelay(900, withSpring(0, { duration: 350, dampingRatio: 0.55 }));
  }, [animated, door, roof, wall]);

  const roofStyle = useAnimatedStyle(() => ({ transform: [{ translateY: roof.value }] }));
  const leftStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -wall.value }] }));
  const rightStyle = useAnimatedStyle(() => ({ transform: [{ translateX: wall.value }] }));
  const doorStyle = useAnimatedStyle(() => ({ transform: [{ translateY: door.value }] }));

  return (
    <View style={s.badge}>
      <Animated.View style={[s.roof, roofStyle]} />
      <View style={s.house}>
        <Animated.View style={[s.wall, s.left, leftStyle]} />
        <Animated.View style={[s.wall, s.right, rightStyle]} />
        <Animated.View style={[s.door, doorStyle]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  badge: { width: 110, height: 110, borderRadius: 28, backgroundColor: colors.card, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  roof: { width: 0, height: 0, borderLeftWidth: 36, borderRightWidth: 36, borderBottomWidth: 28, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: colors.accent },
  house: { width: 52, height: 34 },
  wall: { position: 'absolute', top: 0, width: 27, height: 34, backgroundColor: colors.primary },
  left: { left: 0 },
  right: { right: 0 },
  door: { position: 'absolute', bottom: 0, left: 19, width: 14, height: 20, backgroundColor: colors.accent, borderTopLeftRadius: 7, borderTopRightRadius: 7 },
}); 