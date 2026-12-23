/**
 * Variables públicas del entorno. Expo las incrusta en la app al compilar, por eso
 * aquí nunca se colocan claves secretas.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const backend = url && publishableKey ? { url, publishableKey } : null;
