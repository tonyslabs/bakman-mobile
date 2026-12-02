import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Muted } from '@/components/ui';
import { Text } from '@/components/text';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { DEFAULT_SERVER, useSession } from '@/lib/session';

export default function Login() {
  const { signIn, server: savedServer } = useSession();
  const [server, setServer] = useState(savedServer || DEFAULT_SERVER);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    setLoading(true);
    try {
      await signIn(server, email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.logo}>
              BACKEND<Text style={{ color: Colors.accent }}>·</Text>MANAGER
            </Text>
            <Muted>Backups y estado de tus servidores</Muted>
          </View>

          <Field
            label="Servidor"
            value={server}
            onChangeText={setServer}
            autoCapitalize="none"
            keyboardType="url"
            placeholder="http://192.168.1.10:8091"
          />
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <Field
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            onSubmitEditing={submit}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button
            title="Entrar"
            onPress={submit}
            loading={loading}
            disabled={!email || !password || !server}
          />
          <Muted style={styles.hint}>
            Si tu servidor solo se ve por VPN (p. ej. Tailscale), actívala en el teléfono.
          </Muted>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, ...props }: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        style={styles.input}
        placeholderTextColor={Colors.textFaint}
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.lg,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  header: { alignItems: 'center', marginBottom: Spacing.xl, gap: Spacing.xs },
  logo: { color: Colors.text, fontSize: 30, fontFamily: 'display', letterSpacing: 1 },
  field: { gap: Spacing.xs },
  label: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
  input: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    color: Colors.text,
    fontSize: 16,
    fontFamily: Fonts.regular,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  error: { color: Colors.danger, fontSize: 14 },
  hint: { textAlign: 'center', marginTop: Spacing.sm },
});
