import { isRunningInExpoGo } from 'expo';

const lib: typeof import('@react-native-google-signin/google-signin') | null =
  isRunningInExpoGo() ? null : require('@react-native-google-signin/google-signin');

lib?.GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
});

export async function googleSignOut() {
  await lib?.GoogleSignin.signOut().catch(() => {});
}

export async function getGoogleIdToken() {
  if (!lib) throw new Error('Google sign-in needs the development build');
  await lib.GoogleSignin.hasPlayServices();
  await googleSignOut(); // forget the last account, so the user can choose again
  const result = await lib.GoogleSignin.signIn();
  if (result.type !== 'success') return null; // user cancelled
  if (!result.data.idToken) throw new Error('Google sent no token');
  return result.data.idToken;
}