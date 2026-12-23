'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@rabit/api-client';
import { ROLES, ROLE_LABELS, type Role } from '@rabit/types';
import { useAuth } from '@rabit/ui/auth';
import { EmptyState, LinkButton, Notice, SelectField, TextField } from '@rabit/ui/web';

type User = {
  id: string;
  email: string;
  name: string;
  phone: string;
  status: 'active' | 'suspended' | 'deleted';
  roles: Role[];
};

const STATUS_LABELS = { active: 'Activa', suspended: 'Suspendida', deleted: 'Eliminada' };

export function Users() {
  const { db, user: me } = useAuth();
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState<User[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    // Los comodines de la persona se tratan como texto.
    const pattern = `%${search.trim().replace(/[\\%_]/g, '\\$&')}%`;
    const { data, error } = await db
      .from('users')
      .select(
        `id, email, status, profiles(full_name, contact_phone),
         user_roles!user_roles_user_id_fkey(role_code)`,
      )
      .ilike('email', pattern)
      .neq('status', 'deleted')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) return setMessage(errorMessage(error));
    setUsers(
      data.map((u) => ({
        id: u.id,
        email: u.email ?? '',
        name: u.profiles?.full_name || 'Sin nombre',
        phone: u.profiles?.contact_phone ?? '',
        status: u.status,
        roles: u.user_roles.map((r) => r.role_code as Role),
      })),
    );
  }, [db, search]);

  // Espera a que la persona termine de escribir.
  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  async function run(action: PromiseLike<{ error: unknown }>) {
    const { error } = await action;
    setMessage(error ? errorMessage(error) : null);
    await load();
  }
  const setRole = (id: string, role: Role, granted: boolean) =>
    run(db.rpc('set_user_role', { p_user: id, p_role: role, p_granted: granted }));

  return (
    <div className="space-y-6">
      <div className="max-w-md">
        <TextField
          label="Buscar por correo"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {message && <Notice text={message} tone="danger" />}
      {users === null && !message && <p role="status">Cargando…</p>}
      {users?.length === 0 && <EmptyState title="Sin resultados" message="Prueba con otro correo." />}
      <ul className="space-y-4">
        {users?.map((user) => (
          <li key={user.id} aria-label={user.email} className="rounded-2xl border border-border p-5">
            <h2 className="font-bold">{user.name}</h2>
            <p className="text-muted">
              {user.email} {user.phone}
            </p>
            <p className="mt-1">Cuenta: {STATUS_LABELS[user.status]}</p>
            <ul className="mt-2 flex flex-wrap items-center gap-2">
              {user.roles.map((role) => (
                <li key={role} className="flex items-center rounded-full bg-tint pl-3">
                  {ROLE_LABELS[role]}
                  <LinkButton
                    aria-label={`Quitar rol ${ROLE_LABELS[role]}`}
                    onClick={() => void setRole(user.id, role, false)}
                  >
                    Quitar
                  </LinkButton>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <SelectField
                label="Agregar rol"
                value=""
                onChange={(event) => void setRole(user.id, event.target.value as Role, true)}
              >
                <option value="">Elige un rol</option>
                {ROLES.filter((role) => !user.roles.includes(role)).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </SelectField>
              {user.id !== me?.id && (
                <LinkButton
                  onClick={() =>
                    void run(
                      db.rpc('set_user_status', {
                        p_user: user.id,
                        p_status: user.status === 'active' ? 'suspended' : 'active',
                      }),
                    )
                  }
                >
                  {user.status === 'active' ? 'Suspender' : 'Reactivar'}
                </LinkButton>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
