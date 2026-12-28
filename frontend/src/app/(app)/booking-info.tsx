import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import Button from '../../components/Button';
import { api } from '../../services/api';
import { imageUrl, useHotels } from '../../store/hotels';
import { colors, family, font, spacing } from '../../theme';
import { EXTRA_GUEST_FEE, INCLUDED_GUESTS, iso, nightsBetween, parse } from '../../utils/booking';

const longDate = (d: string) =>
  parse(d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.row}>
      <Text style={s.muted}>{label}</Text>
      <Text style={s.value}>{value}</Text>
    </View>
  );
}

export default function BookingInfo() {
  const p = useLocalSearchParams<Record<string, string>>();
  const [live, setLive] = useState<any>(null);
  const [gone, setGone] = useState(false);

  // get the latest details, in case the booking changed after the notification
  useFocusEffect(useCallback(() => {
    setLive(null);
    setGone(false);
    if (!p.id || p.status === 'Cancelled') return;
    api.get('/bookings').then(r => {
      const found = r.data.data.find((b: any) => b.documentId === p.id);
      if (found) setLive(found);
      else setGone(true);
    }).catch(() => {});
  }, [p.id, p.status]));

  const hotelId = live?.hotel?.documentId ?? p.hotelId;
  const hotel = useHotels(st => st.items.find(h => h.documentId === hotelId || h.name === p.hotel));

  const cancelled = gone || p.status === 'Cancelled';
  const status = cancelled ? 'Cancelled' : p.status;
  const color = cancelled ? colors.danger : colors.primary;

  const checkIn = live?.checkIn ?? p.checkIn;
  const checkOut = live?.checkOut ?? p.checkOut;
  const guests = Number(live?.guests ?? p.guests ?? 0);
  const total = Number(live?.totalPrice ?? p.total ?? 0);
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const days = checkIn ? nightsBetween(iso(new Date()), checkIn) : -1;

  const extra = Math.max(0, guests - INCLUDED_GUESTS) * EXTRA_GUEST_FEE * nights;
  const showExtra = extra > 0 && hotel != null && total === hotel.price * nights + extra;

  const directions = () => {
    if (!hotel) return;
    const place = hotel.latitude != null && hotel.longitude != null
      ? `${hotel.latitude},${hotel.longitude}`
      : encodeURIComponent(`${hotel.name}, ${hotel.city}`);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${place}`);
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: 40 }}>
      <View style={[s.card, { alignItems: 'center' }]}>
        <Ionicons name={cancelled ? 'close-circle' : 'checkmark-circle'} size={64} color={color} />
        <Text style={[s.title, { color }]}>Booking {status}</Text>
        {!cancelled && days >= 0 ? (
          <Text style={s.muted}>
            {days === 0 ? 'Check-in is today' : `Check-in in ${days} day(s)`}
          </Text>
        ) : null}
      </View>

      <View style={s.card}>
        {hotel ? <Image source={{ uri: imageUrl(hotel) }} contentFit="cover" style={s.photo} /> : null}
        <Text style={s.heading}>{p.hotel ?? hotel?.name}</Text>
        {hotel ? <Text style={s.muted}><Ionicons name="location-outline" /> {hotel.city}</Text> : null}
      </View>

      {checkIn ? (
        <View style={s.card}>
          <Text style={s.heading}>Stay details</Text>
          <Row label="Check-in" value={longDate(checkIn)} />
          <Row label="Check-out" value={longDate(checkOut)} />
          <Row label="Nights" value={String(nights)} />
          {guests ? <Row label="Guests" value={String(guests)} /> : null}
        </View>
      ) : null}

      {total ? (
        <View style={s.card}>
          <Text style={s.heading}>Price details</Text>
          {showExtra ? (
            <>
              <Row label="Room charge" value={`₹${total - extra}`} />
              <Row label="Extra guest charge" value={`₹${extra}`} />
            </>
          ) : null}
          <Row label={cancelled ? 'Booking amount' : 'Total'} value={`₹${total}`} />
        </View>
      ) : null}

      {p.id ? (
        <View style={s.card}>
          <Row label="Booking ID" value={p.id} />
        </View>
      ) : null}

      {hotel ? <Button title="Directions" icon="navigate-outline" onPress={directions} /> : null}
      {live && !cancelled && live.checkOut > iso(new Date()) ? (
        <Button title="Edit booking" icon="create-outline"
          onPress={() => router.push({ pathname: '/booking', params: {
            id: p.id, hotelId, checkIn, checkOut, guests: String(guests),
          } })} />
      ) : null}
      {cancelled && hotel ? (
        <Button title="Book again" icon="refresh-outline"
          onPress={() => router.push({ pathname: '/hotel/[id]', params: { id: hotel.documentId } })} />
      ) : null}
      <Button title="View all bookings" icon="calendar-outline" onPress={() => router.dismissTo('/bookings')} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: spacing.md, gap: spacing.sm },
  title: { fontFamily: family.bold, fontSize: font.title },
  heading: { fontFamily: family.bold, fontSize: font.body, color: colors.text },
  muted: { fontFamily: family.regular, fontSize: font.small, color: colors.muted },
  value: { flex: 1, textAlign: 'right', fontFamily: family.bold, fontSize: font.small, color: colors.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  photo: { width: '100%', height: 170, borderRadius: 12, backgroundColor: colors.soft },
});