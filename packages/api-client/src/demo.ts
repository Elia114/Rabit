import type { RabitDatabase } from './index';

/**
 * Base de datos de demostración en memoria, para ver las apps sin servidor.
 * No valida permisos ni guarda nada: al cerrar la app todo vuelve al inicio. Solo se activa
 * al compilar con EXPO_PUBLIC_DEMO=1 y las pantallas lo avisan.
 */
type Row = Record<string, unknown>;
type Tables = Record<string, Row[]>;
type Session = { user: { id: string; email: string } } | null;

const USER = 'demo-user';
const ok = (data: unknown = null) => ({ data, error: null });

const initialTables = (): Tables => ({
  users: [{ id: USER, status: 'active' }],
  profiles: [{ user_id: USER, full_name: 'Persona de Demostración', contact_phone: '+51987654321' }],
  addresses: [
    {
      id: 'demo-address', label: 'Casa', line: 'Av. de Ejemplo 123', district: 'Miraflores',
      reference: '', is_default: true, lat: -12.12, lng: -77.03,
    },
  ],
  merchants: [
    { id: 'm1', name: 'La Brasa Demo', description: 'Pollo a la brasa y guarniciones', logo_path: null },
    { id: 'm2', name: 'Burger Demo', description: 'Hamburguesas artesanales', logo_path: null },
    { id: 'm3', name: 'Chifa Demo', description: 'Arroz chaufa, tallarines y wantán', logo_path: null },
    { id: 'm4', name: 'Farmacia Demo', description: 'Cuidado personal y medicamentos', logo_path: null },
  ],
  couriers: [],
  courier_documents: [],
  payout_accounts: [],
});

/** Consulta mínima: solo los métodos que usan las apps móviles. */
class DemoQuery implements PromiseLike<{ data: unknown; error: null }> {
  private filters: [string, unknown][] = [];
  private patch: Row | null = null;
  private one = false;
  private max = Infinity;

  constructor(private readonly rows: Row[]) {}

  select() {
    return this;
  }
  order() {
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push([column, value]);
    return this;
  }
  limit(count: number) {
    this.max = count;
    return this;
  }
  update(patch: Row) {
    this.patch = patch;
    return this;
  }
  single() {
    this.one = true;
    return this;
  }
  maybeSingle() {
    return this.single();
  }
  private run() {
    const found = this.rows.filter((row) => this.filters.every(([key, value]) => row[key] === value));
    if (this.patch) for (const row of found) Object.assign(row, this.patch);
    const copies = found.slice(0, this.max).map((row) => ({ ...row }));
    return { data: this.one ? (copies[0] ?? null) : copies, error: null };
  }
  then<A, B>(
    resolve?: ((value: { data: unknown; error: null }) => A | PromiseLike<A>) | null,
    reject?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ) {
    return Promise.resolve(this.run()).then(resolve, reject);
  }
}

export function createDemoDatabase(): RabitDatabase {
  let tables = initialTables();
  let session: Session = null;
  let counter = 0;
  const listeners = new Set<(event: string, session: Session) => void>();
  const files = new Map<string, string>();
  const table = (name: string) => (tables[name] ??= []);

  const setSession = (next: Session) => {
    session = next;
    for (const listener of listeners) listener(next ? 'SIGNED_IN' : 'SIGNED_OUT', next);
  };
  const enter = async ({ email }: { email: string }) => {
    setSession({ user: { id: USER, email } });
    return ok({ session });
  };

  const actions: Record<string, (input: Row) => unknown> = {
    save_address(input) {
      const rows = table('addresses');
      const id = (input.p_id as string | undefined) ?? `demo-address-${++counter}`;
      const current = rows.find((row) => row.id === id);
      const isDefault = Boolean(input.p_is_default) || !rows.some((r) => r.is_default && r.id !== id);
      if (isDefault) for (const row of rows) row.is_default = false;
      const next = {
        id, label: input.p_label, line: input.p_line, district: input.p_district,
        reference: input.p_reference ?? '', lat: input.p_lat, lng: input.p_lng, is_default: isDefault,
      };
      if (current) Object.assign(current, next);
      else rows.push(next);
      return id;
    },
    delete_address(input) {
      const rows = table('addresses').filter((row) => row.id !== input.p_id);
      if (rows[0] && !rows.some((row) => row.is_default)) rows[0].is_default = true;
      tables.addresses = rows;
      return null;
    },
    register_courier(input) {
      tables.couriers = [
        {
          photo_path: null, ...table('couriers')[0], user_id: USER, status: 'pending', review_note: null,
          document_type: input.p_document_type, document_number: input.p_document_number,
          vehicle_type: input.p_vehicle_type, vehicle_plate: input.p_vehicle_plate ?? null,
        },
      ];
      return null;
    },
    submit_courier_document(input) {
      tables.courier_documents = [
        { courier_id: USER, kind: input.p_kind, status: 'pending', rejection_reason: null },
        ...table('courier_documents').filter((row) => row.kind !== input.p_kind),
      ];
      return null;
    },
    save_courier_payout(input) {
      tables.payout_accounts = [
        {
          courier_id: USER, kind: input.p_kind, bank_name: input.p_bank_name ?? null,
          account_number: input.p_account_number, holder_name: input.p_holder_name,
        },
      ];
      return null;
    },
    delete_account() {
      tables = initialTables();
      return null;
    },
  };

  const demo = {
    auth: {
      onAuthStateChange(listener: (event: string, session: Session) => void) {
        listeners.add(listener);
        queueMicrotask(() => listener('INITIAL_SESSION', session));
        return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } };
      },
      signInWithPassword: enter,
      verifyOtp: enter,
      async signUp({ options }: { options?: { data?: Row } }) {
        const profile = table('profiles')[0];
        if (profile) {
          profile.full_name = options?.data?.full_name ?? '';
          profile.contact_phone = options?.data?.contact_phone ?? null;
        }
        return ok({ session: null });
      },
      resend: async () => ok(),
      resetPasswordForEmail: async () => ok(),
      updateUser: async () => ok(),
      startAutoRefresh: async () => {},
      stopAutoRefresh: async () => {},
      async signOut() {
        setSession(null);
        return { error: null };
      },
    },
    from: (name: string) => new DemoQuery(table(name)),
    async rpc(name: string, input: Row = {}) {
      const action = actions[name];
      if (!action) throw new Error(`La demostración no incluye ${name}`);
      return ok(action(input));
    },
    storage: {
      from: () => ({
        async upload(path: string, body: ArrayBuffer, options: { contentType: string }) {
          const bytes = new Uint8Array(body);
          let binary = '';
          for (let i = 0; i < bytes.length; i += 4096) {
            binary += String.fromCharCode(...bytes.subarray(i, i + 4096));
          }
          files.set(path, `data:${options.contentType};base64,${btoa(binary)}`);
          return ok({ path });
        },
        async remove(paths: string[]) {
          for (const path of paths) files.delete(path);
          return ok([]);
        },
        getPublicUrl: (path: string) => ({ data: { publicUrl: files.get(path) ?? '' } }),
      }),
    },
  };
  return demo as unknown as RabitDatabase;
}
