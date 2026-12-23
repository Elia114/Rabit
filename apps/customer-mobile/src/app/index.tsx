import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space } from '@rabit/ui';
import { Button, EmptyState } from '@rabit/ui/native';
import { db } from '../db';
import { Screen } from '../screen';

type Merchant = { id: string; name: string; description: string };
type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'unconfigured' }
  | { kind: 'ready'; merchants: Merchant[] };

export default function Home() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  const load = useCallback(async () => {
    if (!db) return setState({ kind: 'unconfigured' });
    setState({ kind: 'loading' });
    const { data, error } = await db
      .from('merchants')
      .select('id, name, description')
      .order('name')
      .limit(20);
    setState(error ? { kind: 'error' } : { kind: 'ready', merchants: data });
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen title="rabit.">
      <View style={styles.banner}>
        <Text style={styles.bannerText}>Pídelo. RABIT te lo lleva.</Text>
      </View>
      <Text accessibilityRole="header" style={styles.section}>
        Negocios disponibles
      </Text>
      {state.kind === 'loading' && (
        <ActivityIndicator accessibilityLabel="Cargando" color={colors.primary} size="large" />
      )}
      {state.kind === 'unconfigured' && (
        <EmptyState title="Falta conectar el servidor" message="Copia .env.example a .env.local." />
      )}
      {state.kind === 'error' && (
        <EmptyState title="No pudimos cargar los negocios" message="Revisa tu conexión.">
          <Button label="Reintentar" onPress={load} />
        </EmptyState>
      )}
      {state.kind === 'ready' && state.merchants.length === 0 && (
        <EmptyState title="Todavía no hay negocios" message="Pronto habrá opciones cerca de ti." />
      )}
      {state.kind === 'ready' &&
        state.merchants.map((merchant) => (
          <View key={merchant.id} style={styles.card}>
            <Text style={styles.cardTitle}>{merchant.name}</Text>
            <Text style={styles.cardText}>{merchant.description}</Text>
          </View>
        ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: space.lg },
  bannerText: { fontFamily: 'Inter_700Bold', fontSize: 22, color: colors.ink },
  section: { fontFamily: 'Inter_700Bold', fontSize: 18, color: colors.ink },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.xs,
  },
  cardTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, color: colors.ink },
  cardText: { fontFamily: 'Inter_400Regular', fontSize: 14, color: colors.muted },
});
