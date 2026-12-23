import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Button from '../../../../components/Button';
import { api, errorText } from '../../../../services/api';
import { Hotel, imageUrl, useHotels } from '../../../../store/hotels';
import { useWishlist } from '../../../../store/wishlist';
import { colors, family, font, spacing } from '../../../../theme';

const sorts = ['Recent', 'Low price', 'High price'];

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, on && { backgroundColor: colors.primary }]}>
      <Text style={[s.chipText, on && { color: colors.card }]}>{label}</Text>
    </Pressable>
  );
}

export default function Saved() {
  const items = useHotels(st => st.items);
  const { ids, toggle, restore } = useWishlist();
  const [fetched, setFetched] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sort, setSort] = useState('Recent');
  const [city, setCity] = useState('All');
  const [removed, setRemoved] = useState<{ id: string; index: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { width } = useWindowDimensions();
  const cardWidth = (width - spacing.md * 3) / 2;
  const key = ids.join(',');

  const load = useCallback(async () => {
    if (!key) return;
    setLoading(true);
    try {
      const r = await api.get('/hotels', {
        params: {
          filters: { documentId: { $in: key.split(',') } },
          populate: 'image',
          pagination: { pageSize: 100 },
        },
      });
      const fresh: Hotel[] = r.data.data;
      setFetched(old => [...old.filter(o => !fresh.some(f => f.documentId === o.documentId)), ...fresh]);
      setError('');
    } catch (e) {
      setError(String(errorText(e)));
    } finally {
      setLoading(false);
    }
  }, [key]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => () => clearTimeout(timer.current), []);

  const known = new Map([...items, ...fetched].map(h => [h.documentId, h]));
  const saved = ids.map(id => known.get(id)).filter((h): h is Hotel => !!h).reverse();
  const cities = [...new Set(saved.map(h => h.city))];
  const activeCity = cities.includes(city) ? city : 'All';
  const list = saved.filter(h => activeCity === 'All' || h.city === activeCity);
  if (sort === 'Low price') list.sort((a, b) => a.price - b.price);
  if (sort === 'High price') list.sort((a, b) => b.price - a.price);

  const remove = (id: string) => {
    setRemoved({ id, index: ids.indexOf(id) });
    toggle(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setRemoved(null), 4000);
  };

  const undo = () => {
    if (removed) restore(removed.id, removed.index);
    clearTimeout(timer.current);
    setRemoved(null);
  };

  // the details and booking screens look hotels up in the hotel store
  const go = (hotel: Hotel, book: boolean) => {
    const id = hotel.documentId;
    if (!items.some(h => h.documentId === id)) {
      useHotels.setState({ items: [...items, hotel] });
    }
    if (book) router.push({ pathname: '/booking', params: { hotelId: id } });
    else router.push({ pathname: '/hotel/[id]', params: { id } });
  };

  const header = (
    <View style={{ gap: spacing.sm, marginBottom: spacing.md }}>
      <View>
        <Text style={s.title}>My Wishlist</Text>
        <Text style={s.muted}>{saved.length} saved stay(s)</Text>
      </View>
      {saved.length ? (
        <>
          <View style={s.chips}>
            {sorts.map(x => <Chip key={x} label={x} on={sort === x} onPress={() => setSort(x)} />)}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm }}>
            {['All', ...cities].map(c => (
              <Chip key={c} label={c} on={activeCity === c} onPress={() => setCity(c)} />
            ))}
          </ScrollView>
        </>
      ) : null}
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={list}
        numColumns={2}
        keyExtractor={h => h.documentId}
        columnWrapperStyle={{ gap: spacing.md }}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 80, gap: spacing.md }}
        ListHeaderComponent={header}
        ListEmptyComponent={loading ? <ActivityIndicator color={colors.primary} /> : (
          <View style={s.empty}>
            <View style={s.emptyIcon}>
              <Ionicons name="heart-outline" size={60} color={colors.primary} />
            </View>
            <Text style={s.name}>No saved hotels yet</Text>
            <Button title="Explore hotels" icon="search" onPress={() => router.navigate('/')} />
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable style={[s.card, { width: cardWidth }]} onPress={() => go(item, false)}>
            <View>
              <Image source={{ uri: imageUrl(item) }} contentFit="cover" style={s.photo} />
              <Pressable style={s.heart} hitSlop={8} onPress={() => remove(item.documentId)}>
                <Ionicons name="heart" size={20} color={colors.danger} />
              </Pressable>
              <Text style={s.tag}>₹{item.price}</Text>
            </View>
            <View style={s.body}>
              <Text style={s.name} numberOfLines={1}>{item.name}</Text>
              <Text style={s.muted} numberOfLines={1}>
                <Ionicons name="location-outline" /> {item.city}
              </Text>
              <Pressable style={s.book} onPress={() => go(item, true)}>
                <Text style={s.bookText}>Book</Text>
              </Pressable>
            </View>
          </Pressable>
        )}
      />

      {removed ? (
        <View style={s.undo}>
          <Text style={{ color: colors.card }}>Removed from wishlist</Text>
          <Pressable onPress={undo} hitSlop={10}>
            <Text style={s.undoText}>Undo</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontFamily: family.bold, fontSize: 24, color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { borderWidth: 1, borderColor: colors.primary, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontFamily: family.bold, fontSize: font.small, color: colors.primary },
  card: { backgroundColor: colors.card, borderRadius: 16, overflow: 'hidden', elevation: 3 },
  photo: { width: '100%', height: 190, backgroundColor: colors.soft },
  heart: { position: 'absolute', top: 8, right: 8, backgroundColor: colors.card, borderRadius: 18, padding: 7 },
  tag: { position: 'absolute', left: 8, bottom: 8, backgroundColor: colors.accent, color: colors.text, fontFamily: family.bold, borderRadius: 8, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3 },
  body: { padding: spacing.sm, gap: 4 },
  name: { fontFamily: family.bold, fontSize: font.body, color: colors.text },
  muted: { fontFamily: family.regular, fontSize: font.small, color: colors.muted },
  book: { alignItems: 'center', backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 8, marginTop: 4 },
  bookText: { fontFamily: family.bold, color: colors.card },
  empty: { alignItems: 'center', gap: 12, marginTop: 50 },
  emptyIcon: { backgroundColor: colors.soft, borderRadius: 60, padding: 24 },
  undo: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md, flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.text, borderRadius: 12, padding: spacing.md },
  undoText: { fontFamily: family.bold, color: colors.accent },
});