'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage, submitDocument } from '@rabit/api-client';
import { MERCHANT_DOCUMENTS, REVIEW_STATUS_LABELS, type ReviewStatus } from '@rabit/types';
import { useAuth } from '@rabit/ui/auth';
import { Notice, ReviewBadge } from '@rabit/ui/web';
import type { Merchant } from './merchant-panel';

const STATUS_TEXT: Record<ReviewStatus, string> = {
  pending: 'Sube tus documentos. Tu negocio será visible cuando RABIT lo apruebe.',
  approved: 'Tu negocio está aprobado y visible para los clientes.',
  rejected: 'Tu solicitud fue rechazada.',
  suspended: 'Tu negocio está suspendido y no es visible.',
};

export function MerchantCard({ merchant }: { merchant: Merchant }) {
  return (
    <section className="rounded-2xl border border-border p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold">{merchant.name}</h2>
        <ReviewBadge status={merchant.status} />
      </div>
      <p className="mt-2 text-muted">
        {STATUS_TEXT[merchant.status]}
        {merchant.review_note && ` Motivo: ${merchant.review_note}`}
      </p>
      {merchant.member_role === 'owner' && <Documents merchantId={merchant.id} />}
    </section>
  );
}

type Document = { kind: string; status: ReviewStatus; rejection_reason: string | null };

function Documents({ merchantId }: { merchantId: string }) {
  const { db } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await db
      .from('merchant_documents')
      .select('kind, status, rejection_reason')
      .eq('merchant_id', merchantId)
      .order('created_at', { ascending: false });
    if (error) setMessage(errorMessage(error));
    else setDocuments(data);
  }, [db, merchantId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function upload(kind: string, file: File) {
    setUploading(kind);
    setMessage(null);
    try {
      await submitDocument(db, { kind: 'merchant', ownerId: merchantId }, kind, {
        body: file,
        contentType: file.type,
      });
      await load();
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setUploading(null);
    }
  }

  return (
    <div className="mt-6">
      <h3 className="font-bold">Documentos</h3>
      {message && <Notice text={message} tone="danger" />}
      <ul className="mt-2 divide-y divide-border">
        {MERCHANT_DOCUMENTS.map(({ kind, label, required }) => {
          const current = documents.find((d) => d.kind === kind);
          return (
            <li key={kind} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <p className="font-semibold">
                  {label}
                  {!required && ' (opcional)'}
                </p>
                <p className="text-sm text-muted">
                  {current ? REVIEW_STATUS_LABELS[current.status] : 'Falta subir'}
                  {current?.status === 'rejected' &&
                    current.rejection_reason &&
                    `: ${current.rejection_reason}`}
                </p>
              </div>
              {current?.status !== 'approved' && (
                <label className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 font-semibold text-primary-text focus-within:outline-2 focus-within:outline-ink hover:underline">
                  {uploading === kind ? 'Subiendo…' : current ? 'Reemplazar' : 'Subir archivo'}
                  <input
                    type="file"
                    aria-label={`Subir ${label}`}
                    accept="image/jpeg,image/png,application/pdf"
                    className="sr-only"
                    disabled={uploading !== null}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      if (file) void upload(kind, file);
                    }}
                  />
                </label>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
