import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, family, font, spacing } from '../theme';
import Button from './Button';

type Props = { value: string; editable: boolean; onChange: (value: string) => void };

const toDate = (s: string) => {
  const [d, m, y] = s.split('-').map(Number);
  return y ? new Date(y, m - 1, d) : new Date(2000, 0, 1);
};
const toText = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;

export default function DateField({ value, editable, onChange }: Props) {
  const [show, setShow] = useState(false);

  return (
    <View>
      <Pressable style={s.row} disabled={!editable} onPress={() => setShow(true)}>
        <Ionicons name="gift-outline" size={20} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={s.label}>Birthday</Text>
          <Text style={[s.value, editable && s.line, !value && { color: colors.muted }]}>
            {value || 'Not added'}
          </Text>
        </View>
        {editable ? <Ionicons name="calendar-outline" size={20} color={colors.primary} /> : null}
      </Pressable>

      {show && editable ? (
        <View>
          <DateTimePicker
            value={toDate(value)}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            presentation="dialog"
            minimumDate={new Date(1900, 0, 1)}
            maximumDate={new Date()}
            onValueChange={(_, date) => {
              if (Platform.OS === 'android') setShow(false);
              onChange(toText(date));
            }}
            onDismiss={() => setShow(false)}
          />
          {Platform.OS === 'ios' ? <Button title="Done" onPress={() => setShow(false)} /> : null}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  label: { fontFamily: family.regular, fontSize: font.small, color: colors.muted },
  value: { paddingVertical: 6, color: colors.text, fontFamily: family.regular },
  line: { borderBottomWidth: 1, borderColor: colors.border },
});