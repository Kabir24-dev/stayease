import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { ComponentProps } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Button from '../../../components/Button';
import { colors, family, font, spacing } from '../../../theme';
import { EXTRA_GUEST_FEE, INCLUDED_GUESTS } from '../../../utils/booking';

type Icon = ComponentProps<typeof Ionicons>['name'];

const features: [Icon, string, string][] = [
  ['search-outline', 'Find stays', 'Search by city, hotel, price or nearby'],
  ['calendar-outline', 'Easy booking', 'Book, edit or cancel your trips'],
  ['heart-outline', 'Wishlist', 'Save the hotels you like'],
  ['notifications-outline', 'Reminders', 'Get booking updates on your phone'],
];

const steps = ['Choose a hotel', 'Pick your dates and guests', 'Confirm your booking'];

export default function About() {
  return (
    <ScrollView style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: 40 }}>
      <Stack.Screen options={{ title: 'About' }} />

      <View style={s.hero}>
        <Image source={require('../../../../assets/images/icon.png')} style={s.logo} />
        <Text style={s.appName}>StayEase</Text>
        <Text style={s.tagline}>Stay well. Spend less.</Text>
      </View>

      <View style={s.content}>
        <View style={s.card}>
          <Text style={s.heading}>About us</Text>
          <Text style={s.muted}>
            StayEase is a hotel booking app that helps you find a stay, book it
            and manage your trips from one place.
          </Text>
        </View>

        <View style={s.grid}>
          {features.map(([icon, title, text]) => (
            <View key={title} style={s.feature}>
              <View style={s.iconBox}>
                <Ionicons name={icon} size={22} color={colors.primary} />
              </View>
              <Text style={s.heading}>{title}</Text>
              <Text style={s.muted}>{text}</Text>
            </View>
          ))}
        </View>

        <View style={s.card}>
          <Text style={s.heading}>How it works</Text>
          {steps.map((step, i) => (
            <View key={step} style={s.row}>
              <Text style={s.number}>{i + 1}</Text>
              <Text style={s.stepText}>{step}</Text>
            </View>
          ))}
        </View>

        <View style={s.card}>
          <Text style={s.heading}>Good to know</Text>
          <Text style={s.muted}>
            Up to {INCLUDED_GUESTS} guests are included. Each extra guest costs
            ₹{EXTRA_GUEST_FEE} per night.
          </Text>
          <Text style={s.muted}>Online payment is not included yet.</Text>
        </View>

        <Button title="Explore hotels" icon="search" onPress={() => router.navigate('/')} />

        <Text style={s.footer}>
          Version {Constants.expoConfig?.version ?? '1.0.0'} · Developed by Kabir Alam
        </Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, backgroundColor: colors.primary, padding: spacing.lg, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  logo: { width: 90, height: 90, borderRadius: 22, borderWidth: 2, borderColor: colors.accent },
  appName: { fontFamily: family.bold, fontSize: 26, color: colors.card },
  tagline: { fontFamily: family.regular, color: colors.accent },
  content: { padding: spacing.md, gap: spacing.md },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: spacing.md, gap: spacing.sm },
  heading: { fontFamily: family.bold, fontSize: font.body, color: colors.text },
  muted: { fontFamily: family.regular, fontSize: font.small, color: colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  feature: { width: '48%', backgroundColor: colors.card, borderRadius: 16, padding: spacing.md, gap: 6 },
  iconBox: { alignSelf: 'flex-start', backgroundColor: colors.soft, borderRadius: 12, padding: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  number: { width: 28, height: 28, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.accent, color: colors.text, fontFamily: family.bold, textAlign: 'center', lineHeight: 28 },
  stepText: { flex: 1, fontFamily: family.regular, color: colors.text },
  footer: { textAlign: 'center', fontFamily: family.regular, fontSize: font.small, color: colors.muted },
});