import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { errorMessage, mediaUrl, replaceImage, submitDocument } from '@rabit/api-client';
import {
  REVIEW_STATUS_LABELS, VEHICLES, courierDocuments, isMotorVehicle, type ReviewStatus, type Vehicle,
} from '@rabit/types';
import { colors, radius, space } from '@rabit/ui';
import { useAuth } from '@rabit/ui/auth';
import { Button, Choices, Field, LinkButton, Notice } from '@rabit/ui/native';
import { courierSchema, fieldErrors } from '@rabit/validation';
import { Payout } from '../payout';
import { Screen } from '../screen';

type Form = { documentType: 'DNI' | 'CE' | 'PASSPORT'; documentNumber: string; vehicle: Vehicle; plate: string };
type Courier = Form & { status: ReviewStatus; note: string | null; photo: string | null };
type Document = { kind: string; status: ReviewStatus; reason: string | null };

const STATUS_TEXT: Record<ReviewStatus, string> = {
  pending: 'Sube tus documentos. RABIT los revisará antes de activar tu cuenta.',
  approved: 'Tu cuenta está aprobada.',
  rejected: 'Tu solicitud fue rechazada. Corrige tus datos y envíala otra vez.',
  suspended: 'Tu cuenta de repartidor está suspendida.',
};

export default function Profile() {
  const { db, user, signOut } = useAuth();
  const userId = user?.id ?? '';
  const [loaded, setLoaded] = useState(false);
  const [courier, setCourier] = useState<Courier | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [form, setForm] = useState<Form>({
    documentType: 'DNI', documentNumber: '', vehicle: 'motorcycle', plate: '',
  });
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [profile, files] = await Promise.all([
      db
        .from('couriers')
        .select('status, review_note, document_type, document_number, vehicle_type, vehicle_plate, photo_path')
        .eq('user_id', userId)
        .maybeSingle(),
      db
        .from('courier_documents')
        .select('kind, status, rejection_reason')
        .eq('courier_id', userId)
        .order('created_at', { ascending: false }),
    ]);
    const error = profile.error ?? files.error;
    if (error) return setMessage(errorMessage(error));
    if (profile.data) {
      const saved: Form = {
        documentType: profile.data.document_type as Form['documentType'],
        documentNumber: profile.data.document_number,
        vehicle: profile.data.vehicle_type,
        plate: profile.data.vehicle_plate ?? '',
      };
      setForm(saved);
      setCourier({ ...saved, status: profile.data.status, note: profile.data.review_note,
        photo: profile.data.photo_path });
    }
    setDocuments(
      (files.data ?? []).map((d) => ({ kind: d.kind, status: d.status, reason: d.rejection_reason })),
    );
    setLoaded(true);
  }, [db, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function register() {
    const result = courierSchema.safeParse(form);
    setErrors(result.success ? {} : fieldErrors(result.error));
    if (!result.success) return;
    const { documentType, documentNumber, vehicle, plate } = result.data;
    const { error } = await db.rpc('register_courier', {
      p_document_type: documentType,
      p_document_number: documentNumber,
      p_vehicle_type: vehicle,
      ...(isMotorVehicle(vehicle) ? { p_vehicle_plate: plate } : {}),
    });
    setMessage(error ? errorMessage(error) : null);
    if (error) return;
    setEditing(false);
    await load();
  }

  /** Elige una foto y la envía; `kind` identifica el botón que muestra el avance. */
  async function pick(
    kind: string,
    options: ImagePicker.ImagePickerOptions,
    send: (file: { body: ArrayBuffer; contentType: string }) => Promise<unknown>,
  ) {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images', quality: 0.7, ...options,
    });
    const asset = picked.assets?.[0];
    if (!asset) return;
    setUploading(kind);
    setMessage(null);
    try {
      const body = await (await fetch(asset.uri)).arrayBuffer();
      await send({ body, contentType: asset.mimeType ?? 'image/jpeg' });
      await load();
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setUploading(null);
    }
  }

  const uploadDocument = (kind: string) =>
    pick(kind, {}, (file) => submitDocument(db, { kind: 'courier', ownerId: userId }, kind, file));

  const uploadPhoto = () =>
    pick('photo', { allowsEditing: true, aspect: [1, 1], quality: 0.5 }, (file) =>
      replaceImage(
        db,
        { ownerId: userId, name: 'foto', previous: courier?.photo ?? null },
        file,
        (photo_path) => db.from('couriers').update({ photo_path }).eq('user_id', userId),
      ),
    );

  const canEdit = courier === null || ['pending', 'rejected'].includes(courier.status);
  return (
    <Screen title="Mi perfil">
      <Text style={styles.muted}>{user?.email}</Text>
      {message !== null && <Notice text={message} tone="danger" />}
      {courier && (
        <Notice
          tone={
            courier.status === 'approved' ? 'success' : courier.status === 'pending' ? 'info' : 'danger'
          }
          text={`${STATUS_TEXT[courier.status]}${courier.note ? ` Motivo: ${courier.note}` : ''}`}
        />
      )}

      {courier && (
        <View style={styles.photoRow}>
          {courier.photo && (
            <Image
              accessibilityLabel="Tu foto de perfil"
              source={{ uri: mediaUrl(db, courier.photo) }}
              style={styles.photo}
            />
          )}
          <LinkButton
            label={
              uploading === 'photo'
                ? 'Subiendo…'
                : courier.photo
                  ? 'Cambiar foto de perfil'
                  : 'Agregar foto de perfil'
            }
            onPress={() => void uploadPhoto()}
          />
        </View>
      )}

      {loaded && (courier === null || editing) && (
        <>
          <Text accessibilityRole="header" style={styles.section}>
            Datos de repartidor
          </Text>
          <Choices
            label="Tipo de documento"
            value={form.documentType}
            options={[
              { value: 'DNI', label: 'DNI' },
              { value: 'CE', label: 'Carné de extranjería' },
              { value: 'PASSPORT', label: 'Pasaporte' },
            ]}
            onChange={(documentType) => setForm({ ...form, documentType })}
          />
          <Field
            label="Número de documento"
            value={form.documentNumber}
            onChangeText={(documentNumber) => setForm({ ...form, documentNumber })}
            error={errors.documentNumber}
          />
          <Choices
            label="Vehículo"
            value={form.vehicle}
            options={VEHICLES}
            onChange={(vehicle) => setForm({ ...form, vehicle })}
          />
          {isMotorVehicle(form.vehicle) && (
            <Field
              label="Placa"
              autoCapitalize="characters"
              value={form.plate}
              onChangeText={(plate) => setForm({ ...form, plate })}
              error={errors.plate}
            />
          )}
          <Button label="Guardar y continuar" onPress={register} />
        </>
      )}

      {courier && !editing && (
        <>
          <Text accessibilityRole="header" style={styles.section}>
            Documentos
          </Text>
          {courierDocuments(courier.vehicle).map(({ kind, label, required }) => {
            const current = documents.find((d) => d.kind === kind);
            return (
              <View key={kind} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {label}
                  {required ? '' : ' (opcional)'}
                </Text>
                <Text style={styles.muted}>
                  {current ? REVIEW_STATUS_LABELS[current.status] : 'Falta subir'}
                  {current?.status === 'rejected' && current.reason ? `: ${current.reason}` : ''}
                </Text>
                {current?.status !== 'approved' && (
                  <LinkButton
                    label={uploading === kind ? 'Subiendo…' : current ? 'Subir otra foto' : 'Subir foto'}
                    onPress={() => void uploadDocument(kind)}
                  />
                )}
              </View>
            );
          })}
          {canEdit && <LinkButton label="Corregir mis datos" onPress={() => setEditing(true)} />}
          <Payout courierId={userId} />
        </>
      )}
      <LinkButton label="Cerrar sesión" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  photo: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.tint },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  section: { fontFamily: 'Inter_700Bold', fontSize: 18, color: colors.ink, marginTop: space.sm },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.xs,
  },
  cardTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, color: colors.ink },
});
