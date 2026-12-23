'use client';

import { useEffect, useState } from 'react';
import { errorMessage } from '@rabit/api-client';
import { useAuth } from '@rabit/ui/auth';
import { EmptyState, Notice } from '@rabit/ui/web';
import { SignedIn } from '@rabit/ui/web-auth';
import { Applications } from './applications';
import { db } from './db';
import { Users } from './users';

const TABS = [
  { id: 'merchant', label: 'Negocios' },
  { id: 'courier', label: 'Repartidores' },
  { id: 'users', label: 'Usuarios' },
] as const;

export function AdminPanel() {
  return (
    <SignedIn db={db}>
      <Panel />
    </SignedIn>
  );
}

function Panel() {
  const { db, user } = useAuth();
  const userId = user?.id ?? '';
  const [access, setAccess] = useState<'loading' | 'granted' | 'denied' | { error: string }>('loading');
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('merchant');

  useEffect(() => {
    let active = true;
    void db
      .from('user_roles')
      .select('role_code')
      .eq('user_id', userId)
      .eq('role_code', 'admin')
      .then(({ data, error }) => {
        if (!active) return;
        setAccess(error ? { error: errorMessage(error) } : data.length > 0 ? 'granted' : 'denied');
      });
    return () => {
      active = false;
    };
  }, [db, userId]);

  if (access === 'loading') return <p role="status">Cargando…</p>;
  if (access === 'denied') {
    return (
      <EmptyState
        title="Sin acceso"
        message="Esta cuenta no es administradora. Pide acceso a otro administrador."
      />
    );
  }
  if (access !== 'granted') return <Notice text={access.error} tone="danger" />;
  return (
    <>
      <nav aria-label="Secciones" className="mb-6 flex gap-2 border-b border-border">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
            className="min-h-12 border-b-4 border-transparent px-4 font-semibold aria-[current]:border-primary focus-visible:outline-2 focus-visible:outline-ink"
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === 'users' ? <Users /> : <Applications key={tab} kind={tab} />}
    </>
  );
}
