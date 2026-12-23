'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage, mediaUrl } from '@rabit/api-client';
import {
  MERCHANT_DOCUMENTS, REVIEW_STATUS_LABELS, VEHICLES, courierDocuments, type ReviewStatus,
} from '@rabit/types';
import { useAuth } from '@rabit/ui/auth';
import { Button, EmptyState, LinkButton, Notice, ReviewBadge, SelectField, TextField } from '@rabit/ui/web';

type Kind = 'merchant' | 'courier';
type Document = {
  id: string;
  kind: string;
  status: ReviewStatus;
  storage_path: string;
  rejection_reason: string | null;
};
type Application = {
  id: string;
  title: string;
  details: string[];
  status: ReviewStatus;
  note: string | null;
  documents: Document[];
  image: string | null;
};

const DOCUMENT_COLUMNS = 'id, kind, status, storage_path, rejection_reason';
const DOCUMENT_LABELS = new Map(
  [...MERCHANT_DOCUMENTS, ...courierDocuments('car')].map((d) => [d.kind, d.label]),
);

export function Applications({ kind }: { kind: Kind }) {
  const { db } = useAuth();
  const [status, setStatus] = useState<ReviewStatus>('pending');
  const [items, setItems] = useState<Application[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (kind === 'merchant') {
      const { data, error } = await db
        .from('merchants')
        .select(
          `id, name, status, review_note, logo_path, categories(name),
           merchant_business_details(legal_name, ruc, contact_email, contact_phone),
           merchant_branches(address_line, district), merchant_documents(${DOCUMENT_COLUMNS})`,
        )
        .eq('status', status)
        .order('created_at')
        .limit(50);
      if (error) return setMessage(errorMessage(error));
      setItems(
        data.map((m) => {
          const business = m.merchant_business_details;
          return {
            id: m.id,
            title: m.name,
            details: [
              m.categories.name,
              business ? `${business.legal_name} · RUC ${business.ruc}` : '',
              business ? `${business.contact_email ?? ''} ${business.contact_phone ?? ''}` : '',
              ...m.merchant_branches.map((b) => `${b.address_line}, ${b.district}`),
            ].filter((line) => line.trim() !== ''),
            status: m.status,
            note: m.review_note,
            documents: m.merchant_documents,
            image: m.logo_path,
          };
        }),
      );
    } else {
      const { data, error } = await db
        .from('couriers')
        .select(
          `user_id, status, review_note, document_type, document_number, vehicle_type,
           vehicle_plate, photo_path, users(email, profiles(full_name, contact_phone)),
           courier_documents!courier_documents_courier_id_fkey(${DOCUMENT_COLUMNS})`,
        )
        .eq('status', status)
        .order('created_at')
        .limit(50);
      if (error) return setMessage(errorMessage(error));
      setItems(
        data.map((c) => ({
          id: c.user_id,
          title: c.users.profiles?.full_name || 'Sin nombre',
          details: [
            `${c.document_type} ${c.document_number}`,
            `${c.users.email ?? ''} ${c.users.profiles?.contact_phone ?? ''}`,
            `${VEHICLES.find((v) => v.value === c.vehicle_type)?.label} ${c.vehicle_plate ?? ''}`,
          ],
          status: c.status,
          note: c.review_note,
          documents: c.courier_documents,
          image: c.photo_path,
        })),
      );
    }
    setMessage(null);
  }, [db, kind, status]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="max-w-xs">
        <SelectField
          label="Estado"
          value={status}
          onChange={(event) => {
            setItems(null);
            setStatus(event.target.value as ReviewStatus);
          }}
        >
          {Object.entries(REVIEW_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>
      {message && <Notice text={message} tone="danger" />}
      {items === null && !message && <p role="status">Cargando…</p>}
      {items?.length === 0 && <EmptyState title="Nada por aquí" message="No hay solicitudes en este estado." />}
      {items?.map((item) => (
        <ApplicationCard key={item.id} kind={kind} item={item} onChange={load} />
      ))}
    </div>
  );
}

function ApplicationCard(props: { kind: Kind; item: Application; onChange: () => Promise<void> }) {
  const { kind, item, onChange } = props;
  const { db } = useAuth();
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => PromiseLike<{ error: unknown }>) {
    setBusy(true);
    const { error } = await action();
    setMessage(error ? errorMessage(error) : null);
    if (!error) {
      setReason('');
      await onChange();
    }
    setBusy(false);
  }
  const decide = (status: ReviewStatus) =>
    run(() =>
      db.rpc('review_account', { p_kind: kind, p_id: item.id, p_status: status, p_note: reason }),
    );
  const review = (id: string, approved: boolean) =>
    run(() =>
      db.rpc('review_document', {
        p_kind: kind, p_id: id, p_approved: approved, ...(approved ? {} : { p_reason: reason }),
      }),
    );

  async function open(path: string) {
    // La ventana se abre antes de esperar la respuesta para que no la bloquee el navegador.
    const tab = window.open('', '_blank');
    const { data, error } = await db.storage.from('documents').createSignedUrl(path, 60);
    if (error || !tab) {
      tab?.close();
      setMessage(error ? errorMessage(error) : 'Permite las ventanas emergentes para ver el archivo.');
      return;
    }
    tab.opener = null;
    tab.location.href = data.signedUrl;
  }

  // Los reemplazados y rechazados quedan en el historial, no en la revisión.
  const documents = item.documents.filter((d) => d.status !== 'rejected');
  return (
    <article className="rounded-2xl border border-border p-6">
      <div className="flex flex-wrap items-center gap-3">
        {item.image && (
          <img
            src={mediaUrl(db, item.image)}
            alt={kind === 'courier' ? 'Foto de perfil' : 'Logo'}
            className="size-14 rounded-full bg-tint object-cover"
          />
        )}
        <h2 className="text-lg font-bold">{item.title}</h2>
        <ReviewBadge status={item.status} />
      </div>
      {item.details.map((line) => (
        <p key={line} className="text-muted">
          {line}
        </p>
      ))}
      {item.note && <p className="mt-2">Motivo: {item.note}</p>}

      <h3 className="mt-4 font-bold">Documentos</h3>
      {documents.length === 0 && <p className="text-muted">Todavía no envió documentos.</p>}
      <ul className="divide-y divide-border">
        {documents.map((document) => {
          const label = DOCUMENT_LABELS.get(document.kind) ?? document.kind;
          return (
            <li key={document.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                {label} · {REVIEW_STATUS_LABELS[document.status]}
              </span>
              <span className="flex flex-wrap">
                <LinkButton aria-label={`Ver ${label}`} onClick={() => void open(document.storage_path)}>
                  Ver
                </LinkButton>
                {document.status === 'pending' && (
                  <>
                    <LinkButton
                      aria-label={`Aprobar ${label}`}
                      disabled={busy}
                      onClick={() => void review(document.id, true)}
                    >
                      Aprobar
                    </LinkButton>
                    <LinkButton
                      aria-label={`Rechazar ${label}`}
                      disabled={busy}
                      onClick={() => void review(document.id, false)}
                    >
                      Rechazar
                    </LinkButton>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 space-y-3">
        <TextField
          label="Motivo (obligatorio para rechazar o suspender)"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        {message && <Notice text={message} tone="danger" />}
        <div className="flex flex-wrap gap-2">
          {item.status !== 'approved' && (
            <Button disabled={busy} onClick={() => void decide('approved')}>
              Aprobar cuenta
            </Button>
          )}
          {item.status === 'pending' && (
            <LinkButton disabled={busy} onClick={() => void decide('rejected')}>
              Rechazar cuenta
            </LinkButton>
          )}
          {item.status === 'approved' && (
            <LinkButton disabled={busy} onClick={() => void decide('suspended')}>
              Suspender cuenta
            </LinkButton>
          )}
        </div>
      </div>
    </article>
  );
}
