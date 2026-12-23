/**
 * Borra de Storage los archivos de cuentas eliminadas, anotados en public.file_deletions.
 * La llama una tarea programada con el secreto CRON_SECRET. Repetirla es seguro.
 */
const BATCH = 100;
const url = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const cronSecret = Deno.env.get('CRON_SECRET') ?? '';

type Pending = { id: number; bucket_id: string; path: string };

async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      'content-type': 'application/json',
    },
  });
  if (!response.ok) throw new Error(`${path.split('?')[0]}: ${response.status}`);
  return response;
}

/** Compara resúmenes para no revelar el secreto por el tiempo de respuesta. */
async function sameSecret(received: string): Promise<boolean> {
  const digest = async (value: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
  const [a, b] = await Promise.all([digest(received), digest(cronSecret)]);
  return a.reduce((diff, byte, i) => diff | (byte ^ b[i]!), 0) === 0;
}

Deno.serve(async (request) => {
  const received = request.headers.get('x-cron-secret') ?? '';
  if (cronSecret.length < 16 || !(await sameSecret(received))) {
    return Response.json({ error: 'No autorizado' }, { status: 401 });
  }
  try {
    const query = `select=id,bucket_id,path&deleted_at=is.null&order=id&limit=${BATCH}`;
    const pending: Pending[] = await (await api(`/rest/v1/file_deletions?${query}`)).json();
    for (const bucket of new Set(pending.map((file) => file.bucket_id))) {
      const files = pending.filter((file) => file.bucket_id === bucket);
      await api(`/storage/v1/object/${bucket}`, {
        method: 'DELETE',
        body: JSON.stringify({ prefixes: files.map((file) => file.path) }),
      });
      await api(`/rest/v1/file_deletions?id=in.(${files.map((file) => file.id).join(',')})`, {
        method: 'PATCH',
        body: JSON.stringify({ deleted_at: new Date().toISOString() }),
      });
    }
    return Response.json({ deleted: pending.length, more: pending.length === BATCH });
  } catch (error) {
    console.error('purge-files', error);
    return Response.json({ error: 'No se pudo completar el borrado' }, { status: 500 });
  }
});
