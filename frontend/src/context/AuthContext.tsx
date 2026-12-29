import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { getGoogleIdToken, googleSignOut } from '../services/google';
import { unregisterPush } from '../services/push';

type Auth = {
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  googleLogin: () => Promise<void>;
  logout: () => Promise<void>;
};
const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const save = async (jwt: string) => {
    await SecureStore.setItemAsync('token', jwt);
    setToken(jwt);
  };

  const logout = async () => {
    await unregisterPush(); // needs the token, so it runs first
    await googleSignOut();
    await SecureStore.deleteItemAsync('token');
    await SecureStore.deleteItemAsync('biometric');
    setToken(null);
  };

  const login = async (identifier: string, password: string) => {
    const { data } = await api.post('/auth/local', { identifier, password });
    await save(data.jwt);
  };

  const register = async (username: string, email: string, password: string) => {
    const { data } = await api.post('/auth/local/register', { username, email, password });
    await save(data.jwt);
  };

  const googleLogin = async () => {
    const idToken = await getGoogleIdToken();
    if (!idToken) return; // user cancelled
    const { data } = await api.post('/auth/google-mobile', { idToken });
    await save(data.jwt);
  };

  useEffect(() => {
    let handling401 = false;

    (async () => {
      let saved = await SecureStore.getItemAsync('token');
      if (saved && (await SecureStore.getItemAsync('biometric'))) {
        if (!(await LocalAuthentication.authenticateAsync()).success) {
          await SecureStore.deleteItemAsync('token');
          saved = null;
        }
      }
      setToken(saved);
    })().finally(() => setLoading(false));

    const id = api.interceptors.response.use(undefined, async error => {
      if (error.response?.status === 401 && !handling401) {
        handling401 = true;
        await Promise.all([
          SecureStore.deleteItemAsync('token'),
          SecureStore.deleteItemAsync('biometric'),
          googleSignOut(),
        ]);
        setToken(null);
        handling401 = false;
      }
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(id);
  }, []);

  return (
    <AuthContext.Provider value={{ token, loading, login, register, googleLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
}