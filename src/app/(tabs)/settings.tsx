import Constants from 'expo-constants';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Card, Muted, SectionTitle } from '@/components/ui';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { useSession } from '@/lib/session';

export default function SettingsScreen() {
  const { user, server, signOut } = useSession();

  const confirmSignOut = () => {
    if (Platform.OS === 'web') {
      signOut();
      return;
    }
    Alert.alert('Cerrar sesión', 'Se revoca el token de este teléfono.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <SectionTitle>Cuenta</SectionTitle>
      <Card style={styles.card}>
        <Row label="Usuario" value={user?.name ?? '—'} />
        <Row label="Email" value={user?.email ?? '—'} />
        <Row label="Servidor" value={server} />
      </Card>

      <View style={{ marginTop: Spacing.xl }}>
        <Button title="Cerrar sesión" variant="secondary" icon="log-out-outline" onPress={confirmSignOut} />
      </View>

      <Muted style={styles.version}>bakman-mobile {Constants.expoConfig?.version}</Muted>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Muted>{label}</Muted>
      <Text style={styles.value} numberOfLines={1} selectable>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg },
  card: { gap: Spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.lg },
  value: { color: Colors.text, fontSize: 14, flexShrink: 1 },
  version: { textAlign: 'center', marginTop: Spacing.xl },
});
