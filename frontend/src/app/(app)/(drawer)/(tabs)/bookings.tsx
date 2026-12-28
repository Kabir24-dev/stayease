import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Button from '../../../../components/Button';
import { api, errorText } from '../../../../services/api';
import { bookingCancelled } from '../../../../services/notifications';
import { imageUrl, useHotels } from '../../../../store/hotels';
import { colors, family, font, spacing } from '../../../../theme';
import { EXTRA_GUEST_FEE, INCLUDED_GUESTS, iso, nightsBetween, parse } from '../../../../utils/booking';

const tabs = ['Upcoming', 'Completed', 'Cancelled'] as const;

const format = (d: string, o: Intl.DateTimeFormatOptions) => parse(d).toLocaleDateString('en-IN', o);
const short = (d: string) => format(d, { weekday: 'short', day: 'numeric', month: 'short' });

const countdown = (today: string, checkIn: string) => {
  const days = nightsBetween(today, checkIn);
  if (days < 0) return "You're staying now";
  if (days === 0) return 'Check-in today';
  if (days === 1) return 'Check-in tomorrow';
  return `Check-in in ${days} days`;
};

export default function Bookings() {
  const hotels = useHotels(st => st.items);
  const [items, setItems] = useState<any[]>([]);
  const [tab, setTab] = useState<(typeof tabs)[number]>('Upcoming');
  const [openId, setOpenId] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get('/bookings');
      setItems(r.data.data);
    } catch (e) {
      Alert.alert('Error', errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const today = iso(new Date());
  const upcoming = items.filter(b => !b.cancelled && b.checkOut > today);
  const completed = items.filter(b => !b.cancelled && b.checkOut <= today).reverse();
  const cancelled = items.filter(b => b.cancelled).reverse();

  const counts = {
    Upcoming: upcoming.length,
    Completed: completed.length,
    Cancelled: cancelled.length,
  };
  const list = tab === 'Upcoming' ? upcoming : tab === 'Completed' ? completed : cancelled;
  const next = tab === 'Upcoming' ? upcoming[0] : undefined;
  const findHotel = (b: any) => hotels.find(h => h.documentId === b.hotel?.documentId);
  const nextHotel = next ? findHotel(next) : undefined;

  const cancel = (item: any) => Alert.alert('Cancel booking?', 'This cannot be undone.', [
    { text: 'No' },
    {
      text: 'Yes',
      onPress: async () => {
        try {
          await api.delete(`/bookings/${item.documentId}`);
        } catch (e: any) {
          // 404 means it is already gone, so just refresh
          if (e.response?.status !== 404) return Alert.alert('Error', errorText(e));
          return load();
        }
        await load();
        await bookingCancelled(item.documentId, item.hotel?.name ?? 'your hotel')
          .catch(e => console.log('REMINDER ERROR', e.message));
      },
    },
  ]);

  const edit = (item: any) => router.push({ pathname: '/booking', params: {
    id: item.documentId, hotelId: item.hotel.documentId,
    checkIn: item.checkIn, checkOut: item.checkOut, guests: String(item.guests),
  } });

  const directions = (hotel: any) => {
    const place = hotel.latitude != null && hotel.longitude != null
      ? `${hotel.latitude},${hotel.longitude}`
      : encodeURIComponent(`${hotel.name}, ${hotel.city}`);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${place}`);
  };

  const header = (
    <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
      <Text style={s.title}>My Trips</Text>
      <View style={s.chips}>
        {tabs.map(t => (
          <Pressable key={t} onPress={() => { setTab(t); setOpenId(''); }}
            style={[s.chip, tab === t && { backgroundColor: colors.primary }]}>
            <Text style={[s.chipText, tab === t && { color: colors.card }]}>
              {t} ({counts[t]})
            </Text>
          </Pressable>
        ))}
      </View>

      {next ? (
        <Pressable style={s.banner} onPress={() => setOpenId(next.documentId)}>
          <Image source={{ uri: nextHotel ? imageUrl(nextHotel) : undefined }}
            contentFit="cover" style={s.bannerImage} />
          <View style={s.bannerText}>
            <Text style={s.countdown}>{countdown(today, next.checkIn)}</Text>
            <Text style={s.bannerName} numberOfLines={1}>{next.hotel?.name ?? 'Your stay'}</Text>
            <Text style={s.bannerDate}>{short(next.checkIn)} to {short(next.checkOut)}</Text>
          </View>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={list}
      keyExtractor={b => b.documentId}
      contentContainerStyle={{ padding: spacing.md }}
      ListHeaderComponent={header}
      refreshing={refreshing}
      onRefresh={refresh}
      ListEmptyComponent={loading ? <ActivityIndicator color={colors.primary} /> : (
        <View style={s.empty}>
          <View style={s.emptyIcon}>
            <Ionicons name="ticket-outline" size={60} color={colors.primary} />
          </View>
          <Text style={s.name}>No {tab.toLowerCase()} trips</Text>
          {tab === 'Upcoming' ? (
            <Button title="Explore hotels" icon="search" onPress={() => router.navigate('/')} />
          ) : null}
        </View>
      )}
      renderItem={({ item }) => {
        const hotel = findHotel(item) ?? item.hotel;
        const isCancelled = Boolean(item.cancelled);
        const done = !isCancelled && item.checkOut <= today;
        const expanded = openId === item.documentId;
        const nights = nightsBetween(item.checkIn, item.checkOut);
        const extraGuests = Math.max(0, item.guests - INCLUDED_GUESTS);
        const extraCost = extraGuests * EXTRA_GUEST_FEE * nights;
        // older bookings have no extra charge, so only split when the total includes it
        const showExtra = extraCost > 0 && hotel != null &&
          item.totalPrice === hotel.price * nights + extraCost;

        return (
          <View style={s.ticket}>
            <Pressable onPress={() => setOpenId(expanded ? '' : item.documentId)}>
              <View style={s.top}>
                <View style={[
                  s.dateBlock,
                  done && { backgroundColor: colors.muted },
                  isCancelled && { backgroundColor: colors.danger },
                ]}>
                  <Text style={s.day}>{format(item.checkIn, { day: 'numeric' })}</Text>
                  <Text style={s.month}>{format(item.checkIn, { month: 'short' })}</Text>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={s.name}>{item.hotel?.name ?? 'Hotel no longer available'}</Text>
                  <Text style={s.muted}>
                    <Ionicons name="location-outline" /> {hotel?.city ?? ''}
                  </Text>
                  <Text style={s.muted}>{nights} night(s) · {item.guests} guest(s)</Text>
                </View>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.primary} />
              </View>

              <View style={s.tear}>
                <View style={[s.notch, { marginLeft: -10 }]} />
                <View style={s.dashes}>
                  {Array.from({ length: 22 }, (_, i) => <View key={i} style={s.dash} />)}
                </View>
                <View style={[s.notch, { marginRight: -10 }]} />
              </View>

              <View style={s.bottom}>
                <Text style={[
                  s.price,
                  isCancelled && { color: colors.muted, textDecorationLine: 'line-through' },
                ]}>
                  ₹{item.totalPrice}
                </Text>
                <Text style={[
                  s.status,
                  done && { color: colors.muted },
                  isCancelled && { color: colors.danger },
                ]}>
                  {isCancelled
                    ? 'Cancelled'
                    : done
                    ? 'Completed'
                    : item.checkIn <= today
                    ? 'Staying now'
                    : 'Confirmed'}
                </Text>
              </View>
            </Pressable>

            {expanded ? (
              <View style={s.details}>
                <Text style={s.muted}>Check-in: {short(item.checkIn)}</Text>
                <Text style={s.muted}>Check-out: {short(item.checkOut)}</Text>
                {showExtra ? (
                  <>
                    <Text style={s.muted}>Room: ₹{hotel.price * nights}</Text>
                    <Text style={s.muted}>Extra guest charge: ₹{extraCost}</Text>
                  </>
                ) : null}
                {item.hotel ? (
                  <Button title="Directions" icon="navigate-outline" onPress={() => directions(hotel)} />
                ) : null}
                {!done && !isCancelled && item.hotel ? (
                  <Button title="Edit" icon="create-outline" onPress={() => edit(item)} />
                ) : null}
                {!done && !isCancelled ? (
                  <Pressable style={s.cancel} onPress={() => cancel(item)}>
                    <Text style={s.cancelText}>Cancel booking</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  title: { fontFamily: family.bold, fontSize: 24, color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { borderWidth: 1, borderColor: colors.primary, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { fontFamily: family.bold, color: colors.primary },
  banner: { height: 200, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.soft },
  bannerImage: { width: '100%', height: '100%' },
  bannerText: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.primary, opacity: 0.92, padding: spacing.md },
  countdown: { fontFamily: family.bold, color: colors.accent },
  bannerName: { fontFamily: family.bold, fontSize: 18, color: colors.card },
  bannerDate: { fontFamily: family.regular, fontSize: font.small, color: colors.card },
  ticket: { backgroundColor: colors.card, borderRadius: 16, marginBottom: spacing.md, elevation: 3 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  dateBlock: { width: 64, height: 72, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  day: { fontFamily: family.bold, fontSize: 26, color: colors.accent },
  month: { fontFamily: family.regular, color: colors.card },
  name: { fontFamily: family.bold, fontSize: font.body, color: colors.text },
  muted: { fontFamily: family.regular, fontSize: font.small, color: colors.muted },
  tear: { flexDirection: 'row', alignItems: 'center' },
  notch: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.background },
  dashes: { flex: 1, flexDirection: 'row', justifyContent: 'space-evenly' },
  dash: { width: 6, height: 2, backgroundColor: colors.border },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.md, paddingBottom: spacing.md, paddingTop: 4 },
  price: { fontFamily: family.bold, fontSize: 20, color: colors.primary },
  status: { fontFamily: family.bold, fontSize: font.small, color: colors.primary, backgroundColor: colors.soft, borderRadius: 10, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4 },
  details: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },
  cancel: { alignItems: 'center', borderWidth: 1, borderColor: colors.danger, borderRadius: 12, paddingVertical: 10 },
  cancelText: { fontFamily: family.bold, color: colors.danger },
  empty: { alignItems: 'center', gap: 12, marginTop: 50 },
  emptyIcon: { backgroundColor: colors.soft, borderRadius: 60, padding: 24 },
});
