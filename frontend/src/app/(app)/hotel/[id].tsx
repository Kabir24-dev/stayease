import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ComponentProps, useRef, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppHeader from '../../../components/AppHeader';
import Button from '../../../components/Button';
import { imageUrl, useHotels } from '../../../store/hotels';
import { useSearch } from '../../../store/search';
import { useWishlist } from '../../../store/wishlist';
import { colors, family, font, spacing } from '../../../theme';
import { EXTRA_GUEST_FEE, INCLUDED_GUESTS, km, stayPrice } from '../../../utils/booking';

type Icon = ComponentProps<typeof Ionicons>['name'];

const facilities: [Icon, string][] = [
  ['wifi-outline', 'Wifi'], ['car-outline', 'Parking'], ['water-outline', 'Pool'],
  ['snow-outline', 'AC'], ['barbell-outline', 'Gym'],
];

async function getPosition() {
  const recent = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 });
  if (recent) return recent;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), 10000);
  });
  try {
    return await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function Chip({ icon, label }: { icon: Icon; label: string }) {
  return (
    <View style={s.chip}>
      <Ionicons name={icon} size={16} color={colors.primary} />
      <Text style={s.chipText}>{label}</Text>
    </View>
  );
}

export default function HotelDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hotel = useHotels(st => st.items.find(h => h.documentId === id));
  const { ids, toggle } = useWishlist();
  const { nights, guests } = useSearch();
  const [locating, setLocating] = useState(false);
  const [distance, setDistance] = useState('');
  const [more, setMore] = useState(false);
  const [ratio, setRatio] = useState(4 / 3);
  const busy = useRef(false);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  if (!hotel) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar style="light" />
        <AppHeader title="Hotel details" />
        <Text style={{ padding: spacing.lg }}>Hotel not found</Text>
      </View>
    );
  }

  const saved = ids.includes(id);
  const imageHeight = Math.min(width / ratio, height * 0.55);
  const description = hotel.description ?? 'A comfortable stay.';

  const openMap = () => {
    const place = hotel.latitude != null && hotel.longitude != null
      ? `${hotel.latitude},${hotel.longitude}`
      : encodeURIComponent(`${hotel.name}, ${hotel.city}`);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${place}`);
  };

  const check = async () => {
    const { latitude, longitude } = hotel;
    if (latitude == null || longitude == null) return Alert.alert('No location for this hotel');
    if (busy.current) return;

    busy.current = true;
    setLocating(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        return Alert.alert('Location is off', 'Allow location to check the distance.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]);
      }
      const { coords } = await getPosition();
      setDistance(`${km(coords.latitude, coords.longitude, latitude, longitude).toFixed(1)} km away`);
    } catch {
      Alert.alert('Could not get your location', 'Turn on location and try again.');
    } finally {
      busy.current = false;
      setLocating(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      <AppHeader
        title="Hotel details"
        right={
          <Pressable style={s.heart} onPress={() => toggle(id)} hitSlop={10}>
            <Ionicons
              name={saved ? 'heart' : 'heart-outline'}
              size={22}
              color={saved ? colors.danger : colors.primary}
            />
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.lg }}>
        <Image
          source={{ uri: imageUrl(hotel, 'medium') }}
          contentFit="contain"
          placeholder={{ uri: imageUrl(hotel) }}
          placeholderContentFit="contain"
          cachePolicy="memory-disk"
          transition={150}
          onLoad={e => setRatio(e.source.width / e.source.height)}
          style={{ width: '100%', height: imageHeight, backgroundColor: colors.soft }}
        />

        <View style={s.content}>
          <View style={s.titleCard}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.title}>{hotel.name}</Text>
              <Text style={s.muted}><Ionicons name="location-outline" /> {hotel.city}</Text>
            </View>
            <View style={s.priceBlock}>
              <Text style={s.price}>₹{hotel.price}</Text>
              <Text style={s.perNight}>per night</Text>
            </View>
          </View>

          <View style={s.chips}>
            <Chip icon="people-outline" label={`${INCLUDED_GUESTS} guests included`} />
            <Chip icon="person-add-outline" label={`+₹${EXTRA_GUEST_FEE} per extra guest`} />
            {distance ? <Chip icon="navigate-outline" label={distance} /> : null}
          </View>

          <View style={s.card}>
            <Text style={s.heading}>About</Text>
            <Text style={s.muted} numberOfLines={more ? undefined : 3}>{description}</Text>
            {description.length > 120 ? (
              <Pressable onPress={() => setMore(!more)} hitSlop={8}>
                <Text style={s.link}>{more ? 'Show less' : 'Read more'}</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={s.card}>
            <Text style={s.heading}>Facilities</Text>
            <View style={s.grid}>
              {facilities.map(([icon, label]) => (
                <View key={label} style={s.facility}>
                  <Ionicons name={icon} size={22} color={colors.primary} />
                  <Text style={s.chipText}>{label}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={s.card}>
            <Text style={s.heading}>Location</Text>
            <Button title="Check distance" icon="navigate-outline" loading={locating} onPress={check} />
            <Button title="Open map" icon="map-outline" onPress={openMap} />
          </View>
        </View>
      </ScrollView>

      <View style={[s.bar, { paddingBottom: insets.bottom + spacing.sm }]}>
        <View>
          <Text style={s.total}>₹{stayPrice(hotel.price, nights, guests)}</Text>
          <Text style={s.muted}>{nights} night(s) · {guests} guest(s)</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title="Book now"
            icon="calendar-outline"
            onPress={() => router.push({ pathname: '/booking', params: { hotelId: id } })}
          />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  heart: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  content: { padding: spacing.md, gap: spacing.md },
  titleCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.card, borderRadius: 16, padding: spacing.md },
  title: { fontFamily: family.bold, fontSize: 22, color: colors.text },
  priceBlock: { backgroundColor: colors.primary, borderRadius: 12, padding: spacing.sm, alignItems: 'center' },
  price: { fontFamily: family.bold, fontSize: 20, color: colors.accent },
  perNight: { fontFamily: family.regular, fontSize: font.small, color: colors.card },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.soft, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontFamily: family.regular, fontSize: font.small, color: colors.primary },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: spacing.md, gap: spacing.sm },
  heading: { fontFamily: family.bold, fontSize: font.body, color: colors.text },
  muted: { fontFamily: family.regular, fontSize: font.small, color: colors.muted },
  link: { fontFamily: family.bold, color: colors.primary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  facility: { width: '30%', alignItems: 'center', gap: 4, backgroundColor: colors.soft, borderRadius: 12, paddingVertical: 12 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, backgroundColor: colors.card, paddingHorizontal: spacing.md, paddingTop: spacing.sm, elevation: 8 },
  total: { fontFamily: family.bold, fontSize: 20, color: colors.primary },
});
