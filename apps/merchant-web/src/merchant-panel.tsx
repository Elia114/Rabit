'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@rabit/api-client';
import type { ReviewStatus } from '@rabit/types';
import { useAuth } from '@rabit/ui/auth';
import { LinkButton, Notice } from '@rabit/ui/web';
import { SignedIn } from '@rabit/ui/web-auth';
import { db } from './db';
import { MerchantCard } from './merchant-card';
import { MerchantForm } from './merchant-form';

export type Merchant = {
  id: string;
  name: string;
  status: ReviewStatus;
  review_note: string | null;
  logo_path: string | null;
  cover_path: string | null;
  member_role: 'owner' | 'manager' | 'staff';
};

export function MerchantPanel() {
  return (
    <SignedIn db={db} allowSignUp>
      <Merchants />
    </SignedIn>
  );
}

function Merchants() {
  const { db, user } = useAuth();
  const [merchants, setMerchants] = useState<Merchant[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const userId = user?.id ?? '';
  const load = useCallback(async () => {
    const { data, error } = await db
      .from('merchant_members')
      .select('member_role, merchants(id, name, status, review_note, logo_path, cover_path)')
      .eq('user_id', userId)
      .order('created_at');
    if (error) return setMessage(errorMessage(error));
    setMessage(null);
    setMerchants(data.map(({ member_role, merchants }) => ({ ...merchants, member_role })));
  }, [db, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (message) return <Notice text={message} tone="danger" />;
  if (!merchants) return <p role="status">Cargando…</p>;
  if (adding || merchants.length === 0) {
    return (
      <MerchantForm
        onSaved={async () => {
          await load();
          setAdding(false);
        }}
        {...(merchants.length > 0 ? { onCancel: () => setAdding(false) } : {})}
      />
    );
  }
  return (
    <div className="space-y-6">
      {merchants.map((merchant) => (
        <MerchantCard key={merchant.id} merchant={merchant} onChange={load} />
      ))}
      <LinkButton onClick={() => setAdding(true)}>Registrar otro negocio</LinkButton>
    </div>
  );
}
