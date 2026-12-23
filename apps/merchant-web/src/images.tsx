'use client';

import { useState } from 'react';
import { errorMessage, mediaUrl, replaceImage } from '@rabit/api-client';
import { useAuth } from '@rabit/ui/auth';
import { FileButton, Notice } from '@rabit/ui/web';
import type { Merchant } from './merchant-panel';

const IMAGES = [
  { column: 'logo_path', name: 'logo', label: 'Logo', shape: 'size-24' },
  { column: 'cover_path', name: 'portada', label: 'Portada', shape: 'h-24 w-56' },
] as const;

export function Images(props: { merchant: Merchant; onChange: () => Promise<void> }) {
  const { merchant, onChange } = props;
  const { db } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function upload({ column, name }: (typeof IMAGES)[number], file: File) {
    setBusy(column);
    setMessage(null);
    try {
      await replaceImage(
        db,
        { ownerId: merchant.id, name, previous: merchant[column] },
        { body: file, contentType: file.type },
        (path) =>
          db
            .from('merchants')
            .update(column === 'logo_path' ? { logo_path: path } : { cover_path: path })
            .eq('id', merchant.id),
      );
      await onChange();
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-6">
      <h3 className="font-bold">Imágenes</h3>
      {message && <Notice text={message} tone="danger" />}
      <div className="mt-2 flex flex-wrap gap-6">
        {IMAGES.map((image) => {
          const path = merchant[image.column];
          return (
            <div key={image.column}>
              {path ? (
                <img
                  src={mediaUrl(db, path)}
                  alt={`${image.label} de ${merchant.name}`}
                  className={`${image.shape} rounded-xl bg-tint object-cover`}
                />
              ) : (
                <div className={`${image.shape} flex items-center justify-center rounded-xl bg-tint text-sm text-muted`}>
                  Sin {image.label.toLowerCase()}
                </div>
              )}
              <FileButton
                label={`Subir ${image.label.toLowerCase()}`}
                accept="image/jpeg,image/png,image/webp"
                disabled={busy !== null}
                onFile={(file) => void upload(image, file)}
              >
                {busy === image.column ? 'Subiendo…' : path ? 'Cambiar' : 'Subir'}
              </FileButton>
            </div>
          );
        })}
      </div>
    </div>
  );
}
