/** Almacén cifrado del dispositivo (expo-secure-store). */
export type SecureStore = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};

const CHUNK = 1800;

/**
 * El almacén seguro admite cerca de 2 KB por clave y una sesión puede superarlos, así que se
 * guarda por partes. La cantidad de partes se escribe al final: si la app se cierra a mitad de
 * la escritura, la sesión se lee como inválida y se vuelve a pedir el ingreso.
 */
export function chunkedStorage(store: SecureStore) {
  // Supabase usa claves con caracteres que SecureStore admite: letras, números, ".", "-" y "_".
  const part = (key: string, index: number) => `${key}.${index}`;

  async function removeItem(key: string) {
    const count = Number(await store.getItemAsync(key)) || 0;
    await store.deleteItemAsync(key);
    for (let i = 0; i < count; i++) await store.deleteItemAsync(part(key, i));
  }

  return {
    async getItem(key: string): Promise<string | null> {
      const count = Number(await store.getItemAsync(key)) || 0;
      if (count === 0) return null;
      const parts = await Promise.all(
        Array.from({ length: count }, (_, i) => store.getItemAsync(part(key, i))),
      );
      return parts.some((p) => p === null) ? null : parts.join('');
    },
    async setItem(key: string, value: string) {
      await removeItem(key);
      const count = Math.ceil(value.length / CHUNK);
      for (let i = 0; i < count; i++) {
        await store.setItemAsync(part(key, i), value.slice(i * CHUNK, (i + 1) * CHUNK));
      }
      await store.setItemAsync(key, String(count));
    },
    removeItem,
  };
}
