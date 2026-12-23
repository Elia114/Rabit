import type { ReactNode } from 'react';
import {
  Pressable, StyleSheet, Text, TextInput, View, type TextInputProps,
} from 'react-native';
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

export function LinkButton(props: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={props.onPress} style={formStyles.link}>
      <Text style={[formStyles.linkText, props.danger && { color: colors.danger }]}>
        {props.label}
      </Text>
    </Pressable>
  );
}

export function Field({ label, error, ...input }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={formStyles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={[formStyles.input, error !== undefined && { borderColor: colors.danger }]}
        {...input}
      />
      {error !== undefined && (
        <Text accessibilityRole="alert" style={formStyles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

export function Choices<T extends string>(props: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={formStyles.label}>{props.label}</Text>
      <View accessibilityRole="radiogroup" style={formStyles.choices}>
        {props.options.map((option) => {
          const selected = option.value === props.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => props.onChange(option.value)}
              style={[formStyles.choice, selected && formStyles.choiceSelected]}
            >
              <Text style={{ color: colors.ink, fontWeight: selected ? '700' : '400' }}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Notice({ text, tone = 'info' }: { text: string; tone?: 'info' | 'success' | 'danger' }) {
  const { background, color } = {
    info: { background: colors.tint, color: colors.ink },
    success: { background: colors.successTint, color: colors.success },
    danger: { background: colors.dangerTint, color: colors.danger },
  }[tone];
  return (
    <View accessibilityRole="alert" style={[formStyles.notice, { backgroundColor: background }]}>
      <Text style={{ color, fontSize: 15, lineHeight: 21 }}>{text}</Text>
    </View>
  );
}

const formStyles = StyleSheet.create({
  link: { minHeight: touchTarget, justifyContent: 'center', alignItems: 'center' },
  linkText: { color: colors.primaryText, fontSize: 15, fontWeight: '700' },
  label: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  input: {
    minHeight: touchTarget,
    borderWidth: 1,
    borderColor: '#8C8782',
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.background,
  },
  error: { color: colors.danger, fontSize: 14 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  choice: {
    minHeight: touchTarget,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderWidth: 1,
    borderColor: '#8C8782',
    borderRadius: radius.md,
  },
  choiceSelected: { borderColor: colors.primaryText, backgroundColor: colors.tint },
  notice: { borderRadius: radius.md, padding: space.md },
});
