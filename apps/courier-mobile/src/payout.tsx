import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { errorMessage } from '@rabit/api-client';
import { colors, space } from '@rabit/ui';
import { useAuth } from '@rabit/ui/auth';
import { Button, Choices, Field, Notice } from '@rabit/ui/native';
import { fieldErrors, payoutSchema } from '@rabit/validation';

type Kind = 'bank' | 'yape' | 'plin';

/** Cuenta donde el repartidor recibe sus ganancias. */
export function Payout({ courierId }: { courierId: string }) {
  const { db } = useAuth();
  const [form, setForm] = useState({
    kind: 'yape' as Kind, bankName: '', accountNumber: '', holderName: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ text: string; tone: 'success' | 'danger' } | null>(null);

  useEffect(() => {
    let active = true;
    void db
      .from('payout_accounts')
      .select('kind, bank_name, account_number, holder_name')
      .eq('courier_id', courierId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) return setNotice({ text: errorMessage(error), tone: 'danger' });
        if (!data) return;
        setForm({
          kind: data.kind as Kind,
          bankName: data.bank_name ?? '',
          accountNumber: data.account_number.replace('+51', ''),
          holderName: data.holder_name,
        });
      });
    return () => {
      active = false;
    };
  }, [db, courierId]);

  async function save() {
    const result = payoutSchema.safeParse(form);
    setErrors(result.success ? {} : fieldErrors(result.error));
    if (!result.success) return;
    const { kind, bankName, accountNumber, holderName } = result.data;
    const { error } = await db.rpc('save_courier_payout', {
      p_kind: kind,
      p_account_number: accountNumber,
      p_holder_name: holderName,
      ...(bankName ? { p_bank_name: bankName } : {}),
    });
    setNotice(
      error
        ? { text: errorMessage(error), tone: 'danger' }
        : { text: 'Guardamos tu cuenta de cobro.', tone: 'success' },
    );
  }

  return (
    <>
      <Text accessibilityRole="header" style={styles.section}>
        Cuenta de cobro
      </Text>
      <Choices
        label="¿Dónde quieres recibir tus ganancias?"
        value={form.kind}
        options={[
          { value: 'yape', label: 'Yape' },
          { value: 'plin', label: 'Plin' },
          { value: 'bank', label: 'Banco' },
        ]}
        onChange={(kind) => {
          setErrors({});
          setForm({ ...form, kind, accountNumber: '' });
        }}
      />
      {form.kind === 'bank' && (
        <Field
          label="Banco"
          value={form.bankName}
          onChangeText={(bankName) => setForm({ ...form, bankName })}
          error={errors.bankName}
        />
      )}
      <Field
        label={form.kind === 'bank' ? 'CCI (20 dígitos)' : 'Celular de la cuenta'}
        keyboardType="number-pad"
        value={form.accountNumber}
        onChangeText={(accountNumber) => setForm({ ...form, accountNumber })}
        error={errors.accountNumber}
      />
      <Field
        label="Titular de la cuenta"
        value={form.holderName}
        onChangeText={(holderName) => setForm({ ...form, holderName })}
        error={errors.holderName}
      />
      {notice && <Notice {...notice} />}
      <Button label="Guardar cuenta de cobro" onPress={save} />
    </>
  );
}

const styles = StyleSheet.create({
  section: { fontFamily: 'Inter_700Bold', fontSize: 18, color: colors.ink, marginTop: space.sm },
});
