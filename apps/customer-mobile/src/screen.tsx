import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '@rabit/ui';
import { Notice } from '@rabit/ui/native';
import { isDemo } from './config';

export function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {isDemo && (
          <Notice text="Demostración con datos de ejemplo. Entra con cualquier correo y contraseña; el código es 123456. Nada se guarda." />
        )}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.md, gap: space.md },
  title: { fontFamily: 'Inter_700Bold', fontSize: 26, color: colors.ink },
});
