'use client';

import { useEffect, useState, type ComponentProps, type FormEvent } from 'react';
import { errorMessage } from '@rabit/api-client';
import { useAuth } from '@rabit/ui/auth';
import { Button, LinkButton, Notice, SelectField, TextField } from '@rabit/ui/web';
import { fieldErrors, merchantSchema } from '@rabit/validation';

const EMPTY = {
  name: '', categoryId: '', legalName: '', ruc: '', phone: '', line: '', district: '', lat: '', lng: '',
};
type Key = keyof typeof EMPTY;

export function MerchantForm(props: { onSaved: () => Promise<void>; onCancel?: () => void }) {
  const { db } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void db
      .from('categories')
      .select('id, name')
      .order('sort_order')
      .then(({ data, error }) => {
        if (error) setMessage(errorMessage(error));
        else setCategories(data);
      });
  }, [db]);

  function locate() {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        setForm((current) => ({
          ...current,
          lat: coords.latitude.toFixed(6),
          lng: coords.longitude.toFixed(6),
        })),
      () => setMessage('No pudimos obtener tu ubicación. Escribe la latitud y la longitud.'),
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    // Un campo vacío no debe convertirse en la coordenada 0.
    const result = merchantSchema.safeParse({
      ...form, lat: form.lat.trim() || undefined, lng: form.lng.trim() || undefined,
    });
    setErrors(result.success ? {} : fieldErrors(result.error));
    if (!result.success) return;
    const input = result.data;
    setBusy(true);
    const { error } = await db.rpc('register_merchant', {
      p_name: input.name,
      p_category_id: input.categoryId,
      p_legal_name: input.legalName,
      p_ruc: input.ruc,
      p_contact_phone: input.phone,
      p_address_line: input.line,
      p_district: input.district,
      p_lat: input.lat,
      p_lng: input.lng,
    });
    if (error) setMessage(errorMessage(error));
    else await props.onSaved();
    setBusy(false);
  }

  const field = (key: Key, label: string, input: ComponentProps<'input'> = {}) => (
    <TextField
      label={label}
      value={form[key]}
      onChange={(event) => setForm({ ...form, [key]: event.target.value })}
      error={errors[key]}
      {...input}
    />
  );
  return (
    <form noValidate onSubmit={submit} className="max-w-2xl space-y-4">
      <h2 className="text-xl font-bold">Registra tu negocio</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {field('name', 'Nombre comercial')}
        <SelectField
          label="Categoría"
          value={form.categoryId}
          onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
          error={errors.categoryId}
        >
          <option value="">Elige una categoría</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
        {field('legalName', 'Razón social')}
        {field('ruc', 'RUC', { inputMode: 'numeric', maxLength: 11 })}
        {field('phone', 'Celular de contacto', { type: 'tel' })}
        {field('district', 'Distrito')}
      </div>
      {field('line', 'Dirección del local')}
      <fieldset className="rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-semibold">Ubicación del local</legend>
        <p className="text-sm text-muted">
          Si estás en el local, usa tu ubicación. Si no, copia las coordenadas de un mapa.
        </p>
        <LinkButton onClick={locate}>Usar mi ubicación</LinkButton>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('lat', 'Latitud', { inputMode: 'decimal' })}
          {field('lng', 'Longitud', { inputMode: 'decimal' })}
        </div>
      </fieldset>
      {message && <Notice text={message} tone="danger" />}
      <Button type="submit" disabled={busy}>
        Registrar negocio
      </Button>
      {props.onCancel && <LinkButton onClick={props.onCancel}>Cancelar</LinkButton>}
    </form>
  );
}
