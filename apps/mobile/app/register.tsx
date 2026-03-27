import { useAuth } from '@/auth/AuthProvider';
import { BottomNav } from '@/components/BottomNav';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/ui/AppHeader';
import { AppText as Text } from '@/components/ui/AppText';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Link, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export default function RegisterScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { register, user } = useAuth();

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canSubmit = useMemo(() => {
    if (!username.trim()) return false;
    if (!email.trim()) return false;
    if (password.length < 8) return false;
    return true;
  }, [email, password, username]);

  async function submit() {
    if (saving) return;
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const dto: { username: string; email: string; password: string; displayName?: string } = {
        username: username.trim(),
        email: email.trim(),
        password,
      };
      const dn = displayName.trim();
      if (dn) dto.displayName = dn;
      const session = await register(dto);
      setSuccess('Account created.');
      router.replace(session.user.onboardingCompleted ? '/' : '/onboarding');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Register failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen footer={<BottomNav active="profile" />}>
      <View style={{ gap: 16 }}>
        <AppHeader title="Register" subtitle="Create an account (MVP)." />

        {user ? <Callout kind="success" text={`You are logged in as @${user.username}.`} /> : null}
        {error ? <Callout kind="error" text={error} /> : null}
        {success ? <Callout kind="success" text={success} /> : null}

        {!user ? (
          <Card>
            <View style={{ gap: 10 }}>
              <TextInput
                value={username}
                onChangeText={setUsername}
                placeholder="Username"
                placeholderTextColor="rgba(255,255,255,0.35)"
                autoCapitalize="none"
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: 'rgba(0,0,0,0.25)',
                  color: theme.colors.text,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                }}
              />
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Display name (optional)"
                placeholderTextColor="rgba(255,255,255,0.35)"
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: 'rgba(0,0,0,0.25)',
                  color: theme.colors.text,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                }}
              />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                placeholderTextColor="rgba(255,255,255,0.35)"
                autoCapitalize="none"
                keyboardType="email-address"
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: 'rgba(0,0,0,0.25)',
                  color: theme.colors.text,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                }}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password (8+ characters)"
                placeholderTextColor="rgba(255,255,255,0.35)"
                secureTextEntry
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: 'rgba(0,0,0,0.25)',
                  color: theme.colors.text,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                }}
              />

              <PrimaryButton
                label="Create account"
                onPress={() => void submit()}
                loading={saving}
                disabled={!canSubmit}
              />

              <Text style={{ opacity: 0.75 }}>
                Already have an account? <Link href="/login">Log in</Link>
              </Text>
            </View>
          </Card>
        ) : (
          <Card>
            <View style={{ gap: 10 }}>
              <PrimaryButton
                label={user.onboardingCompleted ? 'Go home' : 'Continue onboarding'}
                onPress={() => router.replace(user.onboardingCompleted ? '/' : '/onboarding')}
              />
              <Link href={{ pathname: '/profile/[id]', params: { id: user.id } }}>
                <Text style={{ fontWeight: '900', opacity: 0.9 }}>Open my profile</Text>
              </Link>
            </View>
          </Card>
        )}
      </View>
    </Screen>
  );
}
