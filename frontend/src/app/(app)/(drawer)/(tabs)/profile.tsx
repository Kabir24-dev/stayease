import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { ComponentProps, useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Switch, Text, TextInput, TextInputProps, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Button from '../../../../components/Button';
import DateField from '../../../../components/DateField';
import { useAuth } from '../../../../context/AuthContext';
import { api, errorText } from '../../../../services/api';
import { notify } from '../../../../services/notifications';
import { useWishlist } from '../../../../store/wishlist';
import { colors, family, font, spacing } from '../../../../theme';
import { iso } from '../../../../utils/booking';

type Icon = ComponentProps<typeof Ionicons>['name'];

const blank = { username: '', email: '', phone: '', birthday: '', avatar: '' };
const clean = (d: any) => ({
  username: d.username ?? '', email: d.email ?? '', phone: d.phone ?? '',
  birthday: d.birthday ?? '', avatar: d.avatar ?? '',
});

const findProblem = (f: typeof blank) => {
  if (f.username.trim().length < 3) return 'Name needs at least 3 characters';
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return 'Enter a valid email';
  if (f.phone && !/^\+?\d{10,13}$/.test(f.phone)) return 'Enter a valid phone number';
  return '';
};

function Field({ icon, label, ...rest }: TextInputProps & { icon: Icon; label: string }) {
  return (
    <View style={s.field}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Text style={s.muted}>{label}</Text>
        <TextInput style={[s.input, rest.editable !== false && s.inputOn]}
          placeholder="Not added" placeholderTextColor={colors.muted} {...rest} />
      </View>
    </View>
  );
}

function Option({ icon, label, onPress, right }: {
  icon: Icon; label: string; onPress?: () => void; right?: React.ReactNode;
}) {
  return (
    <Pressable style={s.option} onPress={onPress} disabled={!onPress}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={s.optionText}>{label}</Text>
      {right ?? <Ionicons name="chevron-forward" size={18} color={colors.muted} />}
    </Pressable>
  );
}

export default function Profile() {
  const { logout } = useAuth();
  const { ids } = useWishlist();
  const [user, setUser] = useState(blank);
  const [form, setForm] = useState(blank);
  const [preview, setPreview] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [changing, setChanging] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [locked, setLocked] = useState(false);
  const [pass, setPass] = useState({ old: '', next: '' });
  const [trips, setTrips] = useState({ upcoming: 0, completed: 0 });
  const busy = useRef(false); // true while editing or uploading

  const show = (data: any) => {
    const next = clean(data);
    setUser(next);
    setForm(next);
  };

  // refresh on every visit, without overwriting unsaved changes
  useFocusEffect(useCallback(() => {
    api.get('/profile/me')
      .then(r => {
        if (busy.current) return;
        show(r.data);
        setPreview('');
      })
      .catch(e => Alert.alert('Error', errorText(e)));

    api.get('/bookings').then(r => {
      const today = iso(new Date());
      const all: any[] = r.data.data;
      const upcoming = all.filter(b => b.checkOut > today).length;
      setTrips({ upcoming, completed: all.length - upcoming });
    }).catch(() => {});

    SecureStore.getItemAsync('biometric').then(v => setLocked(v === '1'));
  }, []));

  const send = async (data: typeof blank, avatar?: number) => {
    const { username, email, phone, birthday } = data;
    const r = await api.put('/profile/me', { username, email, phone, birthday, avatar });
    return r.data;
  };

  const startEdit = () => {
    busy.current = true;
    setEditing(true);
  };

  const stopEdit = () => {
    busy.current = false;
    setEditing(false);
  };

  const save = async () => {
    const problem = findProblem(form);
    if (problem) return Alert.alert(problem);
    setSaving(true);
    try {
      show(await send(form));
      stopEdit();
    } catch (e) {
      Alert.alert('Could not save', errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const pick = async (camera: boolean) => {
    if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted)
      return Alert.alert('Camera permission is needed');
    const open = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await open({ mediaTypes: ['images'], quality: 0.3 });
    if (result.canceled) return;

    const uri = result.assets[0].uri;
    const body = new FormData();
    body.append('files', { uri, name: 'profile.jpg', type: 'image/jpeg' } as any);

    setPreview(uri);
    setUploading(true);
    try {
      const { data } = await api.post('/upload', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      const next = clean(await send(user, data[0].id));
      setUser(next);
      setForm(f => ({ ...f, avatar: next.avatar }));
    } catch (e) {
      setPreview('');
      Alert.alert('Upload failed', errorText(e));
    } finally {
      setUploading(false);
    }
  };

  const choosePhoto = () => Alert.alert('Profile photo', '', [
    { text: 'Camera', onPress: () => pick(true) },
    { text: 'Gallery', onPress: () => pick(false) },
    { text: 'Cancel', style: 'cancel' },
  ]);

  const togglePassword = () => {
    setPass({ old: '', next: '' });
    setChanging(!changing);
  };

  const changePassword = async () => {
    if (!pass.old) return Alert.alert('Enter your current password');
    if (pass.next.length < 6) return Alert.alert('New password needs at least 6 characters');
    setUpdating(true);
    try {
      const { data } = await api.post('/auth/change-password', {
        currentPassword: pass.old, password: pass.next, passwordConfirmation: pass.next,
      });
      await SecureStore.setItemAsync('token', data.jwt);
      togglePassword();
      Alert.alert('Password changed');
    } catch (e) {
      Alert.alert('Could not change password', errorText(e));
    } finally {
      setUpdating(false);
    }
  };

  const toggleLock = async (on: boolean) => {
    if (!on) {
      await SecureStore.deleteItemAsync('biometric');
      return setLocked(false);
    }
    if (!(await LocalAuthentication.isEnrolledAsync()))
      return Alert.alert('Set up a fingerprint or face on your phone first');
    if ((await LocalAuthentication.authenticateAsync()).success) {
      await SecureStore.setItemAsync('biometric', '1');
      setLocked(true);
    }
  };

  const testNotification = async () => {
    if (!(await notify('Notifications are working')))
      Alert.alert('Not available', 'Use the APK and allow notifications.');
  };

  const confirmLogout = () => Alert.alert('Logout?', 'You will need to log in again.', [
    { text: 'No', style: 'cancel' },
    { text: 'Logout', style: 'destructive', onPress: () => logout() },
  ]);

  const stats = [
    { label: 'Upcoming', value: trips.upcoming, to: '/bookings' as const },
    { label: 'Completed', value: trips.completed, to: '/bookings' as const },
    { label: 'Saved', value: ids.length, to: '/saved' as const },
  ];

  const photo = preview ||
    (user.avatar ? process.env.EXPO_PUBLIC_API_URL!.replace(/\/api$/, '') + user.avatar : '');

  return (
    <KeyboardAwareScrollView style={{ backgroundColor: colors.background }} bottomOffset={24}
      keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={s.hero}>
        <Pressable onPress={choosePhoto} disabled={uploading}>
          <View style={s.avatar}>
            {photo ? (
              <Image source={{ uri: photo }} style={s.photo} contentFit="cover"
                cachePolicy="memory-disk" transition={150} />
            ) : (
              <Ionicons name="person" size={50} color={colors.primary} />
            )}
            {uploading ? <ActivityIndicator style={s.spinner} color={colors.accent} /> : null}
          </View>
          <View style={s.camera}><Ionicons name="camera" size={16} color={colors.text} /></View>
        </Pressable>
        <Text style={s.name}>{user.username}</Text>
        <Text style={s.email}>{user.email}</Text>
      </View>

      <View style={s.content}>
        <View style={s.stats}>
          {stats.map(x => (
            <Pressable key={x.label} style={s.stat} onPress={() => router.navigate(x.to)}>
              <Text style={s.value}>{x.value}</Text>
              <Text style={s.muted}>{x.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={s.card}>
          <Text style={s.heading}>Personal details</Text>
          <Field icon="person-outline" label="Name" value={form.username} editable={editing}
            onChangeText={username => setForm(f => ({ ...f, username }))} />
          <Field icon="mail-outline" label="Email" value={form.email} editable={editing}
            autoCapitalize="none" keyboardType="email-address"
            onChangeText={email => setForm(f => ({ ...f, email }))} />
          <Field icon="call-outline" label="Phone" value={form.phone} editable={editing}
            keyboardType="phone-pad" maxLength={13}
            onChangeText={phone => setForm(f => ({ ...f, phone }))} />
          <DateField value={form.birthday} editable={editing}
            onChange={birthday => setForm(f => ({ ...f, birthday }))} />
          <Button title={editing ? 'Save' : 'Edit'} icon={editing ? 'checkmark' : 'create-outline'}
            loading={saving} onPress={editing ? save : startEdit} />
          {editing ? (
            <Pressable onPress={() => { setForm(user); stopEdit(); }} hitSlop={8}>
              <Text style={s.link}>Cancel</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={s.card}>
          <Text style={s.heading}>Security</Text>
          <Option icon="key-outline" label="Change password" onPress={togglePassword} />
          {changing ? (
            <>
              <Field icon="lock-closed-outline" label="Current password" secureTextEntry
                value={pass.old} onChangeText={old => setPass(p => ({ ...p, old }))} />
              <Field icon="lock-open-outline" label="New password" secureTextEntry
                value={pass.next} onChangeText={next => setPass(p => ({ ...p, next }))} />
              <Button title="Update password" loading={updating} onPress={changePassword} />
            </>
          ) : null}
          <Option icon="finger-print-outline" label="Biometric unlock"
            right={<Switch value={locked} onValueChange={toggleLock}
              trackColor={{ true: colors.primary }} />} />
        </View>

        <View style={s.card}>
          <Text style={s.heading}>Preferences</Text>
          <Option icon="notifications-outline" label="Test notification" onPress={testNotification} />
        </View>

        <Pressable style={s.logout} onPress={confirmLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={s.logoutText}>Logout</Text>
        </Pressable>
      </View>
    </KeyboardAwareScrollView>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', gap: 4, backgroundColor: colors.primary, padding: spacing.lg, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 3, borderColor: colors.accent },
  photo: { width: 90, height: 90 },
  spinner: { position: 'absolute' },
  camera: { position: 'absolute', right: 0, bottom: 0, backgroundColor: colors.accent, borderRadius: 14, padding: 6 },
  name: { fontFamily: family.bold, fontSize: 20, color: colors.card },
  email: { fontFamily: family.regular, color: colors.soft },
  content: { padding: spacing.md, gap: spacing.md },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: spacing.md },
  value: { fontFamily: family.bold, fontSize: 22, color: colors.primary },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: spacing.md, gap: spacing.sm },
  heading: { fontFamily: family.bold, fontSize: font.body, color: colors.text },
  muted: { fontFamily: family.regular, fontSize: font.small, color: colors.muted },
  field: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  input: { paddingVertical: 6, color: colors.text, fontFamily: family.regular },
  inputOn: { borderBottomWidth: 1, borderColor: colors.border },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 10 },
  optionText: { flex: 1, fontFamily: family.regular, color: colors.text },
  link: { textAlign: 'center', fontFamily: family.bold, color: colors.primary },
  logout: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: colors.danger, borderRadius: 12, paddingVertical: 12 },
  logoutText: { fontFamily: family.bold, color: colors.danger },
});