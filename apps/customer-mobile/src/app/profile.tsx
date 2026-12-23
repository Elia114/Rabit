import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { errorMessage } from '@rabit/api-client';
import { colors, radius, space } from '@rabit/ui';
import { AUTH_STEPS, useAuth } from '@rabit/ui/auth';
import { Button, Field, LinkButton, Notice } from '@rabit/ui/native';
import { AuthForm } from '@rabit/ui/native-auth';
import { fieldErrors, profileSchema } from '@rabit/validation';
import { Screen } from '../screen';

export default function Profile() {
  const { ready, user, step } = useAuth();
  if (!ready) {
    return (
      <Screen title="Mi perfil">
        <ActivityIndicator color={colors.primary} size="large" />
      </Screen>
    );
  }
  if (!user) {
    return (
      <Screen title={AUTH_STEPS[step].title}>
        <AuthForm />
      </Screen>
    );
  }
  return <Account key={user.id} userId={user.id} email={user.email} />;
}

type Address = { id: string; label: string; line: string; district: string; is_default: boolean };

function Account({ userId, email }: { userId: string; email: string }) {
  const { db, signOut } = useAuth();
  const [form, setForm] = useState<{ fullName: string; phone: string } | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ text: string; tone: 'success' | 'danger' } | null>(null);
  const [confirming, setConfirming] = useState(false);

  // Se recarga al volver del formulario de direcciones.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const [profile, saved] = await Promise.all([
          db.from('profiles').select('full_name, contact_phone').eq('user_id', userId).single(),
          db.from('addresses').select('id, label, line, district, is_default').order('created_at'),
        ]);
        if (!active) return;
        const error = profile.error ?? saved.error;
        if (error) return setNotice({ text: errorMessage(error), tone: 'danger' });
        // No pisa lo que la persona esté escribiendo.
        setForm(
          (current) =>
            current ?? {
              fullName: profile.data?.full_name ?? '',
              phone: profile.data?.contact_phone?.replace('+51', '') ?? '',
            },
        );
        setAddresses(saved.data ?? []);
      })();
      return () => {
        active = false;
      };
    }, [db, userId]),
  );

  async function save() {
    const result = profileSchema.safeParse(form);
    setErrors(result.success ? {} : fieldErrors(result.error));
    if (!result.success) return;
    const { error } = await db
      .from('profiles')
      .update({ full_name: result.data.fullName, contact_phone: result.data.phone })
      .eq('user_id', userId);
    setNotice(
      error
        ? { text: errorMessage(error), tone: 'danger' }
        : { text: 'Guardamos tus datos.', tone: 'success' },
    );
  }

  async function deleteAccount() {
    const { error } = await db.rpc('delete_account');
    if (!error) return signOut();
    setConfirming(false);
    setNotice({ text: errorMessage(error), tone: 'danger' });
  }

  return (
    <Screen title="Mi perfil">
      <Text style={styles.muted}>{email}</Text>
      {notice && <Notice {...notice} />}
      {form && (
        <>
          <Field
            label="Nombre completo"
            value={form.fullName}
            onChangeText={(fullName) => setForm({ ...form, fullName })}
            error={errors.fullName}
          />
          <Field
            label="Celular"
            keyboardType="phone-pad"
            value={form.phone}
            onChangeText={(phone) => setForm({ ...form, phone })}
            error={errors.phone}
          />
          <Button label="Guardar cambios" onPress={save} />
        </>
      )}

      <Text accessibilityRole="header" style={styles.section}>
        Mis direcciones
      </Text>
      {addresses.map((address) => (
        <View key={address.id} style={styles.card}>
          <Text style={styles.cardTitle}>
            {address.label}
            {address.is_default ? ' · Principal' : ''}
          </Text>
          <Text style={styles.muted}>
            {address.line}, {address.district}
          </Text>
          <LinkButton
            label={`Editar ${address.label}`}
            onPress={() => router.push({ pathname: '/address', params: { id: address.id } })}
          />
        </View>
      ))}
      <LinkButton label="Agregar dirección" onPress={() => router.push('/address')} />

      <LinkButton label="Cerrar sesión" onPress={signOut} />
      {confirming ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>¿Eliminar tu cuenta?</Text>
          <Text style={styles.muted}>
            Borraremos tus datos personales y direcciones. No se puede deshacer.
          </Text>
          <LinkButton label="Sí, eliminar para siempre" danger onPress={deleteAccount} />
          <LinkButton label="Conservar mi cuenta" onPress={() => setConfirming(false)} />
        </View>
      ) : (
        <LinkButton label="Eliminar mi cuenta" danger onPress={() => setConfirming(true)} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  section: { fontFamily: 'Inter_700Bold', fontSize: 18, color: colors.ink, marginTop: space.md },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.xs,
  },
  cardTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, color: colors.ink },
});
