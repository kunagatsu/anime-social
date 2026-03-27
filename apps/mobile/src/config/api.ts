import { Platform } from 'react-native';

function normalizeLocalhost(url: string) {
  // Android emulators cannot reach host machine via localhost.
  if (Platform.OS === 'android') {
    return url
      .replace('http://localhost', 'http://10.0.2.2')
      .replace('http://127.0.0.1', 'http://10.0.2.2');
  }
  return url;
}

export function getApiBaseUrl() {
  const raw = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';
  return normalizeLocalhost(raw);
}
