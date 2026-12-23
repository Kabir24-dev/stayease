import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useForm, useWatch } from "react-hook-form";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "../../components/Button";
import { bookingSchema } from "../../schemas/booking";
import { api, errorText } from "../../services/api";
import { bookingSaved } from "../../services/notifications";
import { imageUrl, useHotels } from "../../store/hotels";
import { useSearch } from "../../store/search";
import { colors, family, font, spacing } from "../../theme";
import {
  addDays,
  EXTRA_GUEST_FEE,
  INCLUDED_GUESTS,
  iso,
  nightsBetween,
  parse,
  stayPrice,
} from "../../utils/booking";

const show = (d: string, o: Intl.DateTimeFormatOptions) =>
  parse(d).toLocaleDateString("en-IN", o);

function Arrow({
  name,
  onPress,
}: {
  name: "remove" | "add";
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={s.arrow} hitSlop={8}>
      <Ionicons name={name} size={18} color={colors.primary} />
    </Pressable>
  );
}

function DateTile({
  label,
  date,
  onChange,
}: {
  label: string;
  date: string;
  onChange: (n: number) => void;
}) {
  return (
    <View style={s.tile}>
      <Text style={s.muted}>{label}</Text>
      <Text style={s.date}>
        {show(date, { day: "numeric", month: "short" })}
      </Text>
      <Text style={s.muted}>{show(date, { weekday: "long" })}</Text>
      <View style={s.arrows}>
        <Arrow name="remove" onPress={() => onChange(-1)} />
        <Arrow name="add" onPress={() => onChange(1)} />
      </View>
    </View>
  );
}

export default function BookingForm() {
  const p = useLocalSearchParams<Record<string, string>>();
  const hotel = useHotels((st) =>
    st.items.find((h) => h.documentId === p.hotelId),
  );
  const bottom = useSafeAreaInsets().bottom;
  const { start, nights: stay, guests: people } = useSearch();
  const first = addDays(iso(new Date()), start);
  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      checkIn: p.checkIn ?? first,
      checkOut: p.checkOut ?? addDays(first, stay),
      guests: p.guests ?? String(people),
    },
  });
  const { checkIn = "", checkOut = "", guests = "1" } = useWatch({ control });
  const nights = nightsBetween(checkIn, checkOut);
  const price = hotel?.price ?? 0;
  const extra = Math.max(0, Number(guests) - INCLUDED_GUESTS);
  const total = stayPrice(price, nights, Number(guests));

  const moveCheckIn = (n: number) => {
    const next = addDays(checkIn, n);
    if (next < iso(new Date())) return;
    setValue("checkIn", next);
    setValue("checkOut", addDays(next, nights));
  };

  const save = handleSubmit(async (v) => {
    const data = { ...v, guests: Number(v.guests), hotel: p.hotelId };
    try {
      const res = p.id
        ? await api.put(`/bookings/${p.id}`, { data })
        : await api.post("/bookings", { data });
      await bookingSaved(
        res.data.data.documentId,
        hotel?.name ?? "your hotel",
        v.checkIn,
        v.checkOut,
        Boolean(p.id),
      ).catch(() => {});
      router.dismissTo("/bookings");
    } catch (e) {
      Alert.alert("Could not save", errorText(e));
    }
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
      >
        <View style={s.card}>
          <Image
            source={{ uri: hotel ? imageUrl(hotel) : undefined }}
            contentFit="cover"
            style={s.photo}
          />
          <Text style={s.title}>{hotel?.name}</Text>
          <Text style={s.muted}>
            <Ionicons name="location" /> {hotel?.city}
          </Text>
        </View>

        <Text style={s.heading}>Your stay · {nights} night(s)</Text>
        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <DateTile label="CHECK-IN" date={checkIn} onChange={moveCheckIn} />
          <DateTile
            label="CHECK-OUT"
            date={checkOut}
            onChange={(n) => {
              if (nights + n >= 1) setValue("checkOut", addDays(checkOut, n));
            }}
          />
        </View>

        <Text style={s.heading}>Guests</Text>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          {["1", "2", "3", "4"].map((g) => {
            const on = g === guests;
            return (
              <Pressable
                key={g}
                onPress={() => setValue("guests", g)}
                style={[s.guest, on && { backgroundColor: colors.primary }]}
              >
                <Ionicons
                  name={g === "1" ? "person" : "people"}
                  size={20}
                  color={on ? colors.card : colors.primary}
                />
                <Text
                  style={{
                    color: on ? colors.card : colors.primary,
                    fontFamily: family.bold,
                  }}
                >
                  {g}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={s.muted}>
          Up to {INCLUDED_GUESTS} guests included. ₹{EXTRA_GUEST_FEE} per extra
          guest per night.
        </Text>

        <View style={s.card}>
          <Text style={s.heading}>Price details</Text>
          <View style={s.line}>
            <Text style={s.muted}>
              ₹{price} × {nights} night(s)
            </Text>
            <Text style={s.heading}>₹{price * nights}</Text>
          </View>
          {extra > 0 ? (
            <View style={s.line}>
              <Text style={s.muted}>
                {extra} extra guest × ₹{EXTRA_GUEST_FEE} × {nights} night(s)
              </Text>
              <Text style={s.heading}>₹{extra * EXTRA_GUEST_FEE * nights}</Text>
            </View>
          ) : null}
          <Text style={s.muted}>
            <Ionicons name="wallet-outline" /> Online payment is not included
            yet
          </Text>
        </View>
      </ScrollView>

      <View style={[s.bar, { paddingBottom: bottom + spacing.sm }]}>
        <View>
          <Text style={s.muted}>Total</Text>
          <Text style={s.title}>₹{total}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title={p.id ? "Update" : "Confirm"}
            icon="checkmark-circle-outline"
            loading={isSubmitting}
            onPress={save}
          />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.md,
    gap: spacing.sm,
  },
  photo: {
    width: "100%",
    height: 160,
    borderRadius: 12,
    backgroundColor: colors.soft,
  },
  title: { fontFamily: family.bold, fontSize: 20, color: colors.text },
  heading: { fontFamily: family.bold, fontSize: font.body, color: colors.text },
  muted: {
    fontFamily: family.regular,
    fontSize: font.small,
    color: colors.muted,
  },
  tile: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.md,
    alignItems: "center",
  },
  date: {
    fontFamily: family.bold,
    fontSize: font.title,
    color: colors.primary,
  },
  arrows: { flexDirection: "row", gap: spacing.lg, marginTop: spacing.sm },
  arrow: { backgroundColor: colors.soft, borderRadius: 20, padding: 8 },
  guest: {
    flex: 1,
    alignItems: "center",
    backgroundColor: colors.soft,
    borderRadius: 12,
    paddingVertical: 10,
  },
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
});
