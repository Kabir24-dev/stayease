import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { api } from "../services/api";

WebBrowser.maybeCompleteAuthSession();

export function useGoogleAuth(onSuccess: (jwt: string, user: any) => void) {
  const [googleLoading, setGoogleLoading] = useState(false);

  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });

  console.log("REDIRECT URI:", request?.redirectUri);

  useEffect(() => {
    const handleGoogleResponse = async () => {
      if (response?.type === "success") {
        const accessToken = response.authentication?.accessToken;
        if (!accessToken) {
          Alert.alert("Google Sign-In", "No access token received from Google.");
          return;
        }

        setGoogleLoading(true);
        try {
          const res = await api.get(
            `/auth/google/callback?access_token=${accessToken}`
          );
          const { jwt, user } = res.data;
          onSuccess(jwt, user);
        } catch (err: any) {
          Alert.alert(
            "Google Sign-In Failed",
            err?.response?.data?.error?.message ||
              "Could not sign in with Google."
          );
        } finally {
          setGoogleLoading(false);
        }
      } else if (response?.type === "error") {
        Alert.alert(
          "Google Sign-In Error",
          "Something went wrong during Google authentication."
        );
      }
    };

    handleGoogleResponse();
  }, [response]);

  return {
    googleReady: !!request,
    googleLoading,
    signInWithGoogle: () => promptAsync(),
  };
}
