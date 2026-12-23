import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { mediaUrl } from '@rabit/api-client';
import { colors, radius, space } from '@rabit/ui';
import { useAuth } from '@rabit/ui/auth';
import { Button, EmptyState } from '@rabit/ui/native';
import { Screen } from '../screen';

type Merchant = { id: string; name: string; description: string; logo_path: string | null };
type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; merchants: Merchant[] };

export default function Home() {
  const { db } = useAuth();
  const [state, setState] = useState<State>({ kind: 'loading' });

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    const { data, error } = await db
      .from('merchants')
      .select('id, name, description, logo_path')
      .order('name')
      .limit(20);
    setState(error ? { kind: 'error' } : { kind: 'ready', merchants: data });
  }, [db]);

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
            {merchant.logo_path && (
              <Image
                accessibilityIgnoresInvertColors
                source={{ uri: mediaUrl(db, merchant.logo_path) }}
                style={styles.logo}
              />
            )}
            <View style={styles.cardBody}>
              <Text style={styles.cardTitle}>{merchant.name}</Text>
              <Text style={styles.cardText}>{merchant.description}</Text>
            </View>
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
    gap: space.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.tint },
  cardBody: { flex: 1, gap: space.xs },
  cardTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, color: colors.ink },
  cardText: { fontFamily: 'Inter_400Regular', fontSize: 14, color: colors.muted },
});
