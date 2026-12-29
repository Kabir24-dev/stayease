import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Location from "expo-location";
import { router, useFocusEffect } from "expo-router";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { Hotel, imageUrl, useHotels } from "../../../../store/hotels";
import { loadProfile, useProfile } from "../../../../store/profile";
import { useSearch } from "../../../../store/search";
import { colors, family, font, spacing } from "../../../../theme";
import { km } from "../../../../utils/booking";

type Coords = { latitude: number; longitude: number };

const filters = ["All", "Low price", "High price", "Nearby"];
const open = (id: string) => router.push({ pathname: "/hotel/[id]", params: { id } });

const away = (here: Coords | null, h: Hotel) =>
  here && h.latitude != null && h.longitude != null
    ? km(here.latitude, here.longitude, h.latitude, h.longitude)
    : 99999;

const HotelRow = memo(function HotelRow({ item, distance }: { item: Hotel; distance: string }) {
  return (
    <Pressable style={s.row} onPress={() => open(item.documentId)}>
      <Image source={{ uri: imageUrl(item) }} recyclingKey={item.documentId}
        contentFit="cover" style={s.thumb} />
      <View style={{ flex: 1, justifyContent: "center", gap: 2 }}>
        <Text style={s.name}>{item.name}</Text>
        <Text style={{ color: colors.muted }}>
          <Ionicons name="location-outline" /> {item.city}{distance}
        </Text>
        <Text style={s.price}>₹{item.price} / night</Text>
      </View>
    </Pressable>
  );
});

function Counter({ icon, label, onMinus, onPlus }: {
  icon: "moon-outline" | "people-outline"; label: string; onMinus: () => void; onPlus: () => void;
}) {
  return (
    <View style={s.line}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={s.lineText}>{label}</Text>
      <Pressable onPress={onMinus} hitSlop={8}>
        <Ionicons name="remove-circle-outline" size={28} color={colors.primary} />
      </Pressable>
      <Pressable onPress={onPlus} hitSlop={8}>
        <Ionicons name="add-circle-outline" size={28} color={colors.primary} />
      </Pressable>
    </View>
  );
}

export default function Home() {
  const { items, page, pageCount, loading, error, fetch } = useHotels();
  const { start, nights, guests, set } = useSearch();
  const user = useProfile();
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [filter, setFilter] = useState("All");
  const [here, setHere] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);
  const latest = useRef("All");
  const keyboardHeight = useKeyboardState((k) => (k.isVisible ? k.height : 0));
  const query = search.trim().toLowerCase();

  useFocusEffect(useCallback(() => {
    fetch();
    loadProfile();
  }, [fetch]));

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetch(), loadProfile()]);
    } finally {
      setRefreshing(false);
    }
  };

  const choose = async (name: string) => {
    latest.current = name;
    if (name !== "Nearby") return setFilter(name);
    if (busy.current) return;

    busy.current = true;
    setLocating(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        return Alert.alert("Location is off", "Allow location to see nearby hotels.", [
          { text: "Not now", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ]);
      }
      const position =
        (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 })) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      setHere(position.coords);
      if (latest.current === "Nearby") setFilter("Nearby");
    } catch {
      Alert.alert("Turn on your phone location");
    } finally {
      busy.current = false;
      setLocating(false);
    }
  };

  const list = useMemo(() => {
    const result = items.filter(
      (h) => `${h.name} ${h.city}`.toLowerCase().includes(query) && (!city || h.city === city),
    );
    if (filter === "Low price") result.sort((a, b) => a.price - b.price);
    if (filter === "High price") result.sort((a, b) => b.price - a.price);
    if (filter === "Nearby") result.sort((a, b) => away(here, a) - away(here, b));
    return result;
  }, [items, query, city, filter, here]);

  const deals = useMemo(() => [...items].sort((a, b) => a.price - b.price).slice(0, 3), [items]);
  const cities = useMemo(() => [...new Map(items.map((h) => [h.city, h])).values()], [items]);

  const renderItem = useCallback(({ item }: { item: Hotel }) => (
    <HotelRow item={item}
      distance={filter === "Nearby" && item.latitude != null ? ` · ${away(here, item).toFixed(1)} km` : ""} />
  ), [filter, here]);

  const header = (
    <View>
      <View style={s.hero}>
        <View style={s.greeting}>
          <View style={{ flex: 1 }}>
            <Text style={s.hello}>Hello, {user.username || "Guest"}</Text>
            <Text style={s.headline}>Where to next?</Text>
          </View>
          <Pressable onPress={() => router.push("/profile")} style={s.avatar}>
            {user.avatar
              ? <Image source={{ uri: user.avatar }} style={s.avatarImage} contentFit="cover"
                  cachePolicy="memory-disk" />
              : <Ionicons name="person" size={24} color={colors.primary} />}
          </Pressable>
        </View>
        <View style={s.search}>
          <Ionicons name="search" size={20} color={colors.primary} />
          <TextInput value={search} placeholder="Search city or hotel" returnKeyType="search"
            onChangeText={(text) => { setSearch(text); setCity(""); }}
            placeholderTextColor={colors.muted} style={s.input} />
          {search ? (
            <Pressable onPress={() => setSearch("")} hitSlop={10}>
              <Ionicons name="close-circle" size={20} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={s.body}>
        {!query ? (
          <View style={s.trip}>
            <Pressable style={s.line} onPress={() => set({ start: start ? 0 : 1 })}>
              <Ionicons name="calendar-outline" size={20} color={colors.primary} />
              <Text style={s.lineText}>Check-in: {start ? "Tomorrow" : "Today"}</Text>
              <Ionicons name="swap-horizontal" size={22} color={colors.primary} />
            </Pressable>
            <Counter icon="moon-outline" label={`${nights} night(s)`}
              onMinus={() => set({ nights: Math.max(1, nights - 1) })}
              onPlus={() => set({ nights: Math.min(5, nights + 1) })} />
            <Counter icon="people-outline" label={`${guests} guest(s)`}
              onMinus={() => set({ guests: Math.max(1, guests - 1) })}
              onPlus={() => set({ guests: Math.min(4, guests + 1) })} />
          </View>
        ) : null}

        {!query ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.md }}>
            {cities.map((h) => (
              <Pressable key={h.city} style={{ alignItems: "center", gap: 4 }}
                onPress={() => setCity(city === h.city ? "" : h.city)}>
                <Image source={{ uri: imageUrl(h) }} contentFit="cover"
                  style={[s.circle, city === h.city && { borderWidth: 3, borderColor: colors.accent }]} />
                <Text style={{ color: colors.text, fontSize: font.small }}>{h.city}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <View style={s.chips}>
          {filters.map((f) => (
            <Pressable key={f} onPress={() => choose(f)}
              style={({ pressed }) => [
                s.chip,
                filter === f && { backgroundColor: colors.primary },
                pressed && { opacity: 0.5 },
              ]}>
              {f === "Nearby" && locating
                ? <ActivityIndicator size="small" color={colors.accent} />
                : <Text style={{ color: filter === f ? colors.card : colors.primary }}>{f}</Text>}
            </Pressable>
          ))}
        </View>

        {!query && !city && deals.length ? (
          <>
            <Text style={s.section}>Best deals</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.md }}>
              {deals.map((h) => (
                <Pressable key={h.documentId} onPress={() => open(h.documentId)} style={s.deal}>
                  <Image source={{ uri: imageUrl(h) }} contentFit="cover" style={s.dealImage} />
                  <Text style={s.badge}>₹{h.price}</Text>
                  <Text style={s.name} numberOfLines={1}>{h.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}

        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        <Text style={s.section}>{query ? "Search results" : "All stays"}</Text>
      </View>
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={list}
      keyExtractor={(h) => h.documentId}
      renderItem={renderItem}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={7}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: keyboardHeight }}
      ListHeaderComponent={header}
      ListEmptyComponent={!loading ? <Text style={{ textAlign: "center" }}>No hotels found</Text> : undefined}
      refreshing={refreshing}
      onRefresh={refresh}
      onEndReached={() => { if (!loading && page < pageCount) fetch(page + 1); }}
    />
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: colors.primary, padding: spacing.md, gap: spacing.md, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  greeting: { flexDirection: "row", alignItems: "center" },
  hello: { color: colors.soft, fontFamily: family.regular },
  headline: { color: colors.card, fontFamily: family.bold, fontSize: 20 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarImage: { width: 46, height: 46 },
  search: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.card, borderRadius: 30, paddingHorizontal: spacing.md },
  input: { flex: 1, paddingVertical: 12, color: colors.text },
  body: { padding: spacing.md, gap: spacing.md },
  trip: { backgroundColor: colors.card, borderRadius: 16, padding: spacing.md, gap: spacing.md },
  line: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  lineText: { flex: 1, color: colors.text, fontFamily: family.regular },
  circle: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.soft },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: { borderWidth: 1, borderColor: colors.primary, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  section: { fontFamily: family.bold, fontSize: font.body, color: colors.text },
  deal: { width: 200, gap: 4 },
  dealImage: { width: 200, height: 120, borderRadius: 16, backgroundColor: colors.soft },
  badge: { position: "absolute", top: 8, right: 8, backgroundColor: colors.accent, color: colors.text, fontFamily: family.bold, paddingHorizontal: 8, borderRadius: 8, overflow: "hidden" },
  name: { fontFamily: family.bold, color: colors.text },
  price: { fontFamily: family.bold, color: colors.primary },
  row: { flexDirection: "row", gap: spacing.md, backgroundColor: colors.card, borderRadius: 16, padding: spacing.sm, marginHorizontal: spacing.md, marginBottom: spacing.sm },
  thumb: { width: 96, height: 86, borderRadius: 12, backgroundColor: colors.soft },
});