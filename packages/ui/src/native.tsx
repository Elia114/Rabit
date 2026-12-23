import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ORDER_STATUS_LABELS, type OrderStatus } from '@rabit/types';
import { colors, orderStatusTone, radius, space, touchTarget } from './tokens';

export function Button(props: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={props.disabled}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.button,
        (pressed || props.disabled) && { opacity: props.disabled ? 0.45 : 0.8 },
      ]}
    >
      <Text style={styles.buttonText}>{props.label}</Text>
    </Pressable>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const tone = orderStatusTone(status);
  return (
    <View style={[styles.badge, { backgroundColor: tone.background }]}>
      <Text style={[styles.badgeText, { color: tone.text }]}>{ORDER_STATUS_LABELS[status]}</Text>
    </View>
  );
}

/** Pantalla o sección sin contenido. */
export function EmptyState(props: { title: string; message: string; children?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text accessibilityRole="header" style={styles.emptyTitle}>
        {props.title}
      </Text>
      <Text style={styles.emptyMessage}>{props.message}</Text>
      {props.children}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  buttonText: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: space.xs,
  },
  badgeText: { fontSize: 14, fontWeight: '600' },
  empty: {
    alignItems: 'center',
    gap: space.sm,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.tint,
  },
  emptyTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  emptyMessage: { color: colors.muted, fontSize: 15, lineHeight: 22, textAlign: 'center' },
});
