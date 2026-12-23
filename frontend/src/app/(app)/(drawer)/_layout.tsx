import { Ionicons } from '@expo/vector-icons';
import { Drawer } from 'expo-router/drawer';
import { ComponentProps } from 'react';
import { colors } from '../../../theme';

const icon = (name: ComponentProps<typeof Ionicons>['name']) =>
  ({ color, size }: { color: any; size: number }) => <Ionicons name={name} size={size} color={color} />;

export default function DrawerLayout() {
  return (
    <Drawer screenOptions={{
      headerStyle: { backgroundColor: colors.primary }, headerTintColor: colors.card,
      drawerActiveTintColor: colors.primary,
    }}>
      <Drawer.Screen name="(tabs)" options={{ title: 'StayEase', drawerIcon: icon('home-outline') }} />
      <Drawer.Screen name="about" options={{ title: 'About', drawerIcon: icon('information-circle-outline') }} />
    </Drawer>
  );
}