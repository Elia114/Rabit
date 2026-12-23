import { createRabitClient } from '@rabit/api-client';

// Claves públicas: Next.js las incrusta en el navegador al compilar.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const db = url && publishableKey ? createRabitClient(url, publishableKey) : null;
