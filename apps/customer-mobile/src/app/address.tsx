import * as Location from 'expo-location';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { errorMessage } from '@rabit/api-client';
import { useAuth } from '@rabit/ui/auth';
import { Button, Choices, Field, LinkButton, Notice } from '@rabit/ui/native';
import { addressSchema, fieldErrors } from '@rabit/validation';
import { Screen } from '../screen';

const EMPTY = { label: 'Casa', line: '', district: '', reference: '', isDefault: 'no' as 'yes' | 'no' };
type Point = { lat: number; lng: number };

export default function AddressForm() {
  const { db, user } = useAuth();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [form, setForm] = useState(EMPTY);
  const [point, setPoint] = useState<Point | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  // La pantalla vive dentro de las pestañas, así que se reinicia cada vez que se abre.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setForm(EMPTY);
      setPoint(null);
      setErrors({});
      setMessage(null);
      if (id) {
        void db
          .from('addresses')
          .select('label, line, district, reference, is_default, lat, lng')
          .eq('id', id)
          .single()
          .then(({ data, error }) => {
            if (!active) return;
            if (error) return setMessage(errorMessage(error));
            setForm({
              label: data.label,
              line: data.line,
              district: data.district,
              reference: data.reference ?? '',
              isDefault: data.is_default ? 'yes' : 'no',
            });
            if (data.lat !== null && data.lng !== null) setPoint({ lat: data.lat, lng: data.lng });
          });
      }
      return () => {
        active = false;
      };
    }, [db, id]),
  );

  async function locate() {
    setLocating(true);
    setMessage(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setMessage('Permite el acceso a tu ubicación para marcar la dirección.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setPoint({ lat: coords.latitude, lng: coords.longitude });
    } catch {
      setMessage('No pudimos obtener tu ubicación. Activa el GPS e inténtalo otra vez.');
    } finally {
      setLocating(false);
    }
  }

  async function save() {
    if (!point) return setMessage('Marca primero la ubicación de la dirección.');
    const result = addressSchema.safeParse({ ...form, ...point });
    const found = result.success ? {} : fieldErrors(result.error);
    setErrors(found);
    if (!result.success) {
      setMessage(found.lat || found.lng ? 'La ubicación debe estar en el Perú.' : null);
      return;
    }
    const { label, line, district, reference, lat, lng } = result.data;
    const { error } = await db.rpc('save_address', {
      p_label: label,
      p_line: line,
      p_district: district,
      p_lat: lat,
      p_lng: lng,
      p_is_default: form.isDefault === 'yes',
      ...(reference ? { p_reference: reference } : {}),
      ...(id ? { p_id: id } : {}),
    });
    if (error) setMessage(errorMessage(error));
    else router.navigate('/profile');
  }

  async function remove() {
    if (!id) return;
    const { error } = await db.rpc('delete_address', { p_id: id });
    if (error) setMessage(errorMessage(error));
    else router.navigate('/profile');
  }

  if (!user) {
    return (
      <Screen title="Dirección">
        <Button label="Ingresar" onPress={() => router.navigate('/profile')} />
      </Screen>
    );
  }
  return (
    <Screen title={id ? 'Editar dirección' : 'Nueva dirección'}>
      <Field
        label="Nombre"
        value={form.label}
        onChangeText={(label) => setForm({ ...form, label })}
        error={errors.label}
      />
      <Field
        label="Dirección"
        value={form.line}
        onChangeText={(line) => setForm({ ...form, line })}
        error={errors.line}
      />
      <Field
        label="Distrito"
        value={form.district}
        onChangeText={(district) => setForm({ ...form, district })}
        error={errors.district}
      />
      <Field
        label="Referencia (opcional)"
        value={form.reference}
        onChangeText={(reference) => setForm({ ...form, reference })}
        error={errors.reference}
      />
      <Choices
        label="¿Es tu dirección principal?"
        value={form.isDefault}
        options={[
          { value: 'yes', label: 'Sí' },
          { value: 'no', label: 'No' },
        ]}
        onChange={(isDefault) => setForm({ ...form, isDefault })}
      />
      <Notice
        tone={point ? 'success' : 'info'}
        text={
          point
            ? 'Ubicación marcada.'
            : 'Marca la ubicación mientras estás en esta dirección, así el repartidor llegará.'
        }
      />
      <LinkButton
        label={locating ? 'Buscando tu ubicación…' : 'Usar mi ubicación actual'}
        onPress={locate}
      />
      {message !== null && <Notice text={message} tone="danger" />}
      <Button label="Guardar dirección" onPress={save} />
      {id && <LinkButton label="Eliminar dirección" danger onPress={remove} />}
      <LinkButton label="Volver" onPress={() => router.navigate('/profile')} />
    </Screen>
  );
}
